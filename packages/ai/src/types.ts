export type AiRole = 'system' | 'user' | 'assistant';

export type AiMessage = {
  role: AiRole;
  content: string;
};

export type AiCompletionRequest = {
  model: string;
  messages: AiMessage[];
  temperature?: number;
  maxTokens?: number;
  /** Ask the provider for strict JSON output when supported. */
  json?: boolean;
};

export type AiTokenUsage = {
  inputTokens: number;
  outputTokens: number;
};

export type AiCompletionResult = {
  provider: string;
  model: string;
  content: string;
  usage: AiTokenUsage;
  raw?: Record<string, unknown>;
};

export type AiProviderConfig = {
  apiKey: string;
  model?: string | null;
  baseUrl?: string | null;
};

export interface AiProvider {
  readonly name: string;
  complete(request: AiCompletionRequest): Promise<AiCompletionResult>;
}

export class AiProviderError extends Error {
  readonly status: number;
  readonly provider: string;

  constructor(provider: string, message: string, status = 500) {
    super(message);
    this.name = 'AiProviderError';
    this.provider = provider;
    this.status = status;
  }
}

export function pickModel(configured: string | null | undefined, fallback: string): string {
  return configured && configured.trim().length > 0 ? configured.trim() : fallback;
}

export async function readError(response: Response): Promise<string> {
  try {
    const text = await response.text();
    return text.slice(0, 500) || response.statusText;
  } catch {
    return response.statusText;
  }
}
