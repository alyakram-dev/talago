import type { AiTokenUsage } from './types';

type Rate = { inputPerMillion: number; outputPerMillion: number };

/**
 * Approximate list prices in USD per 1M tokens.
 * Update as providers change pricing — used only for budget enforcement.
 */
const RATES: Array<{ match: RegExp; rate: Rate }> = [
  { match: /gpt-4\.1-mini/i, rate: { inputPerMillion: 0.4, outputPerMillion: 1.6 } },
  { match: /gpt-4\.1/i, rate: { inputPerMillion: 2, outputPerMillion: 8 } },
  { match: /gpt-4o-mini/i, rate: { inputPerMillion: 0.15, outputPerMillion: 0.6 } },
  { match: /gpt-4o/i, rate: { inputPerMillion: 2.5, outputPerMillion: 10 } },
  { match: /claude.*haiku/i, rate: { inputPerMillion: 0.8, outputPerMillion: 4 } },
  { match: /claude.*sonnet/i, rate: { inputPerMillion: 3, outputPerMillion: 15 } },
  { match: /claude.*opus/i, rate: { inputPerMillion: 15, outputPerMillion: 75 } },
  { match: /gemini.*flash/i, rate: { inputPerMillion: 0.1, outputPerMillion: 0.4 } },
  { match: /gemini/i, rate: { inputPerMillion: 0.5, outputPerMillion: 2 } },
  { match: /deepseek/i, rate: { inputPerMillion: 0.28, outputPerMillion: 0.42 } },
];

const DEFAULT_RATE: Rate = { inputPerMillion: 0.5, outputPerMillion: 1.5 };

export function estimateCostUsdMicros(model: string, usage: AiTokenUsage): number {
  const rate = RATES.find((entry) => entry.match.test(model))?.rate ?? DEFAULT_RATE;
  const cost =
    (usage.inputTokens / 1_000_000) * rate.inputPerMillion +
    (usage.outputTokens / 1_000_000) * rate.outputPerMillion;
  return Math.max(0, Math.round(cost * 1_000_000));
}
