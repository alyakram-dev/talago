'use client';

import { useActionState } from 'react';
import type { PaymentSettings } from '@/lib/data/admin';
import { type SettingsState, savePaymentSettingsAction } from './actions';

const fieldClass =
  'w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--deep)]';

export function PaymentSettingsForm({ config }: { config: PaymentSettings }) {
  const [state, action, pending] = useActionState(savePaymentSettingsAction, {} as SettingsState);

  return (
    <form action={action} className="space-y-5">
      <label className="block text-sm font-medium">
        <span className="mb-1.5 block text-[var(--muted)]">Active payment provider</span>
        <select name="activeProvider" defaultValue={config.activeProvider} className={fieldClass}>
          <option value="mock">Mock (development only)</option>
          <option value="tap">Tap Payments</option>
          <option value="paymob">Paymob (fallback)</option>
        </select>
      </label>

      <div className="rounded-xl border border-[var(--line)] p-4">
        <div className="mb-3 flex items-center justify-between">
          <b className="text-sm">Tap Payments</b>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              config.tapConfigured
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            {config.tapConfigured
              ? `Connected ••••${config.tapSecretLast4 ?? ''}`
              : 'Not connected'}
          </span>
        </div>
        <div className="space-y-3">
          <label className="block text-xs font-medium">
            <span className="mb-1 block text-[var(--muted)]">Public key</span>
            <input
              name="tapPublicKey"
              defaultValue={config.tapPublicKey}
              className={fieldClass}
              placeholder="pk_live_…"
            />
          </label>
          <label className="block text-xs font-medium">
            <span className="mb-1 block text-[var(--muted)]">Secret key (encrypted at rest)</span>
            <input
              name="tapSecretKey"
              type="password"
              autoComplete="off"
              className={fieldClass}
              placeholder={
                config.tapConfigured ? 'Leave empty to keep the current key' : 'sk_live_…'
              }
            />
          </label>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--line)] p-4">
        <div className="mb-3 flex items-center justify-between">
          <b className="text-sm">Paymob fallback</b>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              config.paymobConfigured
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            {config.paymobConfigured
              ? `Connected ••••${config.paymobLast4 ?? ''}`
              : 'Not connected'}
          </span>
        </div>
        <label className="block text-xs font-medium">
          <span className="mb-1 block text-[var(--muted)]">API key (encrypted at rest)</span>
          <input
            name="paymobApiKey"
            type="password"
            autoComplete="off"
            className={fieldClass}
            placeholder={
              config.paymobConfigured ? 'Leave empty to keep the current key' : 'API key…'
            }
          />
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
        {pending ? 'Saving…' : 'Save payment settings'}
      </button>
      <p className="text-xs text-[var(--muted)]">
        Secret keys are encrypted with AES-256-GCM using APP_SECRET. They are never rendered back to
        the browser.
      </p>
    </form>
  );
}
