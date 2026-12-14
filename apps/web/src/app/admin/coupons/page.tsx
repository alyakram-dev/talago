import { BadgePercent, CircleCheck, CircleSlash, Percent } from 'lucide-react';
import { listCoupons } from '@/lib/data/coupons';
import { AdminBar, EmptyState, formatMoney, StatCard } from '../_ui';
import { toggleCouponAction } from './actions';
import { CouponForm } from './coupon-form';

export const dynamic = 'force-dynamic';

function valueLabel(coupon: { type: string; value: number; currency: string }) {
  return coupon.type === 'percent'
    ? `${coupon.value}% off`
    : `${formatMoney(coupon.value, coupon.currency)} off`;
}

export default async function AdminCoupons() {
  const rows = await listCoupons();
  const active = rows.filter((row) => row.isActive).length;
  const used = rows.reduce((sum, row) => sum + Number(row.redemptionsCount), 0);

  return (
    <div>
      <AdminBar
        title="Discount codes"
        subtitle="Percent or fixed codes, scoped to experiences, stays or the whole basket."
        action={<CouponForm />}
      />
      <div className="p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Codes" value={String(rows.length)} icon={BadgePercent} />
          <StatCard label="Active" value={String(active)} icon={CircleCheck} />
          <StatCard label="Redemptions" value={String(used)} icon={Percent} />
        </div>

        {rows.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={BadgePercent}
              title="No discount codes yet"
              hint="Create a code to run a campaign — the basket applies it and records every redemption."
            />
          </div>
        ) : (
          <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
            <div className="grid grid-cols-[1.2fr_1.4fr_0.8fr_0.8fr_0.9fr_0.7fr] border-b border-[var(--line)] px-5 py-4 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              <span>Code</span>
              <span>Discount</span>
              <span>Scope</span>
              <span>Used</span>
              <span>Discount given</span>
              <span>Status</span>
            </div>
            {rows.map((row) => (
              <div
                key={row.id}
                className="grid grid-cols-[1.2fr_1.4fr_0.8fr_0.8fr_0.9fr_0.7fr] items-center border-b border-[var(--line)] px-5 py-4 text-sm last:border-0"
              >
                <div className="min-w-0">
                  <div className="font-mono font-bold">{row.code}</div>
                  <div className="mt-0.5 truncate text-xs text-[var(--muted)]">
                    {row.description ?? '—'}
                  </div>
                </div>
                <div>
                  {valueLabel(row)}
                  {row.minSubtotalMinor > 0 ? (
                    <div className="text-xs text-[var(--muted)]">
                      min {formatMoney(row.minSubtotalMinor, row.currency)}
                    </div>
                  ) : null}
                </div>
                <span className="capitalize text-[var(--muted)]">{row.scope}</span>
                <span>
                  {row.redemptionsCount}
                  {row.maxRedemptions ? ` / ${row.maxRedemptions}` : ''}
                </span>
                <span className="text-[var(--muted)]">
                  {formatMoney(Number(row.discountUsedMinor), row.currency)}
                </span>
                <form action={toggleCouponAction}>
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="next" value={row.isActive ? '' : 'on'} />
                  <button
                    type="submit"
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      row.isActive ? 'bg-[#e6f6ee] text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {row.isActive ? <CircleCheck size={13} /> : <CircleSlash size={13} />}
                    {row.isActive ? 'Active' : 'Paused'}
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
