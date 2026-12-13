import 'server-only';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

/**
 * تشفير أسرار المنصة (مفاتيح الـ AI وبوابات الدفع).
 * المفتاح الرئيسي في المتغير APP_SECRET — لا يُحفظ في الداتابيز أبدًا.
 * لو ضاع APP_SECRET، المفاتيح المحفوظة تصبح غير قابلة للفك (وهذا مقصود).
 */
const ALGO = 'aes-256-gcm';
const VERSION = 'v1';

function masterKey(): Buffer {
  const raw = process.env.APP_SECRET;
  if (!raw || raw.length < 32) {
    throw new Error('APP_SECRET غير مضبوط أو أقصر من 32 حرفًا. لا يمكن تشفير أو فك أسرار المنصة.');
  }
  return createHash('sha256').update(raw).digest();
}

export function isEncryptionConfigured(): boolean {
  return Boolean(process.env.APP_SECRET && process.env.APP_SECRET.length >= 32);
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, masterKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [
    VERSION,
    iv.toString('base64url'),
    tag.toString('base64url'),
    encrypted.toString('base64url'),
  ].join('.');
}

export function decryptSecret(payload: string): string {
  const [version, ivB64, tagB64, dataB64] = payload.split('.');
  if (version !== VERSION || !ivB64 || !tagB64 || !dataB64) {
    throw new Error('صيغة السر غير معروفة');
  }
  const decipher = createDecipheriv(ALGO, masterKey(), Buffer.from(ivB64, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
}

/** عرض آمن للمفتاح: sk-...4f2a */
export function maskSecret(plain: string): string {
  if (plain.length <= 8) return '••••';
  return `${plain.slice(0, 3)}…${plain.slice(-4)}`;
}
