'use client';

import { cloneElement, isValidElement, useActionState, useId } from 'react';
import type { PlatformSettings } from '@/lib/data/admin';
import { type SettingsState, savePlatformSettingsAction } from './actions';

const fieldClass =
  'w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--deep)]';

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  const id = useId();
  const control = isValidElement<{ id?: string }>(children)
    ? cloneElement(children, { id })
    : children;
  return (
    <div className="block text-sm font-medium">
      <label htmlFor={id} className="mb-1.5 block text-[var(--muted)]">
        {label}
      </label>
      {control}
      {hint ? (
        <span className="mt-1 block text-xs font-normal text-[var(--muted)]">{hint}</span>
      ) : null}
    </div>
  );
}

export function PlatformSettingsForm({ defaults }: { defaults: PlatformSettings }) {
  const [state, action, pending] = useActionState(savePlatformSettingsAction, {} as SettingsState);

  return (
    <form action={action} className="space-y-6">
      <div>
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
          Platform
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Platform name">
            <input
              name="platformName"
              defaultValue={defaults.platformName}
              className={fieldClass}
            />
          </Field>
          <Field label="Support email">
            <input
              name="supportEmail"
              type="email"
              defaultValue={defaults.supportEmail}
              className={fieldClass}
              placeholder="support@yourdomain.com"
            />
          </Field>
          <Field label="Default locale">
            <select
              name="defaultLocale"
              defaultValue={defaults.defaultLocale}
              className={fieldClass}
            >
              {['en', 'de', 'ru', 'ar', 'pl', 'cs', 'ro', 'bg', 'hy', 'fr', 'it'].map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Default currency">
            <input
              name="defaultCurrency"
              defaultValue={defaults.defaultCurrency}
              maxLength={3}
              className={fieldClass}
            />
          </Field>
          <Field label="Commission %" hint="Applied when a supplier has no custom rate.">
            <input
              name="commissionBps"
              type="number"
              min={0}
              max={60}
              step="0.5"
              defaultValue={(defaults.commissionBps / 100).toString()}
              className={fieldClass}
            />
          </Field>
          <Field label="Slot hold (minutes)" hint="How long a seat is reserved during checkout.">
            <input
              name="holdMinutes"
              type="number"
              min={5}
              max={120}
              defaultValue={defaults.holdMinutes}
              className={fieldClass}
            />
          </Field>
        </div>
      </div>

      <div>
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
          Company & legal
        </h3>
        <p className="mb-4 rounded-xl bg-[#f7f8f8] px-4 py-3 text-xs text-[var(--muted)]">
          These details appear on invoices, vouchers and the legal pages. Keep them exactly as
          registered with the Egyptian authorities.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Registered legal name">
            <input name="legalName" defaultValue={defaults.legalName} className={fieldClass} />
          </Field>
          <Field label="Commercial registration no.">
            <input
              name="registrationNumber"
              defaultValue={defaults.registrationNumber}
              className={fieldClass}
            />
          </Field>
          <Field label="Tax ID (الرقم الضريبي)">
            <input name="taxId" defaultValue={defaults.taxId} className={fieldClass} />
          </Field>
          <Field label="Tourism license no.">
            <input
              name="tourismLicense"
              defaultValue={defaults.tourismLicense}
              className={fieldClass}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Registered address">
              <textarea
                name="address"
                rows={3}
                defaultValue={defaults.address}
                className={fieldClass}
              />
            </Field>
          </div>
        </div>
      </div>

      <div>
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
          Notifications
        </h3>
        <label className="flex items-start gap-3 rounded-xl border border-[var(--line)] p-4 text-sm">
          <input
            type="checkbox"
            name="whatsappEnabled"
            defaultChecked={defaults.whatsappEnabled}
            className="mt-0.5 h-4 w-4"
          />
          <span>
            <b className="block">Send WhatsApp confirmations</b>
            <span className="text-xs text-[var(--muted)]">
              When a traveller adds a phone number, queue a WhatsApp message alongside the email.
              Requires Twilio credentials in production.
            </span>
          </span>
        </label>
      </div>

      <div>
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
          AI translation
        </h3>
        <div className="space-y-3">
          <label className="flex items-start gap-3 rounded-xl border border-[var(--line)] p-4 text-sm">
            <input
              type="checkbox"
              name="translationEnabled"
              defaultChecked={defaults.translationEnabled}
              className="mt-0.5 h-4 w-4"
            />
            <span>
              <b className="block">Enable machine translation</b>
              <span className="text-xs text-[var(--muted)]">
                Allows generating translations from the products screen.
              </span>
            </span>
          </label>
          <label className="flex items-start gap-3 rounded-xl border border-[var(--line)] p-4 text-sm">
            <input
              type="checkbox"
              name="autoPublishTranslations"
              defaultChecked={defaults.autoPublishTranslations}
              className="mt-0.5 h-4 w-4"
            />
            <span>
              <b className="block">Auto-publish translations</b>
              <span className="text-xs text-[var(--muted)]">
                Off is safer: translations stay in “reviewed” state until a human approves them.
              </span>
            </span>
          </label>
        </div>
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
        className="rounded-xl bg-[var(--coral)] px-5 py-3 text-sm font-bold text-white disabled:opacity-60"
      >
        {pending ? 'Saving…' : 'Save settings'}
      </button>
    </form>
  );
}
