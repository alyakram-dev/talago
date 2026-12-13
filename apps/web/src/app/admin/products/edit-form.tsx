'use client';

import { useActionState } from 'react';
import type { AdminProductDetail } from '@/lib/data/admin';
import { type ProductEditState, setProductStatusAction, updateProductAction } from './edit-actions';

const field =
  'mt-2 w-full rounded-xl border border-[var(--line)] px-4 py-3 text-sm font-normal outline-none focus:border-[var(--deep)]';
const label = 'grid text-sm font-semibold';
const area = `${field} leading-6`;

function Alert({ state }: { state: ProductEditState }) {
  if (state.error) {
    return (
      <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {state.error}
      </p>
    );
  }
  if (state.ok) {
    return (
      <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
        {state.ok}
      </p>
    );
  }
  return null;
}

const NEXT_ACTIONS: Record<string, Array<{ status: string; label: string; tone: string }>> = {
  draft: [
    {
      status: 'pending_review',
      label: 'Send to review',
      tone: 'border border-[var(--line)] bg-white',
    },
    { status: 'published', label: 'Publish', tone: 'bg-emerald-600 text-white' },
  ],
  pending_review: [
    { status: 'draft', label: 'Back to draft', tone: 'border border-[var(--line)] bg-white' },
    { status: 'published', label: 'Publish', tone: 'bg-emerald-600 text-white' },
  ],
  published: [
    {
      status: 'pending_review',
      label: 'Unpublish to review',
      tone: 'border border-[var(--line)] bg-white',
    },
    { status: 'archived', label: 'Archive', tone: 'border border-red-200 bg-red-50 text-red-700' },
  ],
  archived: [
    { status: 'draft', label: 'Restore as draft', tone: 'border border-[var(--line)] bg-white' },
  ],
};

export function ProductEditForm({
  product,
  destinations,
}: {
  product: AdminProductDetail;
  destinations: Array<{ id: string; name: string; countryCode: string }>;
}) {
  const [state, action, pending] = useActionState<ProductEditState, FormData>(
    updateProductAction,
    {},
  );
  const [statusState, statusAction, statusPending] = useActionState<ProductEditState, FormData>(
    setProductStatusAction,
    {},
  );

  const option = product.options[0] ?? null;
  const adult = option?.prices.find((price) => price.audience === 'adult');
  const child = option?.prices.find((price) => price.audience === 'child');
  const currency = adult?.currency ?? 'EUR';
  const actions = NEXT_ACTIONS[product.status] ?? NEXT_ACTIONS.draft ?? [];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--line)] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold">Publishing</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Publishing requires an English title, a cover image and an active adult price.
            </p>
          </div>
          <form action={statusAction} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="id" value={product.id} />
            {actions.map((item) => (
              <button
                key={item.status}
                type="submit"
                name="status"
                value={item.status}
                disabled={statusPending}
                className={`rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-60 ${item.tone}`}
              >
                {item.label}
              </button>
            ))}
          </form>
        </div>
        <div className="mt-3">
          <Alert state={statusState} />
        </div>
      </div>

      <form action={action} className="space-y-6">
        <input type="hidden" name="id" value={product.id} />

        <div className="grid gap-5 rounded-2xl border border-[var(--line)] bg-white p-6">
          <h2 className="font-bold">English content</h2>
          <label className={label}>
            Title
            <input
              name="title"
              required
              minLength={5}
              maxLength={160}
              defaultValue={product.translation?.title ?? ''}
              className={field}
            />
          </label>
          <label className={label}>
            Short summary
            <input
              name="summary"
              maxLength={300}
              defaultValue={product.translation?.summary ?? ''}
              className={field}
            />
          </label>
          <label className={label}>
            Full description
            <textarea
              name="description"
              rows={6}
              defaultValue={product.translation?.description ?? ''}
              className={area}
            />
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className={label}>
              Highlights (one per line)
              <textarea
                name="highlights"
                rows={4}
                defaultValue={product.translation?.highlights.join('\n') ?? ''}
                className={area}
              />
            </label>
            <label className={label}>
              What to bring (one per line)
              <textarea
                name="whatToBring"
                rows={4}
                defaultValue={product.translation?.whatToBring.join('\n') ?? ''}
                className={area}
              />
            </label>
            <label className={label}>
              Included (one per line)
              <textarea
                name="included"
                rows={4}
                defaultValue={product.translation?.included.join('\n') ?? ''}
                className={area}
              />
            </label>
            <label className={label}>
              Not included (one per line)
              <textarea
                name="excluded"
                rows={4}
                defaultValue={product.translation?.excluded.join('\n') ?? ''}
                className={area}
              />
            </label>
          </div>
        </div>

        <div className="grid gap-5 rounded-2xl border border-[var(--line)] bg-white p-6 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">Logistics</h2>
          <label className={label}>
            Destination
            <select
              name="destinationId"
              required
              defaultValue={product.destinationId}
              className={field}
            >
              {destinations.map((destination) => (
                <option key={destination.id} value={destination.id}>
                  {destination.name} ({destination.countryCode})
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            Type
            <select name="type" defaultValue={product.type} className={field}>
              <option value="experience">Experience</option>
              <option value="stay">Stay</option>
              <option value="transfer">Transfer</option>
            </select>
          </label>
          <label className={label}>
            Duration (hours)
            <input
              name="durationHours"
              type="number"
              min={0}
              step={0.5}
              defaultValue={product.durationMinutes ? product.durationMinutes / 60 : 0}
              className={field}
            />
          </label>
          <label className={label}>
            Free cancellation (hours before)
            <input
              name="freeCancellationHours"
              type="number"
              min={0}
              step={1}
              defaultValue={product.freeCancellationHours}
              className={field}
            />
          </label>
          <label className={label}>
            Min participants
            <input
              name="minParticipants"
              type="number"
              min={1}
              defaultValue={product.minParticipants}
              className={field}
            />
          </label>
          <label className={label}>
            Max participants
            <input
              name="maxParticipants"
              type="number"
              min={1}
              defaultValue={product.maxParticipants}
              className={field}
            />
          </label>
          <label className={label}>
            Meeting point
            <input
              name="meetingPoint"
              defaultValue={product.meetingPoint ?? ''}
              placeholder="Hotel lobby, marina gate…"
              className={field}
            />
          </label>
          <label className="flex items-center gap-3 pt-6 text-sm font-semibold">
            <input
              type="checkbox"
              name="instantConfirmation"
              defaultChecked={product.instantConfirmation}
              className="h-4 w-4 accent-[var(--deep)]"
            />
            Instant confirmation
          </label>
        </div>

        <div className="grid gap-5 rounded-2xl border border-[var(--line)] bg-white p-6 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">
            Pricing
            <span className="ms-2 text-xs font-normal text-[var(--muted)]">
              {product.type === 'stay' ? 'per night' : 'per person'} · option “
              {option?.name ?? 'Standard'}”
            </span>
          </h2>
          <label className={label}>
            Adult price
            <input
              name="adultPrice"
              type="number"
              min={0.01}
              step="0.01"
              required
              defaultValue={adult ? (adult.amountMinor / 100).toFixed(2) : ''}
              className={field}
            />
          </label>
          <label className={label}>
            Child price (optional)
            <input
              name="childPrice"
              type="number"
              min={0}
              step="0.01"
              defaultValue={child ? (child.amountMinor / 100).toFixed(2) : '0'}
              className={field}
            />
          </label>
          <label className={label}>
            Currency
            <select name="currency" defaultValue={currency} className={field}>
              <option value="EUR">EUR</option>
              <option value="USD">USD</option>
              <option value="EGP">EGP</option>
              <option value="TRY">TRY</option>
              <option value="GBP">GBP</option>
            </select>
          </label>
          <label className={label}>
            Cover image URL
            <input
              name="coverImage"
              type="url"
              dir="ltr"
              placeholder="https://…"
              defaultValue={product.media[0]?.url ?? ''}
              className={field}
            />
          </label>
        </div>

        <Alert state={state} />

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-[var(--coral)] px-6 py-3.5 font-bold text-white disabled:opacity-60"
          >
            {pending ? 'Saving…' : 'Save changes'}
          </button>
          <p className="text-xs text-[var(--muted)]">
            Saving updates the English source. Existing translations keep their state until re-run.
          </p>
        </div>
      </form>
    </div>
  );
}
