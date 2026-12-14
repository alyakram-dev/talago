import { getSession } from '@/lib/auth';
import { monthlyFinancials } from '@/lib/data/finance';

export const dynamic = 'force-dynamic';

function escapeCsv(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** تصدير التقرير المالي الشهري CSV — للأدمن فقط. */
export async function GET() {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return new Response('Unauthorized', { status: 401 });
  }

  const rows = await monthlyFinancials();
  const header = [
    'month',
    'currency',
    'paid_bookings',
    'gross',
    'discounts',
    'commission',
    'supplier_payable',
    'tax',
    'refunds',
    'net_platform',
  ].join(',');

  const lines = rows.map((row) =>
    [
      row.month,
      row.currency,
      row.paidBookings,
      (row.grossMinor / 100).toFixed(2),
      (row.discountMinor / 100).toFixed(2),
      (row.commissionMinor / 100).toFixed(2),
      (row.supplierMinor / 100).toFixed(2),
      (row.taxMinor / 100).toFixed(2),
      (row.refundsMinor / 100).toFixed(2),
      (row.netPlatformMinor / 100).toFixed(2),
    ]
      .map(escapeCsv)
      .join(','),
  );

  const csv = `\uFEFF${[header, ...lines].join('\n')}`;
  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="talago-finance-${stamp}.csv"`,
      'cache-control': 'no-store',
    },
  });
}
