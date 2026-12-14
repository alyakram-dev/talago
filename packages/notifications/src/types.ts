export type NotificationPayload = Record<string, unknown>;

export type RenderedEmail = {
  subject: string;
  html: string;
  text: string;
};

export type EmailMessage = RenderedEmail & {
  to: string;
  from: string;
  replyTo?: string;
};

export interface EmailTransport {
  readonly name: string;
  send(message: EmailMessage): Promise<void>;
}

export type EmailTransportConfig = {
  resendApiKey?: string;
  from: string;
  replyTo?: string;
  allowConsole?: boolean;
};

export type MessagingChannel = 'whatsapp' | 'sms';

export type MessagingMessage = {
  channel: MessagingChannel;
  to: string;
  body: string;
};
