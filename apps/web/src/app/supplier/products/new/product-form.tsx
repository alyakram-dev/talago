'use client';

import { useActionState } from 'react';
import { createSupplierProductAction, type ProductFormState } from '../actions';

const field =
  'mt-2 w-full rounded-xl border border-[var(--line)] px-4 py-3 font-normal outline-none focus:border-[var(--deep)]';
const label = 'grid text-sm font-semibold';

export function ProductForm({
  destinations,
}: {
  destinations: Array<{ id: string; name: string }>;
}) {
  const [state, action, pending] = useActionState<ProductFormState, FormData>(
    createSupplierProductAction,
    {},
  );

  return (
    <form action={action} className="grid gap-6">
      <div className="grid gap-5 rounded-2xl border border-[var(--line)] bg-white p-6">
        <h2 className="font-bold">The experience</h2>
        <label className={label}>
          Title
          <input name="title" required minLength={10} maxLength={160} className={field} />
        </label>
        <label className={label}>
          Short summary
          <input name="summary" required minLength={20} maxLength={300} className={field} />
        </label>
        <label className={label}>
          Full description
          <textarea name="description" required minLength={80} rows={6} className={field} />
        </label>
        <label className={label}>
          Cover image URL
          <input name="imageUrl" type="url" placeholder="https://…" dir="ltr" className={field} />
        </label>
      </div>

      <div className="grid gap-5 rounded-2xl border border-[var(--line)] bg-white p-6 sm:grid-cols-2">
        <h2 className="font-bold sm:col-span-2">Logistics</h2>
        <label className={label}>
          Destination
          <select name="destinationId" required className={field}>
            <option value="">Choose…</option>
            {destinations.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          Type
          <select name="type" className={field}>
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
            min={0.5}
            step={0.5}
            defaultValue={2}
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
            defaultValue={24}
            className={field}
          />
        </label>
        <label className={label}>
          Min participants
          <input name="minParticipants" type="number" min={1} defaultValue={1} className={field} />
        </label>
        <label className={label}>
          Max participants
          <input name="maxParticipants" type="number" min={1} defaultValue={20} className={field} />
        </label>
      </div>

      <div className="grid gap-5 rounded-2xl border border-[var(--line)] bg-white p-6 sm:grid-cols-2">
        <h2 className="font-bold sm:col-span-2">Price per person</h2>
        <label className={label}>
          Adult price
          <input name="adultPrice" type="number" min={1} step="0.01" required className={field} />
        </label>
        <label className={label}>
          Child price (optional)
          <input
            name="childPrice"
            type="number"
            min={0}
            step="0.01"
            defaultValue={0}
            className={field}
          />
        </label>
        <label className={label}>
          Currency
          <select name="currency" className={field} defaultValue="EUR">
            <option value="EUR">EUR</option>
            <option value="USD">USD</option>
            <option value="EGP">EGP</option>
            <option value="TRY">TRY</option>
            <option value="GBP">GBP</option>
          </select>
        </label>
      </div>

      {state.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-[var(--coral)] px-6 py-3.5 font-bold text-white disabled:opacity-60"
        >
          {pending ? 'Submitting…' : 'Submit for review'}
        </button>
        <p className="text-xs text-[var(--muted)]">
          Our team reviews new products within one business day before they go live.
        </p>
      </div>
    </form>
  );
}
