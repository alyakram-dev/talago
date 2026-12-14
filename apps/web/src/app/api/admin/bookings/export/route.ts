import { bookings, checkoutGroups, destinations, getDb, products, suppliers } from '@talago/db';
import { desc, eq } from 'drizzle-orm';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function escapeCsv(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** تصدير الحجوزات CSV — للأدمن فقط. */
export async function GET() {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return new Response('Unauthorized', { status: 401 });
  }

  const db = getDb();
  const rows = await db
    .select({
      reference: bookings.reference,
      basket: checkoutGroups.reference,
      status: bookings.status,
      product: bookings.productTitleSnapshot,
      option: bookings.optionNameSnapshot,
      type: products.type,
      customerName: bookings.customerName,
      customerEmail: bookings.customerEmail,
      customerPhone: bookings.customerPhone,
      serviceDate: bookings.serviceDate,
      serviceEndDate: bookings.serviceEndDate,
      nights: bookings.nights,
      startTime: bookings.startTime,
      participants: bookings.participants,
      currency: bookings.currency,
      totalMinor: bookings.totalMinor,
      discountMinor: bookings.discountMinor,
      couponCode: bookings.couponCode,
      commissionMinor: bookings.commissionMinor,
      supplierAmountMinor: bookings.supplierAmountMinor,
      destination: destinations.name,
      supplier: suppliers.name,
      createdAt: bookings.createdAt,
    })
    .from(bookings)
    .innerJoin(destinations, eq(destinations.id, bookings.destinationId))
    .innerJoin(suppliers, eq(suppliers.id, bookings.supplierId))
    .innerJoin(products, eq(products.id, bookings.productId))
    .leftJoin(checkoutGroups, eq(checkoutGroups.id, bookings.checkoutGroupId))
    .orderBy(desc(bookings.createdAt));

  const header = [
    'reference',
    'basket',
    'status',
    'type',
    'product',
    'option',
    'destination',
    'supplier',
    'customer_name',
    'customer_email',
    'customer_phone',
    'service_date',
    'service_end_date',
    'nights',
    'start_time',
    'adults',
    'children',
    'currency',
    'total',
    'discount',
    'coupon',
    'commission',
    'supplier_amount',
    'created_at',
  ].join(',');

  const lines = rows.map((row) => {
    const adults = row.participants
      .filter((p) => p.audience === 'adult')
      .reduce((sum, p) => sum + p.quantity, 0);
    const children = row.participants
      .filter((p) => p.audience === 'child')
      .reduce((sum, p) => sum + p.quantity, 0);
    return [
      row.reference,
      row.basket ?? '',
      row.status,
      row.type,
      row.product,
      row.option,
      row.destination,
      row.supplier,
      row.customerName,
      row.customerEmail,
      row.customerPhone ?? '',
      row.serviceDate,
      row.serviceEndDate ?? '',
      row.nights ?? '',
      row.startTime ?? '',
      adults,
      children,
      row.currency,
      (row.totalMinor / 100).toFixed(2),
      (row.discountMinor / 100).toFixed(2),
      row.couponCode ?? '',
      (row.commissionMinor / 100).toFixed(2),
      (row.supplierAmountMinor / 100).toFixed(2),
      row.createdAt.toISOString(),
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csv = `\uFEFF${[header, ...lines].join('\n')}`;
  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="talago-bookings-${stamp}.csv"`,
      'cache-control': 'no-store',
    },
  });
}
