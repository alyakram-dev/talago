import { Bot, Globe2, KeyRound, Languages, Sparkles } from 'lucide-react';
import { isEncryptionConfigured } from '@/lib/crypto';
import { listAiProviders, listLocales } from '@/lib/data/admin';
import { AdminBar, StatCard, StatusBadge } from '../_ui';
import { setDefaultLocaleAction, toggleAiProviderAction, toggleLocaleAction } from './actions';
import { InlineAction } from './inline-action';
import { ProviderForm } from './provider-form';

export const dynamic = 'force-dynamic';

export default async function AdminLanguages() {
  const [localeRows, providers] = await Promise.all([listLocales(), listAiProviders()]);
  const activeLocales = localeRows.filter((l) => l.isActive);
  const withUi = localeRows.filter((l) => l.uiMessages && Object.keys(l.uiMessages).length > 1);
  const encReady = isEncryptionConfigured();

  return (
    <div>
      <AdminBar
        title="Languages & AI"
        subtitle="Locale coverage, translation state, and AI provider budgets."
      />
      <div className="space-y-8 p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Locales enabled"
            value={`${activeLocales.length} / ${localeRows.length}`}
            icon={Globe2}
          />
          <StatCard
            label="UI message files"
            value={String(withUi.length)}
            hint="Ready to ship"
            icon={Languages}
          />
          <StatCard
            label="AI providers"
            value={String(providers.length)}
            hint="Translation & content"
            icon={Bot}
          />
        </div>

        <section className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
          <div className="border-b border-[var(--line)] px-5 py-4">
            <h2 className="font-bold">Languages</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Disabling a locale hides it from the storefront. Adding a brand-new language also
              needs its UI message file deployed.
            </p>
          </div>
          <div className="grid grid-cols-[1.1fr_1.4fr_0.6fr_0.8fr_0.9fr] border-b border-[var(--line)] px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
            <span>Code</span>
            <span>Language</span>
            <span>Dir</span>
            <span>Content</span>
            <span className="text-right">Actions</span>
          </div>
          {localeRows.map((row) => {
            const uiReady = Boolean(row.uiMessages && Object.keys(row.uiMessages).length > 1);
            return (
              <div
                key={row.code}
                className="grid grid-cols-[1.1fr_1.4fr_0.6fr_0.8fr_0.9fr] items-center border-b border-[var(--line)] px-5 py-3.5 text-sm last:border-0"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[#f1f4f4] px-2 py-1 font-mono text-xs font-bold uppercase">
                    {row.code}
                  </span>
                  {row.isDefault ? (
                    <span className="rounded-full bg-[#fff1ec] px-2 py-0.5 text-[10px] font-bold text-[var(--coral)]">
                      DEFAULT
                    </span>
                  ) : null}
                </div>
                <div>
                  <div className="font-semibold">{row.englishName}</div>
                  <div className="text-xs text-[var(--muted)]">{row.nativeName}</div>
                </div>
                <span className="text-xs uppercase text-[var(--muted)]">{row.direction}</span>
                <div className="text-xs">
                  <div className={uiReady ? 'text-emerald-600' : 'text-amber-600'}>
                    UI {uiReady ? 'ready' : 'missing'}
                  </div>
                  <div className="mt-0.5 text-[var(--muted)]">
                    {Number(row.productTranslations)} product strings
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  {!row.isDefault ? (
                    <InlineAction
                      action={setDefaultLocaleAction}
                      fields={{ code: row.code }}
                      label="Make default"
                      confirmLabel="Set as the default locale"
                    />
                  ) : null}
                  <InlineAction
                    action={toggleLocaleAction}
                    fields={{ code: row.code }}
                    label={row.isActive ? 'Disable' : 'Enable'}
                    tone={row.isActive ? 'danger' : 'primary'}
                    confirmLabel={row.isActive ? 'Hide this locale' : 'Enable this locale'}
                  />
                </div>
              </div>
            );
          })}
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.4fr_.6fr]">
          <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
            <div className="border-b border-[var(--line)] px-5 py-4">
              <h2 className="font-bold">AI providers</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Monthly budgets are enforced per provider. Usage below is for the current month.
              </p>
            </div>
            {providers.length === 0 ? (
              <div className="px-5 py-12 text-center text-sm text-[var(--muted)]">
                No AI provider connected yet. Add one to enable machine translation and content
                generation.
              </div>
            ) : (
              <div className="divide-y divide-[var(--line)]">
                {providers.map((p) => {
                  const spentUsd = p.spentThisMonthMicros / 1_000_000;
                  const pct =
                    p.monthlyBudgetUsd > 0
                      ? Math.min(100, (spentUsd / p.monthlyBudgetUsd) * 100)
                      : 0;
                  return (
                    <div key={p.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1f4f4] text-[var(--deep)]">
                            <Bot size={18} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 font-bold">
                              {p.label}
                              <StatusBadge value={p.isActive ? 'active' : 'paused'} />
                            </div>
                            <div className="mt-0.5 text-xs text-[var(--muted)]">
                              {p.defaultModel ?? 'No default model'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
                            <KeyRound size={13} />
                            {p.hasKey ? `••••${p.keyLast4 ?? ''}` : 'No key'}
                          </div>
                          <InlineAction
                            action={toggleAiProviderAction}
                            fields={{ id: p.id }}
                            label={p.isActive ? 'Pause' : 'Enable'}
                            tone={p.isActive ? 'danger' : 'primary'}
                          />
                        </div>
                      </div>
                      <div className="mt-3 flex items-center gap-4">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#eef1f2]">
                          <div
                            className="h-full rounded-full bg-[var(--coral)]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-44 text-right text-xs text-[var(--muted)]">
                          ${spentUsd.toFixed(2)} / ${p.monthlyBudgetUsd} · {p.callsThisMonth} calls
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-white p-5">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles size={17} className="text-[var(--coral)]" />
              <h2 className="font-bold">Connect a provider</h2>
            </div>
            {!encReady ? (
              <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">
                <b>APP_SECRET is not configured.</b> Add a 32+ character APP_SECRET to your
                environment before saving API keys — otherwise keys cannot be encrypted.
              </p>
            ) : null}
            <ProviderForm />
          </div>
        </section>
      </div>
    </div>
  );
}
