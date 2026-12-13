import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

type Messages = Record<string, unknown>;

/** دمج عميق: رسائل اللغة المطلوبة فوق الإنجليزية كاحتياطي */
function mergeMessages(base: Messages, override: Messages): Messages {
  const out: Messages = { ...base };
  for (const [key, value] of Object.entries(override)) {
    const current = out[key];
    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      current &&
      typeof current === 'object' &&
      !Array.isArray(current)
    ) {
      out[key] = mergeMessages(current as Messages, value as Messages);
    } else {
      out[key] = value;
    }
  }
  return out;
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const english = ((await import('../../messages/en.json')).default ?? {}) as Messages;
  const messages =
    locale === 'en'
      ? english
      : mergeMessages(
          english,
          ((await import(`../../messages/${locale}.json`)).default ?? {}) as Messages,
        );
  return { locale, messages };
});
