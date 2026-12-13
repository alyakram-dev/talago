'use client';

import { useActionState } from 'react';
import { type BookingActionState, cancelBookingAction } from '../actions';

export function CancelBookingForm({ reference }: { reference: string }) {
  const [state, action, pending] = useActionState<BookingActionState, FormData>(
    cancelBookingAction,
    {},
  );

  return (
    <form action={action} className="rounded-2xl border border-red-200 bg-red-50/50 p-5">
      <input type="hidden" name="reference" value={reference} />
      <h2 className="font-bold text-red-800">Cancel this booking</h2>
      <p className="mt-1 text-xs leading-5 text-red-700/80">
        The traveller is notified, the slot is released and the refund is flagged to finance.
      </p>
      <label className="mt-4 grid text-sm font-semibold text-red-900">
        Reason
        <input
          name="reason"
          required
          minLength={3}
          placeholder="e.g. Supplier unavailable"
          className="mt-2 w-full rounded-xl border border-red-200 bg-white px-4 py-3 font-normal outline-none focus:border-red-400"
        />
      </label>
      {state.error ? <p className="mt-3 text-sm text-red-700">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
      >
        {pending ? 'Cancelling…' : 'Cancel booking'}
      </button>
    </form>
  );
}
