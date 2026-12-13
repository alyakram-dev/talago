/**
 * جلسات المنصة.
 * - الإنتاج: Supabase Auth (email/password) + جدول profiles للأدوار.
 * - التطوير: جلسة موقّعة HMAC على الكوكيز، مع حسابات تجريبية جاهزة.
 *
 * قاعدة مهمة: الدور يأتي من جدول profiles فقط، وليس من الكوكي أو من الـ metadata،
 * حتى لا يستطيع المستخدم رفع صلاحياته بنفسه.
 */
import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { profiles } from '@talago/db';
import { eq } from 'drizzle-orm';
import { cookies } from 'next/headers';

export type Role = 'customer' | 'supplier' | 'admin';

export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  supplierId: string | null;
  locale: string;
};

const COOKIE = 'talago_session';
const secret = process.env.SESSION_SECRET ?? 'dev-only-insecure-secret-change-me';

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function sign(payload: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** حسابات التطوير — تُطابق صفوف profiles التي ينشئها dev-seed */
export const DEV_USERS: Array<SessionUser & { password: string }> = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'admin@talago.local',
    fullName: 'TALAGO Admin',
    role: 'admin',
    supplierId: null,
    locale: 'en',
    password: 'admin',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    email: 'supplier@talago.local',
    fullName: 'Hurghada Partner',
    role: 'supplier',
    supplierId: null,
    locale: 'en',
    password: 'supplier',
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    email: 'traveller@talago.local',
    fullName: 'Demo Traveller',
    role: 'customer',
    supplierId: null,
    locale: 'en',
    password: 'customer',
  },
];

function encodeCookie(user: Omit<SessionUser, 'password'>): string {
  const payload = Buffer.from(JSON.stringify(user)).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

function decodeCookie(raw: string | undefined): SessionUser | null {
  if (!raw) return null;
  const [payload, signature] = raw.split('.');
  if (!payload || !signature || !safeEqual(sign(payload), signature)) return null;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString()) as SessionUser;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  return decodeCookie(store.get(COOKIE)?.value);
}

export async function requireRole(role: Role | Role[]): Promise<SessionUser> {
  const user = await getSession();
  const allowed = Array.isArray(role) ? role : [role];
  if (!user || !allowed.includes(user.role)) {
    throw new Error('UNAUTHORIZED');
  }
  return user;
}

export async function signInDev(email: string, password: string): Promise<SessionUser | null> {
  const match = DEV_USERS.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password,
  );
  if (!match) return null;
  const { password: _pw, ...user } = match;
  const store = await cookies();
  store.set(COOKIE, encodeCookie(user), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 14,
  });
  return user;
}

export async function signInAs(user: SessionUser): Promise<void> {
  const store = await cookies();
  store.set(COOKIE, encodeCookie(user), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function signOut(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

/**
 * يحوّل مستخدم Supabase إلى صف profile — الدور من الداتابيز فقط.
 * يُستدعى من callback بعد تسجيل الدخول في الإنتاج.
 */
export async function loadProfile(userId: string): Promise<SessionUser | null> {
  const { getDb } = await import('@talago/db');
  const db = getDb();
  const [row] = await db.select().from(profiles).where(eq(profiles.id, userId)).limit(1);
  if (!row || !row.isActive) return null;
  return {
    id: row.id,
    email: row.email ?? '',
    fullName: row.fullName ?? '',
    role: row.role,
    supplierId: row.supplierId ?? null,
    locale: row.locale,
  };
}
