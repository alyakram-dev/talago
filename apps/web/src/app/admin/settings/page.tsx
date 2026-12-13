import { CreditCard, ShieldCheck } from 'lucide-react';
import { isEncryptionConfigured } from '@/lib/crypto';
import { getPaymentSettings, getPlatformSettings } from '@/lib/data/admin';
import { AdminBar } from '../_ui';
import { PaymentSettingsForm } from './payment-form';
import { PlatformSettingsForm } from './platform-form';

export const dynamic = 'force-dynamic';

export default async function AdminSettings() {
  const [defaults, payments] = await Promise.all([getPlatformSettings(), getPaymentSettings()]);
  const encReady = isEncryptionConfigured();

  return (
    <div>
      <AdminBar
        title="Settings"
        subtitle="Company details, storefront defaults, payments, and AI behaviour."
      />
      <div className="grid gap-6 p-6 lg:p-10 xl:grid-cols-[1.4fr_.6fr]">
        <div className="rounded-2xl border border-[var(--line)] bg-white p-6 lg:p-8">
          <PlatformSettingsForm defaults={defaults} />
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-[var(--line)] bg-white p-6">
            <div className="mb-5 flex items-center gap-2">
              <CreditCard size={18} className="text-[var(--coral)]" />
              <h2 className="font-bold">Payments</h2>
            </div>
            <PaymentSettingsForm config={payments} />
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-white p-6">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck size={18} className="text-[var(--deep)]" />
              <h2 className="font-bold">Security status</h2>
            </div>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center justify-between gap-3 rounded-xl bg-[#f7f8f8] px-4 py-3">
                <span className="text-[var(--muted)]">APP_SECRET</span>
                <span
                  className={encReady ? 'font-bold text-emerald-600' : 'font-bold text-red-600'}
                >
                  {encReady ? 'Configured' : 'Missing'}
                </span>
              </li>
              <li className="flex items-center justify-between gap-3 rounded-xl bg-[#f7f8f8] px-4 py-3">
                <span className="text-[var(--muted)]">Database</span>
                <span className="font-bold">
                  {process.env.DATABASE_URL ? 'Supabase / Postgres' : 'Local PGlite'}
                </span>
              </li>
              <li className="flex items-center justify-between gap-3 rounded-xl bg-[#f7f8f8] px-4 py-3">
                <span className="text-[var(--muted)]">Session secret</span>
                <span
                  className={
                    process.env.SESSION_SECRET
                      ? 'font-bold text-emerald-600'
                      : 'font-bold text-amber-600'
                  }
                >
                  {process.env.SESSION_SECRET ? 'Configured' : 'Dev default'}
                </span>
              </li>
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-[var(--muted)]">
              In production set APP_SECRET, SESSION_SECRET, DATABASE_URL and Supabase keys as
              environment variables in Vercel. Never commit them.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
