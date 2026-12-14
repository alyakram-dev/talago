import type { NotificationPayload, RenderedEmail } from './types';

const BRAND = {
  deep: '#07344d',
  coral: '#ee6b4d',
  sand: '#f7efe4',
  ink: '#122433',
  muted: '#5f7280',
  line: '#e6e9e8',
};

function str(payload: NotificationPayload, key: string, fallback = ''): string {
  const value = payload[key];
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function money(payload: NotificationPayload): string | null {
  const total = payload.totalMinor;
  const currency = payload.currency;
  if (typeof total !== 'number' || typeof currency !== 'string') return null;
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(total / 100);
  } catch {
    return `${currency} ${(total / 100).toFixed(2)}`;
  }
}

function tripDate(payload: NotificationPayload): string {
  const date = str(payload, 'serviceDate');
  const time = str(payload, 'startTime');
  return [date, time ? time.slice(0, 5) : ''].filter(Boolean).join(' · ');
}

function siteBase(siteUrl: string): string {
  return siteUrl.replace(/\/$/, '');
}

function button(href: string, label: string): string {
  return `<a href="${href}" style="display:inline-block;background:${BRAND.coral};color:#fff;text-decoration:none;font-weight:700;padding:13px 22px;border-radius:999px">${label}</a>`;
}

function layout(options: {
  locale: string;
  preheader: string;
  heading: string;
  intro: string;
  rows?: Array<[string, string]>;
  body?: string;
  cta?: { href: string; label: string };
  footer: string;
}): string {
  const rows = (options.rows ?? [])
    .filter(([, value]) => value)
    .map(
      ([label, value]) =>
        `<tr><td style="padding:7px 0;color:${BRAND.muted};font-size:13px">${label}</td><td style="padding:7px 0;text-align:right;font-weight:600;font-size:14px;color:${BRAND.ink}">${value}</td></tr>`,
    )
    .join('');

  return `<!doctype html>
<html lang="${options.locale}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${options.heading}</title></head>
<body style="margin:0;background:${BRAND.sand};font-family:Arial,Helvetica,sans-serif;color:${BRAND.ink}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${options.preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.sand};padding:28px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:18px;overflow:hidden">
<tr><td style="background:${BRAND.deep};padding:26px 32px">
<span style="color:#fff;font-size:24px;font-weight:800;letter-spacing:-1px">TALAGO<span style="color:${BRAND.coral}">.</span></span>
<div style="color:rgba(255,255,255,.55);font-size:10px;letter-spacing:3px;text-transform:uppercase;margin-top:4px">Travel, made personal</div>
</td></tr>
<tr><td style="padding:32px 32px 8px">
<h1 style="margin:0 0 12px;font-size:25px;line-height:1.25;color:${BRAND.deep}">${options.heading}</h1>
<p style="margin:0;color:${BRAND.muted};font-size:15px;line-height:1.65">${options.intro}</p>
${rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;border-top:1px solid ${BRAND.line};border-bottom:1px solid ${BRAND.line}">${rows}</table>` : ''}
${options.body ? `<div style="margin-top:20px;font-size:14px;line-height:1.7;color:${BRAND.muted}">${options.body}</div>` : ''}
${options.cta ? `<div style="margin-top:26px">${button(options.cta.href, options.cta.label)}</div>` : ''}
</td></tr>
<tr><td style="padding:26px 32px 32px">
<p style="margin:0;color:${BRAND.muted};font-size:12px;line-height:1.7">${options.footer}</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

function plain(lines: Array<string | null | undefined>): string {
  return lines.filter(Boolean).join('\n');
}

export function renderNotification(
  template: string,
  payload: NotificationPayload,
  locale: string,
  siteUrl: string,
): RenderedEmail {
  const base = siteBase(siteUrl);
  const reference = str(payload, 'reference');
  const productTitle = str(payload, 'productTitle', 'your TALAGO experience');
  const voucher = str(payload, 'voucherCode');
  const date = tripDate(payload);
  const total = money(payload);
  const discount =
    typeof payload.discountMinor === 'number' && payload.discountMinor > 0
      ? money({ totalMinor: payload.discountMinor, currency: payload.currency })
      : null;
  const accountUrl = `${base}/${locale}/account`;
  const bookingUrl = reference
    ? `${base}/${locale}/booking/${encodeURIComponent(reference)}`
    : accountUrl;

  switch (template) {
    case 'booking_confirmed_supplier':
      return {
        subject: `New confirmed booking ${reference} — ${productTitle}`,
        text: plain([
          `New confirmed TALAGO booking: ${reference}`,
          `Experience: ${productTitle}`,
          date ? `Date: ${date}` : '',
          total ? `Customer paid: ${total}` : '',
          `Open the supplier portal: ${base}/supplier/bookings`,
        ]),
        html: layout({
          locale,
          preheader: `New confirmed booking ${reference}`,
          heading: 'New confirmed booking',
          intro: `A traveller has booked <strong>${productTitle}</strong>. Please prepare for the service date below.`,
          rows: [
            ['Reference', reference],
            ['Experience', productTitle],
            ['Date', date],
            ['Customer paid', total ?? ''],
          ],
          cta: { href: `${base}/supplier/bookings`, label: 'Open supplier portal' },
          footer:
            'You are receiving this because you are a TALAGO supplier. Reply to this email if you need to change availability.',
        }),
      };

    case 'booking_cancelled_customer':
      return {
        subject: `Booking ${reference} cancelled — TALAGO`,
        text: plain([
          `Your booking ${reference} has been cancelled.`,
          `Experience: ${productTitle}`,
          date ? `Original date: ${date}` : '',
          str(payload, 'reason') ? `Reason: ${str(payload, 'reason')}` : '',
          'Any eligible refund is processed to the original payment method.',
          `View your bookings: ${accountUrl}`,
        ]),
        html: layout({
          locale,
          preheader: `Booking ${reference} has been cancelled`,
          heading: 'Your booking has been cancelled',
          intro: `We have cancelled <strong>${productTitle}</strong>. We are sorry for the change of plans.`,
          rows: [
            ['Reference', reference],
            ['Experience', productTitle],
            ['Original date', date],
            ['Reason', str(payload, 'reason')],
          ],
          body: 'Any eligible refund is returned to the original payment method. Your bank may take a few business days to show it.',
          cta: { href: accountUrl, label: 'View my bookings' },
          footer:
            'Questions? Reply to this email and our Hurghada team will help you plan an alternative.',
        }),
      };

    case 'booking_cancelled_supplier':
      return {
        subject: `Booking ${reference} cancelled — ${productTitle}`,
        text: plain([
          `Booking ${reference} was cancelled and refunded.`,
          `Experience: ${productTitle}`,
          date ? `Original date: ${date}` : '',
          str(payload, 'reason') ? `Reason: ${str(payload, 'reason')}` : '',
          'Please remove it from your schedule.',
        ]),
        html: layout({
          locale: 'en',
          preheader: `Booking ${reference} cancelled`,
          heading: 'A booking was cancelled',
          intro: `<strong>${productTitle}</strong> for ${reference} was cancelled and refunded to the traveller.`,
          rows: [
            ['Reference', reference],
            ['Experience', productTitle],
            ['Original date', date],
            ['Reason', str(payload, 'reason')],
          ],
          footer:
            'You are receiving this because you are a TALAGO supplier. No action is needed beyond updating your schedule.',
        }),
      };

    case 'booking_review_request':
      return {
        subject: `How was ${productTitle}?`,
        text: plain([
          `Thanks for travelling with TALAGO.`,
          `Tell other travellers about ${productTitle}.`,
          `Leave a review: ${accountUrl}`,
          reference ? `Booking: ${reference}` : '',
        ]),
        html: layout({
          locale,
          preheader: `Share your experience of ${productTitle}`,
          heading: 'How was your trip?',
          intro: `Thank you for choosing TALAGO. A short review of <strong>${productTitle}</strong> helps other travellers and supports our local hosts.`,
          rows: [
            ['Experience', productTitle],
            ['Date', date],
            ['Reference', reference],
          ],
          cta: { href: accountUrl, label: 'Leave a review' },
          footer: 'Reviews open once the trip is completed. Thank you for travelling with meaning.',
        }),
      };

    default:
      return {
        subject: `Your TALAGO booking ${reference} is confirmed`,
        text: plain([
          'Your booking is confirmed.',
          `Reference: ${reference}`,
          `Experience: ${productTitle}`,
          date ? `Date: ${date}` : '',
          voucher ? `Voucher: ${voucher}` : '',
          discount ? `Discount: ${discount} (${str(payload, 'couponCode')})` : '',
          total ? `Total paid: ${total}` : '',
          `View your booking: ${bookingUrl}`,
        ]),
        html: layout({
          locale,
          preheader: `Booking ${reference} confirmed`,
          heading: "You're booked!",
          intro: `Your place on <strong>${productTitle}</strong> is confirmed. Keep this email handy — it is your voucher.`,
          rows: [
            ['Reference', reference],
            ['Experience', productTitle],
            ['Date', date],
            ['Voucher', voucher],
            ...(discount
              ? ([['Discount', `${discount} (${str(payload, 'couponCode')})`]] as Array<
                  [string, string]
                >)
              : []),
            ['Total paid', total ?? ''],
          ],
          body: 'Please arrive a few minutes before the start time and bring the voucher on your phone. Free cancellation terms are shown on your booking page.',
          cta: { href: bookingUrl, label: 'View booking & voucher' },
          footer:
            'Need help? Reply to this email or contact our Hurghada team on WhatsApp. TALAGO Tours & Activities.',
        }),
      };
  }
}

const SHORT_INTROS: Record<string, string> = {
  en: 'is confirmed',
  ar: 'تم تأكيده',
  de: 'ist bestätigt',
  ru: 'подтверждено',
  fr: 'est confirmé',
  it: 'è confermato',
  pl: 'jest potwierdzona',
  cs: 'je potvrzena',
  ro: 'este confirmată',
  bg: 'е потвърдена',
  hy: 'հաստատված է',
};

/** رسالة قصيرة لواتساب أو SMS — نفس بيانات الحجز في سطور قليلة. */
export function renderShortMessage(
  payload: NotificationPayload,
  locale: string,
  siteUrl: string,
): { body: string } {
  const base = siteBase(siteUrl);
  const reference = str(payload, 'reference');
  const productTitle = str(payload, 'productTitle', 'TALAGO');
  const date = tripDate(payload);
  const voucher = str(payload, 'voucherCode');
  const url = reference ? `${base}/${locale}/booking/${encodeURIComponent(reference)}` : base;
  const language = SHORT_INTROS[locale.slice(0, 2)] ? locale.slice(0, 2) : 'en';

  const lines = [
    `TALAGO — ${productTitle} ${SHORT_INTROS[language]}${reference ? ` (${reference})` : ''}.`,
    date ? `${date}` : '',
    voucher ? `Voucher: ${voucher}` : '',
    url,
  ];
  return { body: lines.filter(Boolean).join('\n') };
}
