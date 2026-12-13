'use client';

import { useActionState } from 'react';
import { type ActionState, addAiProviderAction } from './actions';

const fieldClass =
  'w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--deep)]';

export function ProviderForm() {
  const [state, action, pending] = useActionState(addAiProviderAction, {} as ActionState);

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Provider key *</span>
          <input name="key" required className={fieldClass} placeholder="openai" />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Display name *</span>
          <input name="label" required className={fieldClass} placeholder="OpenAI" />
        </label>
        <label className="block text-sm font-medium sm:col-span-2">
          <span className="mb-1.5 block text-[var(--muted)]">API key</span>
          <input
            name="apiKey"
            type="password"
            autoComplete="off"
            className={fieldClass}
            placeholder="sk-… (encrypted with APP_SECRET)"
          />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Default model</span>
          <input name="defaultModel" className={fieldClass} placeholder="gpt-4.1-mini" />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Monthly budget (USD)</span>
          <input
            name="monthlyBudgetUsd"
            type="number"
            min={0}
            max={10000}
            defaultValue={20}
            className={fieldClass}
          />
        </label>
        <label className="block text-sm font-medium sm:col-span-2">
          <span className="mb-1.5 block text-[var(--muted)]">Base URL (optional)</span>
          <input name="baseUrl" className={fieldClass} placeholder="https://api.openai.com/v1" />
        </label>
      </div>

      {state.error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>
      ) : null}
      {state.ok ? (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{state.ok}</p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-[var(--deep)] px-5 py-3 text-sm font-bold text-white disabled:opacity-60"
      >
        {pending ? 'Saving…' : 'Save provider'}
      </button>
      <p className="text-xs text-[var(--muted)]">
        Keys are encrypted with AES-256-GCM before storage and never shown again in full.
      </p>
    </form>
  );
}
