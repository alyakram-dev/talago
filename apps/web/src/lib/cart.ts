/**
 * سلة المتصفح.
 * السلة تعيش في localStorage عشان العميل يقدر يضيف تجارب وإقامات
 * من غير حساب، والأسعار النهائية دايمًا تُحسب على السيرفر قبل الدفع.
 */
export type CartItemType = 'experience' | 'stay';

export type CartItem = {
  /** مفتاح فريد للعنصر داخل السلة */
  key: string;
  type: CartItemType;
  productSlug: string;
  optionId: string;
  slotId: string | null;
  /** تاريخ التجربة (YYYY-MM-DD) */
  date: string | null;
  checkIn: string | null;
  checkOut: string | null;
  startTime: string | null;
  adults: number;
  children: number;
  title: string;
  optionName: string;
  destinationName: string;
  image: string | null;
  unitMinor: number;
  childMinor: number | null;
  per: 'person' | 'night';
  currency: string;
};

export type CartInput = Omit<CartItem, 'key'>;

export const CART_STORAGE_KEY = 'talago.cart.v1';
export const CART_EVENT = 'talago:cart';

export function cartItemKey(item: CartInput): string {
  return [
    item.type,
    item.productSlug,
    item.optionId,
    item.slotId ?? '',
    item.date ?? '',
    item.checkIn ?? '',
    item.checkOut ?? '',
    item.adults,
    item.children,
  ].join('|');
}

export function readCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.key === 'string' &&
        (item.type === 'experience' || item.type === 'stay') &&
        typeof item.productSlug === 'string' &&
        typeof item.optionId === 'string' &&
        Number.isFinite(item.adults),
    );
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: items }));
}

export function addToCart(input: CartInput): CartItem[] {
  const item: CartItem = { ...input, key: cartItemKey(input) };
  const current = readCart().filter((entry) => entry.key !== item.key);
  const next = [...current, item];
  writeCart(next);
  return next;
}

export function removeCartItem(key: string): CartItem[] {
  const next = readCart().filter((item) => item.key !== key);
  writeCart(next);
  return next;
}

export function clearCart(): void {
  writeCart([]);
}

export function cartItemTotalMinor(item: CartItem): number {
  if (item.type === 'stay') {
    const nights = nightsBetween(item.checkIn ?? '', item.checkOut ?? '');
    return item.unitMinor * Math.max(1, nights);
  }
  return item.adults * item.unitMinor + item.children * (item.childMinor ?? item.unitMinor);
}

export function cartTotalMinor(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + cartItemTotalMinor(item), 0);
}

/** عدد الليالي بين تاريخين — نقصّ اليوم عند نفس تاريخ الوصول */
export function nightsBetween(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const start = Date.parse(`${checkIn}T12:00:00Z`);
  const end = Date.parse(`${checkOut}T12:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
  return Math.round((end - start) / 86_400_000);
}

export function addDays(date: string, days: number): string {
  const base = new Date(`${date}T12:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}
