/**
 * سجل اللغات — مصدر واحد للحقيقة.
 * الواجهة تقرأ منه، والأدمن بيقدر يضيف لغات جديدة في الداتابيز لاحقًا.
 * أي لغة هنا لازم يكون لها ملف رسائل: apps/web/messages/<code>.json
 */
export type Direction = 'ltr' | 'rtl';

export type LocaleDefinition = {
  code: string;
  englishName: string;
  nativeName: string;
  dir: Direction;
  /** اللغة الافتراضية للـ SEO وروابط بدون بادئة */
  isDefault?: boolean;
  /** حجم السوق: يحدد أولوية الترجمة */
  priority: 1 | 2 | 3;
};

export const LOCALES: readonly LocaleDefinition[] = [
  {
    code: 'en',
    englishName: 'English',
    nativeName: 'English',
    dir: 'ltr',
    isDefault: true,
    priority: 1,
  },
  { code: 'de', englishName: 'German', nativeName: 'Deutsch', dir: 'ltr', priority: 1 },
  { code: 'ru', englishName: 'Russian', nativeName: 'Русский', dir: 'ltr', priority: 1 },
  { code: 'ar', englishName: 'Arabic', nativeName: 'العربية', dir: 'rtl', priority: 2 },
  { code: 'pl', englishName: 'Polish', nativeName: 'Polski', dir: 'ltr', priority: 2 },
  { code: 'cs', englishName: 'Czech', nativeName: 'Čeština', dir: 'ltr', priority: 2 },
  { code: 'ro', englishName: 'Romanian', nativeName: 'Română', dir: 'ltr', priority: 2 },
  { code: 'bg', englishName: 'Bulgarian', nativeName: 'Български', dir: 'ltr', priority: 2 },
  { code: 'hy', englishName: 'Armenian', nativeName: 'Հայերեն', dir: 'ltr', priority: 3 },
  { code: 'fr', englishName: 'French', nativeName: 'Français', dir: 'ltr', priority: 3 },
  { code: 'it', englishName: 'Italian', nativeName: 'Italiano', dir: 'ltr', priority: 3 },
] as const;

export const DEFAULT_LOCALE = LOCALES.find((l) => l.isDefault)?.code ?? 'en';

export const LOCALE_CODES = LOCALES.map((l) => l.code);

export type LocaleCode = (typeof LOCALE_CODES)[number];

const byCode = new Map(LOCALES.map((l) => [l.code, l]));

export function getLocale(code: string): LocaleDefinition | undefined {
  return byCode.get(code);
}

export function getDirection(code: string): Direction {
  return byCode.get(code)?.dir ?? 'ltr';
}

export function isRtl(code: string): boolean {
  return getDirection(code) === 'rtl';
}

/** محدد اللغة حسب Accept-Language — احتياطي لو الـ middleware مش متاح */
export function negotiateLocale(acceptLanguage: string | null): LocaleCode {
  if (!acceptLanguage) return DEFAULT_LOCALE as LocaleCode;
  const parts = acceptLanguage
    .split(',')
    .map((part) => {
      const [tag, q] = part.trim().split(';q=');
      return { tag: tag?.trim().toLowerCase() ?? '', q: q ? Number.parseFloat(q) : 1 };
    })
    .filter((p) => p.tag && !Number.isNaN(p.q))
    .sort((a, b) => b.q - a.q);
  for (const part of parts) {
    const base = part.tag.split('-')[0];
    if (base && byCode.has(base)) return base as LocaleCode;
  }
  return DEFAULT_LOCALE as LocaleCode;
}

/** hreflang كامل للـ SEO */
export function hreflangAlternates(baseUrl: string, path: string) {
  return LOCALES.map((l) => ({
    hreflang: l.code,
    href: `${baseUrl.replace(/\/$/, '')}/${l.code}${path.startsWith('/') ? path : `/${path}`}`,
  }));
}

export const CURRENCY_BY_LOCALE: Record<string, string> = {
  en: 'EUR',
  de: 'EUR',
  fr: 'EUR',
  it: 'EUR',
  ar: 'AED',
  ru: 'USD',
  pl: 'EUR',
  cs: 'EUR',
  ro: 'EUR',
  bg: 'EUR',
  hy: 'USD',
};
