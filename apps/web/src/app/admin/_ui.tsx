import type { LucideIcon } from 'lucide-react';

export function AdminBar({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] bg-white px-6 py-6 lg:px-10">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{subtitle}</p>
      </div>
      {action}
    </header>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'default',
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: LucideIcon;
  tone?: 'default' | 'warn';
}) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-white p-5">
      <div className="flex items-center justify-between text-[var(--muted)]">
        <span className="text-sm">{label}</span>
        <Icon size={19} className={tone === 'warn' ? 'text-amber-500' : 'text-[var(--coral)]'} />
      </div>
      <div className="mt-4 text-3xl font-bold">{value}</div>
      {hint ? <div className="mt-2 text-xs text-[var(--muted)]">{hint}</div> : null}
    </div>
  );
}

const badgeTones: Record<string, string> = {
  active: 'bg-[#e6f6ee] text-emerald-700',
  published: 'bg-[#e6f6ee] text-emerald-700',
  confirmed: 'bg-[#e6f6ee] text-emerald-700',
  fulfilled: 'bg-[#e6f6ee] text-emerald-700',
  cancelled_by_customer: 'bg-red-50 text-red-700',
  cancelled_by_supplier: 'bg-red-50 text-red-700',
  expired: 'bg-slate-100 text-slate-500',
  no_show: 'bg-slate-100 text-slate-500',
  pending: 'bg-amber-50 text-amber-700',
  paid: 'bg-[#e6f6ee] text-emerald-700',
  in_transit: 'bg-sky-50 text-sky-700',
  requested: 'bg-amber-50 text-amber-700',
  processing: 'bg-sky-50 text-sky-700',
  succeeded: 'bg-[#e6f6ee] text-emerald-700',
  draft: 'bg-slate-100 text-slate-600',
  paused: 'bg-amber-50 text-amber-700',
  suspended: 'bg-red-50 text-red-700',
  archived: 'bg-slate-100 text-slate-500',
  own: 'bg-[#e8f1f9] text-[#07344d]',
  direct: 'bg-[#eef1f2] text-slate-600',
  api_feed: 'bg-violet-50 text-violet-700',
  machine: 'bg-amber-50 text-amber-700',
  queued: 'bg-amber-50 text-amber-700',
  sent: 'bg-[#e6f6ee] text-emerald-700',
  failed: 'bg-red-50 text-red-700',
  reviewed: 'bg-sky-50 text-sky-700',
};

export function StatusBadge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
        badgeTones[value] ?? 'bg-slate-100 text-slate-600'
      }`}
    >
      {value.replaceAll('_', ' ')}
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  hint,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  hint: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line)] bg-white px-6 py-14 text-center">
      {Icon ? (
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f4f6f6] text-[var(--muted)]">
          <Icon size={22} />
        </div>
      ) : null}
      <h3 className="mt-4 font-bold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-[var(--muted)]">{hint}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function formatMoney(minor: number, currency: string): string {
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(minor / 100);
}

export function relativeDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(d);
}
