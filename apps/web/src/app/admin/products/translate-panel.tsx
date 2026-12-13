'use client';

import { Sparkles } from 'lucide-react';
import { useActionState } from 'react';
import { type TranslateState, translateProductAction } from './actions';

export function TranslatePanel({
  products,
  locales,
}: {
  products: Array<{ id: string; title: string }>;
  locales: Array<{ code: string; englishName: string }>;
}) {
  const [state, action, pending] = useActionState<TranslateState, FormData>(
    translateProductAction,
    {},
  );

  return (
    <form action={action} className="mb-6 rounded-2xl border border-[var(--line)] bg-white p-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 font-bold">
          <Sparkles size={17} className="text-[var(--coral)]" /> AI translation
        </div>
        <p className="text-xs text-[var(--muted)]">
          Generates machine translation with your connected provider. Review before publishing.
        </p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-[2fr_1fr_auto]">
        <select
          name="productId"
          required
          className="rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--deep)]"
        >
          <option value="">Choose a product…</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.title}
            </option>
          ))}
        </select>
        <select
          name="locale"
          required
          className="rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--deep)]"
        >
          <option value="">Language…</option>
          {locales.map((locale) => (
            <option key={locale.code} value={locale.code}>
              {locale.englishName} ({locale.code})
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-[var(--deep)] px-5 py-3 text-sm font-bold text-white disabled:opacity-60"
        >
          {pending ? 'Translating…' : 'Translate'}
        </button>
      </div>
      {state.error ? (
        <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>
      ) : null}
      {state.ok ? (
        <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {state.ok}
        </p>
      ) : null}
    </form>
  );
}
