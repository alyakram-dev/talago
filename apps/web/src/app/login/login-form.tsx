'use client';

import { useActionState } from 'react';
import { type LoginState, loginAction } from '@/lib/actions/auth';

const initial: LoginState = {};

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, initial);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ''} />
      <label className="block text-sm font-medium">
        <span className="mb-1.5 block text-[var(--muted)]">Email</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue="admin@talago.local"
          className="field text-sm"
        />
      </label>
      <label className="block text-sm font-medium">
        <span className="mb-1.5 block text-[var(--muted)]">Password</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          defaultValue="admin"
          className="field text-sm"
        />
      </label>
      {state.error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>
      ) : null}
      <button type="submit" disabled={pending} className="btn btn-dark btn-lg w-full disabled:opacity-60">
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
      <p className="rounded-xl bg-[#f7f8f8] px-4 py-3 text-center text-xs leading-5 text-[var(--muted)]">
        Demo · admin@talago.local / admin · supplier@talago.local / supplier
      </p>
    </form>
  );
}
