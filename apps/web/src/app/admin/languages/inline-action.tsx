'use client';

import { useActionState } from 'react';
import type { ActionState } from '@/app/admin/languages/actions';

export function InlineAction({
  action,
  fields,
  label,
  confirmLabel,
  tone = 'neutral',
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  fields: Record<string, string>;
  label: string;
  confirmLabel?: string;
  tone?: 'neutral' | 'danger' | 'primary';
}) {
  const [state, formAction, pending] = useActionState(action, {} as ActionState);

  const toneClass =
    tone === 'danger'
      ? 'border-red-200 text-red-700 hover:bg-red-50'
      : tone === 'primary'
        ? 'border-transparent bg-[var(--deep)] text-white hover:bg-[#0a4767]'
        : 'border-[var(--line)] text-[var(--ink)] hover:bg-[#f7f8f8]';

  return (
    <form action={formAction} className="inline-block">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button
        type="submit"
        disabled={pending}
        title={confirmLabel}
        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${toneClass}`}
      >
        {pending ? '…' : label}
      </button>
      {state.error ? <p className="mt-1 max-w-56 text-xs text-red-600">{state.error}</p> : null}
      {state.ok ? <p className="mt-1 max-w-56 text-xs text-emerald-600">{state.ok}</p> : null}
    </form>
  );
}
