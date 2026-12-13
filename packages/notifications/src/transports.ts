import type { EmailMessage, EmailTransport, EmailTransportConfig } from './types';

class ResendTransport implements EmailTransport {
  readonly name = 'resend';
  constructor(private readonly apiKey: string) {}

  async send(message: EmailMessage): Promise<void> {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: message.from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
        ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Resend ${response.status}: ${detail.slice(0, 300)}`);
    }
  }
}

class ConsoleTransport implements EmailTransport {
  readonly name = 'console';

  async send(message: EmailMessage): Promise<void> {
    console.info(
      `[notifications] email to=${message.to} subject="${message.subject}" from="${message.from}"`,
    );
  }
}

/**
 * في الإنتاج لازم Resend (أو مزوّد حقيقي). في التطوير بنطبع الإيميل في اللوج
 * بدل ما نبعته، عشان ما نحرقش رصيد ولا نبعت لعملاء وهميين.
 */
export function createEmailTransport(config: EmailTransportConfig): EmailTransport {
  if (config.resendApiKey) return new ResendTransport(config.resendApiKey);
  if (config.allowConsole) return new ConsoleTransport();
  throw new Error('No email transport configured. Set RESEND_API_KEY.');
}
