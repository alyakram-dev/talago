import {
  type AiCompletionRequest,
  type AiCompletionResult,
  type AiProvider,
  type AiProviderConfig,
  AiProviderError,
  pickModel,
  readError,
} from './types';

type OpenAiResponse = {
  model?: string;
  choices?: Array<{ message?: { content?: string | null } }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
};

/** OpenAI-compatible chat completions (OpenAI, OpenRouter, Groq, local servers). */
export class OpenAiProvider implements AiProvider {
  readonly name = 'openai';
  readonly #config: AiProviderConfig;

  constructor(config: AiProviderConfig) {
    this.#config = config;
  }

  async complete(request: AiCompletionRequest): Promise<AiCompletionResult> {
    const base = (this.#config.baseUrl ?? 'https://api.openai.com/v1').replace(/\/$/, '');
    const model = pickModel(this.#config.model, 'gpt-4.1-mini');

    const response = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${this.#config.apiKey}`,
      },
      body: JSON.stringify({
        model: request.model || model,
        messages: request.messages,
        temperature: request.temperature ?? 0.2,
        max_tokens: request.maxTokens ?? 2000,
        ...(request.json ? { response_format: { type: 'json_object' } } : {}),
      }),
    });

    if (!response.ok) {
      throw new AiProviderError(this.name, await readError(response), response.status);
    }

    const data = (await response.json()) as OpenAiResponse;
    const content = data.choices?.[0]?.message?.content ?? '';
    return {
      provider: this.name,
      model: data.model ?? model,
      content,
      usage: {
        inputTokens: data.usage?.prompt_tokens ?? 0,
        outputTokens: data.usage?.completion_tokens ?? 0,
      },
      raw: data as Record<string, unknown>,
    };
  }
}
