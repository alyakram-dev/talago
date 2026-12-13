import {
  type AiCompletionRequest,
  type AiCompletionResult,
  type AiProvider,
  type AiProviderConfig,
  AiProviderError,
  pickModel,
  readError,
} from './types';

type AnthropicResponse = {
  model?: string;
  content?: Array<{ type: string; text?: string }>;
  usage?: { input_tokens?: number; output_tokens?: number };
};

export class AnthropicProvider implements AiProvider {
  readonly name = 'anthropic';
  readonly #config: AiProviderConfig;

  constructor(config: AiProviderConfig) {
    this.#config = config;
  }

  async complete(request: AiCompletionRequest): Promise<AiCompletionResult> {
    const base = (this.#config.baseUrl ?? 'https://api.anthropic.com').replace(/\/$/, '');
    const model = pickModel(this.#config.model, 'claude-3-5-haiku-latest');

    const system = request.messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n');
    const messages = request.messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role, content: m.content }));
    if (request.json && system) {
      messages.push({ role: 'user', content: 'Reply with a single JSON object and nothing else.' });
    }

    const response = await fetch(`${base}/v1/messages`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': this.#config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: request.model || model,
        system: system || undefined,
        messages,
        max_tokens: request.maxTokens ?? 2000,
        temperature: request.temperature ?? 0.2,
      }),
    });

    if (!response.ok) {
      throw new AiProviderError(this.name, await readError(response), response.status);
    }

    const data = (await response.json()) as AnthropicResponse;
    const content = (data.content ?? [])
      .filter((block) => block.type === 'text')
      .map((block) => block.text ?? '')
      .join('');

    return {
      provider: this.name,
      model: data.model ?? model,
      content,
      usage: {
        inputTokens: data.usage?.input_tokens ?? 0,
        outputTokens: data.usage?.output_tokens ?? 0,
      },
      raw: data as Record<string, unknown>,
    };
  }
}
