import Link from 'next/link';
import { SimpleHeader } from '@/components/site-header';

export default function PartnerPendingPage() {
  return (
    <main>
      <SimpleHeader />
      <div className="container flex min-h-[60vh] items-center justify-center py-16">
        <div className="max-w-lg rounded-2xl border border-[var(--line)] bg-white p-8 text-center shadow-soft">
          <h1 className="display text-3xl font-bold">Your partner account is being set up</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
            We received your supplier account but it is not linked to a company yet. Our team will
            connect it within one business day. Need it sooner? Reply to your onboarding email.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex rounded-full bg-[var(--deep)] px-6 py-3 text-sm font-semibold text-white"
          >
            Back to TALAGO
          </Link>
        </div>
      </div>
    </main>
  );
}
