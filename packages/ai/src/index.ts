import { AnthropicProvider } from './anthropic';
import { GeminiProvider } from './gemini';
import { OpenAiProvider } from './openai';
import type { AiProvider, AiProviderConfig } from './types';

export { AnthropicProvider } from './anthropic';
export { GeminiProvider } from './gemini';
export { OpenAiProvider } from './openai';
export { estimateCostUsdMicros } from './pricing';
export * from './types';

const OPENAI_COMPATIBLE: Record<string, string> = {
  openrouter: 'https://openrouter.ai/api/v1',
  groq: 'https://api.groq.com/openai/v1',
  deepseek: 'https://api.deepseek.com/v1',
  mistral: 'https://api.mistral.ai/v1',
};

/**
 * Build a provider from an admin-configured key.
 * Unknown keys fall back to OpenAI-compatible chat completions.
 */
export function createAiProvider(key: string, config: AiProviderConfig): AiProvider {
  const normalized = key.trim().toLowerCase();
  if (normalized === 'anthropic' || normalized === 'claude') {
    return new AnthropicProvider(config);
  }
  if (normalized === 'gemini' || normalized === 'google') {
    return new GeminiProvider(config);
  }
  const fallbackBase = OPENAI_COMPATIBLE[normalized];
  return new OpenAiProvider({
    ...config,
    baseUrl: config.baseUrl ?? fallbackBase ?? null,
  });
}
