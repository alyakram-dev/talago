import { CircleDollarSign, Download, Receipt, TrendingUp, Wallet } from 'lucide-react';
import { monthlyFinancials } from '@/lib/data/finance';
import { AdminBar, EmptyState, formatMoney, StatCard } from '../_ui';

export const dynamic = 'force-dynamic';

export default async function AdminFinance() {
  const rows = await monthlyFinancials();

  const byCurrency = [...new Set(rows.map((row) => row.currency))]
    .map((code) => {
      const list = rows.filter((row) => row.currency === code);
      return {
        currency: code,
        gross: list.reduce((sum, row) => sum + row.grossMinor, 0),
        commission: list.reduce((sum, row) => sum + row.commissionMinor, 0),
        supplier: list.reduce((sum, row) => sum + row.supplierMinor, 0),
        refunds: list.reduce((sum, row) => sum + row.refundsMinor, 0),
        net: list.reduce((sum, row) => sum + row.netPlatformMinor, 0),
      };
    })
    .sort((a, b) => b.gross - a.gross);

  const primary = byCurrency[0];
  const currency = primary?.currency ?? 'EUR';

  return (
    <div>
      <AdminBar
        title="Finance"
        subtitle="Monthly revenue, platform commission, supplier payables and refunds."
        action={
          <a
            href="/api/admin/finance/export"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--line)] bg-white px-4 py-2.5 text-sm font-bold text-[var(--deep)] transition hover:border-[var(--deep)]"
          >
            <Download size={15} /> Export CSV
          </a>
        }
      />
      <div className="space-y-8 p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label={`Gross collected (${currency})`}
            value={formatMoney(primary?.gross ?? 0, currency)}
            hint="Confirmed & completed bookings"
            icon={Wallet}
          />
          <StatCard
            label="Platform commission"
            value={formatMoney(primary?.commission ?? 0, currency)}
            hint="Before refunds"
            icon={TrendingUp}
          />
          <StatCard
            label="Supplier payable"
            value={formatMoney(primary?.supplier ?? 0, currency)}
            hint="Owed to partners"
            icon={CircleDollarSign}
          />
          <StatCard
            label="Net platform"
            value={formatMoney(primary?.net ?? 0, currency)}
            hint={`Refunds ${formatMoney(primary?.refunds ?? 0, currency)}`}
            icon={Receipt}
          />
        </div>

        {byCurrency.length > 1 ? (
          <div className="flex flex-wrap gap-2">
            {byCurrency.map((row) => (
              <span
                key={row.currency}
                className="rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--muted)]"
              >
                {row.currency}: gross {formatMoney(row.gross, row.currency)} · net{' '}
                {formatMoney(row.net, row.currency)}
              </span>
            ))}
          </div>
        ) : null}

        {rows.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No financial activity yet"
            hint="Confirmed bookings, commission and refunds will appear here month by month."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                  <th className="px-5 py-4 text-left">Month</th>
                  <th className="px-5 py-4 text-left">Cur</th>
                  <th className="px-5 py-4 text-right">Paid</th>
                  <th className="px-5 py-4 text-right">Gross</th>
                  <th className="px-5 py-4 text-right">Discounts</th>
                  <th className="px-5 py-4 text-right">Commission</th>
                  <th className="px-5 py-4 text-right">Supplier</th>
                  <th className="px-5 py-4 text-right">Refunds</th>
                  <th className="px-5 py-4 text-right">Net platform</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={`${row.month}-${row.currency}`}
                    className="border-b border-[var(--line)] last:border-0"
                  >
                    <td className="px-5 py-4 font-semibold">{row.month}</td>
                    <td className="px-5 py-4 text-[var(--muted)]">{row.currency}</td>
                    <td className="px-5 py-4 text-right">{row.paidBookings}</td>
                    <td className="px-5 py-4 text-right">
                      {formatMoney(row.grossMinor, row.currency)}
                    </td>
                    <td className="px-5 py-4 text-right text-[var(--muted)]">
                      {row.discountMinor > 0
                        ? `−${formatMoney(row.discountMinor, row.currency)}`
                        : '—'}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {formatMoney(row.commissionMinor, row.currency)}
                    </td>
                    <td className="px-5 py-4 text-right text-[var(--muted)]">
                      {formatMoney(row.supplierMinor, row.currency)}
                    </td>
                    <td className="px-5 py-4 text-right text-[var(--muted)]">
                      {row.refundsMinor > 0
                        ? `−${formatMoney(row.refundsMinor, row.currency)}`
                        : '—'}
                    </td>
                    <td className="px-5 py-4 text-right font-bold">
                      {formatMoney(row.netPlatformMinor, row.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
