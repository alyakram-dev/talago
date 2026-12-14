import type { MessagingMessage } from './types';

/** Base64 بسيط بدون الاعتماد على Buffer أو btoa (بيانات اعتماد ASCII فقط). */
function toBase64(input: string): string {
  const table = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let index = 0; index < input.length; index += 3) {
    const first = input.charCodeAt(index) & 255;
    const hasSecond = index + 1 < input.length;
    const hasThird = index + 2 < input.length;
    const second = hasSecond ? input.charCodeAt(index + 1) & 255 : 0;
    const third = hasThird ? input.charCodeAt(index + 2) & 255 : 0;
    const e1 = first >> 2;
    const e2 = ((first & 3) << 4) | (second >> 4);
    const e3 = hasSecond ? ((second & 15) << 2) | (third >> 6) : 64;
    const e4 = hasThird ? third & 63 : 64;
    out +=
      table.charAt(e1) +
      table.charAt(e2) +
      (e3 === 64 ? '=' : table.charAt(e3)) +
      (e4 === 64 ? '=' : table.charAt(e4));
  }
  return out;
}

export interface MessagingTransport {
  readonly name: string;
  send(message: MessagingMessage): Promise<void>;
}

/** في التطوير: يطبع الرسالة في اللوج بدل إرسالها. */
export class ConsoleMessagingTransport implements MessagingTransport {
  readonly name = 'console';

  async send(message: MessagingMessage): Promise<void> {
    console.info(
      `[notifications] ${message.channel} to=${message.to} body="${message.body.slice(0, 160)}"`,
    );
  }
}

export type TwilioConfig = {
  accountSid: string;
  authToken: string;
  smsFrom?: string;
  whatsappFrom?: string;
};

/** إرسال SMS/WhatsApp عبر Twilio REST API. */
export class TwilioMessagingTransport implements MessagingTransport {
  readonly name = 'twilio';

  constructor(private readonly config: TwilioConfig) {}

  async send(message: MessagingMessage): Promise<void> {
    const from =
      message.channel === 'whatsapp'
        ? (this.config.whatsappFrom ?? 'whatsapp:+14155238886')
        : this.config.smsFrom;
    if (!from) throw new Error(`No Twilio sender configured for ${message.channel}`);

    const to =
      message.channel === 'whatsapp' && !message.to.startsWith('whatsapp:')
        ? `whatsapp:${message.to}`
        : message.to;

    const body = new URLSearchParams({ To: to, From: from, Body: message.body });
    const auth = toBase64(`${this.config.accountSid}:${this.config.authToken}`);
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(this.config.accountSid)}/Messages.json`,
      {
        method: 'POST',
        headers: {
          authorization: `Basic ${auth}`,
          'content-type': 'application/x-www-form-urlencoded',
        },
        body,
      },
    );

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Twilio ${response.status}: ${detail.slice(0, 300)}`);
    }
  }
}

export type MessagingConfig = {
  accountSid?: string;
  authToken?: string;
  smsFrom?: string;
  whatsappFrom?: string;
  allowConsole?: boolean;
};

/**
 * ينشئ ناقل الرسائل المناسب.
 * بدون مفاتيح Twilio: كونسول في التطوير، وnull في الإنتاج (يُتخطى الإرسال بهدوء).
 */
export function createMessagingTransport(config: MessagingConfig): MessagingTransport | null {
  if (config.accountSid && config.authToken) {
    if (!config.smsFrom && !config.whatsappFrom) return null;
    return new TwilioMessagingTransport({
      accountSid: config.accountSid,
      authToken: config.authToken,
      smsFrom: config.smsFrom,
      whatsappFrom: config.whatsappFrom,
    });
  }
  return config.allowConsole ? new ConsoleMessagingTransport() : null;
}
