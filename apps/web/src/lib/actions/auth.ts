'use server';

import { redirect } from 'next/navigation';
import { signInDev, signOut } from '../auth';

export type LoginState = { error?: string };

function safeNext(value: FormDataEntryValue | null): string | null {
  if (typeof value !== 'string') return null;
  if (!value.startsWith('/') || value.startsWith('//')) return null;
  return value;
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  if (!email || !password) {
    return { error: 'Enter your email and password.' };
  }
  const user = await signInDev(email, password);
  if (!user) {
    return { error: 'Those details do not match. Try one of the demo accounts below.' };
  }
  const next = safeNext(formData.get('next'));
  if (next) redirect(next);
  redirect(user.role === 'admin' ? '/admin' : user.role === 'supplier' ? '/supplier' : '/en');
}

export async function logoutAction(): Promise<void> {
  await signOut();
  redirect('/login');
}
