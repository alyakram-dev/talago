'use server';

import {
  getDb,
  priceRules,
  productMedia,
  productOptions,
  products,
  productTranslations,
} from '@talago/db';
import { and, asc, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';

export type ProductEditState = { ok?: string; error?: string };

const TYPES = ['experience', 'stay', 'transfer'] as const;
const STATUSES = ['draft', 'pending_review', 'published', 'archived'] as const;

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? '').trim();
}

function num(formData: FormData, key: string, fallback: number): number {
  const value = Number(str(formData, key));
  return Number.isFinite(value) ? value : fallback;
}

function lines(formData: FormData, key: string): string[] {
  return str(formData, key)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 30);
}

async function getProduct(id: string) {
  const db = getDb();
  const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return product ?? null;
}

function revalidateProduct(id: string, slug: string) {
  revalidatePath('/admin/products');
  revalidatePath(`/admin/products/${id}`);
  revalidatePath(`/en/experiences/${slug}`);
  revalidatePath(`/en/stays/${slug}`);
  revalidatePath('/en/experiences');
  revalidatePath('/en/stays');
}

export async function updateProductAction(
  _prev: ProductEditState,
  formData: FormData,
): Promise<ProductEditState> {
  await requireRole('admin');
  const id = str(formData, 'id');
  if (!id) return { error: 'Product is missing.' };

  const product = await getProduct(id);
  if (!product) return { error: 'Product not found.' };

  const title = str(formData, 'title');
  const summary = str(formData, 'summary');
  const description = str(formData, 'description');
  const destinationId = str(formData, 'destinationId');
  const type = str(formData, 'type');
  const currency = str(formData, 'currency') || 'EUR';
  const adultPrice = num(formData, 'adultPrice', 0);
  const childPrice = num(formData, 'childPrice', 0);
  const durationHours = num(formData, 'durationHours', 0);
  const minParticipants = Math.max(1, Math.round(num(formData, 'minParticipants', 1)));
  const maxParticipants = Math.max(
    minParticipants,
    Math.round(num(formData, 'maxParticipants', 20)),
  );
  const freeCancellationHours = Math.max(0, Math.round(num(formData, 'freeCancellationHours', 24)));
  const instantConfirmation = formData.get('instantConfirmation') === 'on';
  const meetingPoint = str(formData, 'meetingPoint') || null;
  const coverImage = str(formData, 'coverImage');
  const highlights = lines(formData, 'highlights');
  const included = lines(formData, 'included');
  const excluded = lines(formData, 'excluded');
  const whatToBring = lines(formData, 'whatToBring');

  if (title.length < 5) return { error: 'Title must be at least 5 characters.' };
  if (!destinationId) return { error: 'Choose a destination.' };
  if (!TYPES.includes(type as (typeof TYPES)[number])) return { error: 'Choose a product type.' };
  if (adultPrice <= 0) return { error: 'Adult price must be greater than zero.' };
  if (childPrice < 0) return { error: 'Child price cannot be negative.' };
  if (!/^[A-Z]{3}$/.test(currency)) return { error: 'Currency must be a 3-letter code.' };

  const adultMinor = Math.round(adultPrice * 100);
  const childMinor = Math.round(childPrice * 100);
  const per = type === 'stay' ? 'night' : 'person';

  const db = getDb();
  try {
    await db.transaction(async (tx) => {
      await tx
        .update(products)
        .set({
          destinationId,
          type: type as (typeof TYPES)[number],
          durationMinutes: durationHours > 0 ? Math.round(durationHours * 60) : null,
          minParticipants,
          maxParticipants,
          freeCancellationHours,
          instantConfirmation,
          meetingPoint,
          updatedAt: new Date(),
        })
        .where(eq(products.id, id));

      await tx
        .insert(productTranslations)
        .values({
          productId: id,
          locale: 'en',
          title,
          summary: summary || null,
          description: description || null,
          highlights,
          included,
          excluded,
          whatToBring,
          state: 'published',
          translatedBy: 'human',
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [productTranslations.productId, productTranslations.locale],
          set: {
            title,
            summary: summary || null,
            description: description || null,
            highlights,
            included,
            excluded,
            whatToBring,
            state: 'published',
            translatedBy: 'human',
            updatedAt: new Date(),
          },
        });

      let [option] = await tx
        .select()
        .from(productOptions)
        .where(eq(productOptions.productId, id))
        .orderBy(asc(productOptions.sortOrder), asc(productOptions.code))
        .limit(1);

      if (!option) {
        const inserted = await tx
          .insert(productOptions)
          .values({
            productId: id,
            code: 'standard',
            name: 'Standard',
            nameTranslations: {},
            durationMinutes: durationHours > 0 ? Math.round(durationHours * 60) : null,
            minParticipants,
            maxParticipants,
            sortOrder: 0,
            isActive: true,
          })
          .returning();
        option = inserted[0];
      }

      if (!option) throw new Error('Could not create the default option.');

      const existing = await tx
        .select()
        .from(priceRules)
        .where(eq(priceRules.optionId, option.id))
        .orderBy(asc(priceRules.audience), asc(priceRules.createdAt));

      const adultRule = existing.find((rule) => rule.audience === 'adult');
      const childRule = existing.find((rule) => rule.audience === 'child');

      if (adultRule) {
        await tx
          .update(priceRules)
          .set({ amountMinor: adultMinor, currency, per, isActive: true })
          .where(eq(priceRules.id, adultRule.id));
      } else {
        await tx.insert(priceRules).values({
          optionId: option.id,
          audience: 'adult',
          amountMinor: adultMinor,
          currency,
          per,
          isActive: true,
        });
      }

      if (childMinor > 0) {
        if (childRule) {
          await tx
            .update(priceRules)
            .set({ amountMinor: childMinor, currency, per, isActive: true })
            .where(eq(priceRules.id, childRule.id));
        } else {
          await tx.insert(priceRules).values({
            optionId: option.id,
            audience: 'child',
            amountMinor: childMinor,
            currency,
            per,
            isActive: true,
          });
        }
      } else if (childRule) {
        await tx.update(priceRules).set({ isActive: false }).where(eq(priceRules.id, childRule.id));
      }

      if (coverImage) {
        const [cover] = await tx
          .select({ id: productMedia.id })
          .from(productMedia)
          .where(and(eq(productMedia.productId, id), eq(productMedia.isCover, true)))
          .limit(1);
        if (cover) {
          await tx
            .update(productMedia)
            .set({ url: coverImage, approved: true })
            .where(eq(productMedia.id, cover.id));
        } else {
          await tx.insert(productMedia).values({
            productId: id,
            url: coverImage,
            kind: 'image',
            altTranslations: { en: title },
            isCover: true,
            approved: true,
            sortOrder: 0,
          });
        }
      }
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Could not save the product.' };
  }

  revalidateProduct(id, product.slug);
  return { ok: 'Product saved.' };
}

export async function setProductStatusAction(
  _prev: ProductEditState,
  formData: FormData,
): Promise<ProductEditState> {
  await requireRole('admin');
  const id = str(formData, 'id');
  const status = str(formData, 'status');
  if (!STATUSES.includes(status as (typeof STATUSES)[number])) {
    return { error: 'Unknown status.' };
  }

  const product = await getProduct(id);
  if (!product) return { error: 'Product not found.' };

  const db = getDb();

  if (status === 'published') {
    const [translation] = await db
      .select({ title: productTranslations.title })
      .from(productTranslations)
      .where(and(eq(productTranslations.productId, id), eq(productTranslations.locale, 'en')))
      .limit(1);
    if (!translation?.title) {
      return { error: 'Add an English title before publishing.' };
    }
    const [cover] = await db
      .select({ id: productMedia.id })
      .from(productMedia)
      .where(eq(productMedia.productId, id))
      .limit(1);
    if (!cover) return { error: 'Add a cover image before publishing.' };
    const [price] = await db
      .select({ id: priceRules.id })
      .from(priceRules)
      .innerJoin(productOptions, eq(productOptions.id, priceRules.optionId))
      .where(
        and(
          eq(productOptions.productId, id),
          eq(priceRules.audience, 'adult'),
          eq(priceRules.isActive, true),
        ),
      )
      .limit(1);
    if (!price) return { error: 'Add an active adult price before publishing.' };
  }

  await db
    .update(products)
    .set({ status: status as (typeof STATUSES)[number], updatedAt: new Date() })
    .where(eq(products.id, id));

  revalidateProduct(id, product.slug);
  return { ok: `Product is now ${status.replace('_', ' ')}.` };
}
