import {
  type AiCompletionRequest,
  type AiCompletionResult,
  type AiProvider,
  type AiProviderConfig,
  AiProviderError,
  pickModel,
  readError,
} from './types';

type GeminiResponse = {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
};

export class GeminiProvider implements AiProvider {
  readonly name = 'gemini';
  readonly #config: AiProviderConfig;

  constructor(config: AiProviderConfig) {
    this.#config = config;
  }

  async complete(request: AiCompletionRequest): Promise<AiCompletionResult> {
    const base = (this.#config.baseUrl ?? 'https://generativelanguage.googleapis.com').replace(
      /\/$/,
      '',
    );
    const model = pickModel(this.#config.model, 'gemini-2.0-flash');

    const system = request.messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n');
    const contents = request.messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

    const response = await fetch(
      `${base}/v1beta/models/${encodeURIComponent(request.model || model)}:generateContent?key=${encodeURIComponent(this.#config.apiKey)}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
          contents,
          generationConfig: {
            temperature: request.temperature ?? 0.2,
            maxOutputTokens: request.maxTokens ?? 2000,
            ...(request.json ? { responseMimeType: 'application/json' } : {}),
          },
        }),
      },
    );

    if (!response.ok) {
      throw new AiProviderError(this.name, await readError(response), response.status);
    }

    const data = (await response.json()) as GeminiResponse;
    const content = (data.candidates?.[0]?.content?.parts ?? [])
      .map((part) => part.text ?? '')
      .join('');

    return {
      provider: this.name,
      model,
      content,
      usage: {
        inputTokens: data.usageMetadata?.promptTokenCount ?? 0,
        outputTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
      },
      raw: data as Record<string, unknown>,
    };
  }
}
