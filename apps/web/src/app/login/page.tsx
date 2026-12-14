import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { LoginForm } from './login-form';

export const metadata = { title: 'Sign in — TALAGO' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getSession();
  if (session) {
    redirect(
      session.role === 'admin' ? '/admin' : session.role === 'supplier' ? '/supplier' : '/en',
    );
  }
  const { next } = await searchParams;

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-[var(--deep)] p-14 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1600&q=80')",
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="relative">
          <div className="display text-4xl font-bold tracking-[-.08em]">
            TALAGO<span className="text-[var(--coral)]">.</span>
          </div>
          <p className="mt-2 text-xs uppercase tracking-[.25em] text-white/60">
            Tours &amp; Activities
          </p>
        </div>
        <div className="relative max-w-md">
          <h1 className="display text-4xl leading-tight font-bold">
            Every booking, supplier and translation — in one place.
          </h1>
          <p className="mt-5 text-sm leading-relaxed text-white/70">
            This is the TALAGO control centre. Sign in with your team account to manage the
            marketplace.
          </p>
        </div>
      </section>
      <section className="flex items-center justify-center px-5 py-10 sm:py-14">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <div className="display text-3xl font-bold tracking-[-.08em] text-[var(--deep)]">
              TALAGO<span className="text-[var(--coral)]">.</span>
            </div>
            <p className="mt-1 text-xs uppercase tracking-[.2em] text-[var(--muted)]">Tours &amp; Activities</p>
          </div>
          <h2 className="text-2xl font-bold text-[var(--deep)] sm:text-[1.7rem]">Welcome back</h2>
          <p className="mt-2 mb-8 text-sm leading-6 text-[var(--muted)]">
            Sign in to the admin &amp; supplier workspace.
          </p>
          <LoginForm next={next} />
          <a
            href="/en"
            className="mt-8 inline-flex min-h-[44px] w-full items-center justify-center text-center text-sm font-medium text-[var(--muted)] hover:text-[var(--deep)]"
          >
            ← Back to the storefront
          </a>
        </div>
      </section>
    </main>
  );
}
