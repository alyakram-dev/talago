import 'server-only';
import { createHash } from 'node:crypto';
import {
  type AiMessage,
  AiProviderError,
  createAiProvider,
  estimateCostUsdMicros,
} from '@talago/ai';
import {
  aiProviders,
  aiUsage,
  getDb,
  glossary,
  locales,
  products,
  productTranslations,
} from '@talago/db';
import { and, eq, gte, sql, sum } from 'drizzle-orm';
import { decryptSecret } from '@/lib/crypto';

export const AI_PURPOSES = ['translation', 'content_generation', 'seo'] as const;
export type AiPurpose = (typeof AI_PURPOSES)[number];

export type AiTaskInput = {
  purpose: AiPurpose;
  system: string;
  messages: AiMessage[];
  json?: boolean;
  temperature?: number;
  maxTokens?: number;
  entityType?: string;
  entityId?: string;
  locale?: string;
  actorId?: string;
  /** Optional preferred provider key (openai, anthropic ...). */
  providerKey?: string;
};

export type AiTaskResult = {
  content: string;
  provider: string;
  model: string;
  costUsdMicros: number;
};

/**
 * Picks the highest-priority active provider that still has budget left
 * this calendar month, decrypts its key, runs the task and logs usage.
 */
export async function runAiTask(input: AiTaskInput): Promise<AiTaskResult> {
  const db = getDb();
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const candidates = await db
    .select()
    .from(aiProviders)
    .where(eq(aiProviders.isActive, true))
    .orderBy(aiProviders.priority);

  const spend = await db
    .select({ providerKey: aiUsage.providerKey, cost: sum(aiUsage.costUsdMicros) })
    .from(aiUsage)
    .where(gte(aiUsage.createdAt, monthStart))
    .groupBy(aiUsage.providerKey);
  const spentByKey = new Map(spend.map((row) => [row.providerKey, Number(row.cost ?? 0)]));

  const provider = candidates.find((candidate) => {
    if (input.providerKey && candidate.key !== input.providerKey) return false;
    const purposeAlias = input.purpose === 'content_generation' ? 'content' : input.purpose;
    if (
      !candidate.purposes.includes(input.purpose) &&
      !candidate.purposes.includes(purposeAlias) &&
      !candidate.purposes.includes('all')
    ) {
      return false;
    }
    if (!candidate.apiKeyEncrypted) return false;
    const spent = spentByKey.get(candidate.key) ?? 0;
    return spent < candidate.monthlyBudgetUsd * 1_000_000;
  });

  if (!provider || !provider.apiKeyEncrypted) {
    throw new Error(
      'No AI provider is available for this task. Add a key in Admin → Languages & AI.',
    );
  }

  const client = createAiProvider(provider.key, {
    apiKey: decryptSecret(provider.apiKeyEncrypted),
    model: provider.defaultModel,
    baseUrl: provider.baseUrl,
  });

  const started = Date.now();
  try {
    const result = await client.complete({
      model: provider.defaultModel ?? '',
      messages: [{ role: 'system', content: input.system }, ...input.messages],
      json: input.json,
      temperature: input.temperature,
      maxTokens: input.maxTokens,
    });
    const costUsdMicros = estimateCostUsdMicros(result.model, result.usage);

    await db.insert(aiUsage).values({
      providerKey: provider.key,
      model: result.model,
      purpose: input.purpose,
      entityType: input.entityType,
      entityId: input.entityId,
      locale: input.locale,
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      costUsdMicros,
      latencyMs: Date.now() - started,
      success: true,
      actorId: input.actorId,
    });

    return {
      content: result.content,
      provider: provider.key,
      model: result.model,
      costUsdMicros,
    };
  } catch (error) {
    const message =
      error instanceof AiProviderError
        ? `${error.provider}: ${error.message}`
        : error instanceof Error
          ? error.message
          : 'AI request failed';

    await db.insert(aiUsage).values({
      providerKey: provider.key,
      model: provider.defaultModel ?? 'unknown',
      purpose: input.purpose,
      entityType: input.entityType,
      entityId: input.entityId,
      locale: input.locale,
      latencyMs: Date.now() - started,
      success: false,
      errorMessage: message.slice(0, 500),
      actorId: input.actorId,
    });

    throw new Error(message);
  }
}

function parseJson(text: string): Record<string, unknown> {
  const trimmed = text.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```$/, '')
    .trim();
  const start = withoutFence.indexOf('{');
  const end = withoutFence.lastIndexOf('}');
  const candidate = start >= 0 && end > start ? withoutFence.slice(start, end + 1) : withoutFence;
  return JSON.parse(candidate) as Record<string, unknown>;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item).trim()).filter(Boolean);
}

function asText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function sourceHash(parts: Array<string | null | undefined>): string {
  return createHash('sha256').update(parts.join('\u0000')).digest('hex');
}

const TRANSLATION_SCHEMA = `{
  "title": "translated title",
  "summary": "translated short summary",
  "description": "translated full description",
  "highlights": ["..."],
  "included": ["..."],
  "excluded": ["..."],
  "whatToBring": ["..."],
  "metaTitle": "SEO title (max 60 chars)",
  "metaDescription": "SEO description (max 155 chars)"
}`;

export type TranslateProductInput = {
  productId: string;
  locale: string;
  actorId?: string;
};

/**
 * Translates one product into one locale using the admin-configured AI provider.
 * Never touches the English source. Result is stored as machine/reviewed/published
 * according to the locale's autoPublish setting.
 */
export async function translateProduct(input: TranslateProductInput) {
  const db = getDb();
  if (input.locale === 'en') throw new Error('English is the source language.');

  const [product] = await db
    .select({ id: products.id, slug: products.slug })
    .from(products)
    .where(eq(products.id, input.productId))
    .limit(1);
  if (!product) throw new Error('Product not found.');

  const [source] = await db
    .select()
    .from(productTranslations)
    .where(and(eq(productTranslations.productId, product.id), eq(productTranslations.locale, 'en')))
    .limit(1);
  if (!source) throw new Error('This product has no English content yet.');

  const [target] = await db
    .select({
      code: locales.code,
      englishName: locales.englishName,
      autoPublish: locales.autoPublish,
    })
    .from(locales)
    .where(and(eq(locales.code, input.locale), eq(locales.isActive, true)))
    .limit(1);
  if (!target) throw new Error('Unknown or disabled locale.');

  const terms = await db
    .select({
      term: glossary.term,
      translation: glossary.translation,
      doNotTranslate: glossary.doNotTranslate,
    })
    .from(glossary)
    .where(eq(glossary.locale, input.locale))
    .limit(80);

  const glossaryText = terms.length
    ? terms
        .map(
          (term) =>
            `- ${term.term} → ${term.doNotTranslate ? `keep as "${term.term}"` : term.translation}`,
        )
        .join('\n')
    : '(none)';

  const system = [
    `You are a professional travel copywriter translating TALAGO marketplace content into ${target.englishName} (${target.code}).`,
    'Keep the tone warm, concrete and trustworthy — like a great local guide, not a brochure.',
    'Never translate the brand name TALAGO or place names. Keep prices, durations and numbers exact.',
    'Return one JSON object matching this schema exactly:',
    TRANSLATION_SCHEMA,
    'Rules:',
    '- Translate every field, preserving the meaning and length balance of the source.',
    '- highlights/included/excluded/whatToBring must be arrays of strings, never objects.',
    '- metaTitle max 60 characters, metaDescription max 155 characters.',
    '- No markdown, no comments, no extra text outside the JSON.',
    '',
    'Glossary (respect these translations):',
    glossaryText,
  ].join('\n');

  const sourcePayload = {
    title: source.title,
    summary: source.summary,
    description: source.description,
    highlights: source.highlights,
    included: source.included,
    excluded: source.excluded,
    whatToBring: source.whatToBring,
    metaTitle: source.metaTitle,
    metaDescription: source.metaDescription,
  };

  const result = await runAiTask({
    purpose: 'translation',
    system,
    messages: [
      {
        role: 'user',
        content: `Translate this product into ${target.englishName}. Source:\n${JSON.stringify(sourcePayload, null, 2)}`,
      },
    ],
    json: true,
    temperature: 0.3,
    maxTokens: 2600,
    entityType: 'product',
    entityId: product.id,
    locale: target.code,
    actorId: input.actorId,
  });

  const parsed = parseJson(result.content);
  const title = asText(parsed.title);
  if (!title) throw new Error('The AI reply did not include a title. Nothing was saved.');

  const values = {
    productId: product.id,
    locale: target.code,
    title,
    summary: asText(parsed.summary, source.summary ?? ''),
    description: asText(parsed.description, source.description ?? ''),
    highlights: toStringArray(parsed.highlights),
    included: toStringArray(parsed.included),
    excluded: toStringArray(parsed.excluded),
    whatToBring: toStringArray(parsed.whatToBring),
    metaTitle: asText(parsed.metaTitle) || null,
    metaDescription: asText(parsed.metaDescription) || null,
    state: target.autoPublish ? ('published' as const) : ('machine' as const),
    sourceHash: sourceHash([source.title, source.summary, source.description]),
    translatedBy: `ai:${result.provider}/${result.model}`,
    updatedAt: new Date(),
  };

  await db
    .insert(productTranslations)
    .values(values)
    .onConflictDoUpdate({
      target: [productTranslations.productId, productTranslations.locale],
      set: values,
    });

  return {
    locale: target.code,
    title,
    provider: result.provider,
    model: result.model,
    costUsdMicros: result.costUsdMicros,
    state: values.state,
  };
}

/** Remaining budget for each active provider, in USD. */
export async function aiBudgetSummary() {
  const db = getDb();
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const [row] = await db
    .select({
      spent: sql<number>`coalesce(sum(${aiUsage.costUsdMicros}), 0)`,
      calls: sql<number>`count(*)`,
    })
    .from(aiUsage)
    .where(gte(aiUsage.createdAt, monthStart));
  return {
    spentUsdMicros: Number(row?.spent ?? 0),
    calls: Number(row?.calls ?? 0),
  };
}
