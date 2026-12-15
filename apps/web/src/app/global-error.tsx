'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#fcfbf8', color: '#0f2430' }}>
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
          <div style={{ maxWidth: 520, textAlign: 'center' }}>
            <p style={{ color: '#e2683f', fontWeight: 700, letterSpacing: '.12em', fontSize: 12, textTransform: 'uppercase' }}>TALAGO</p>
            <h1 style={{ fontSize: 36, lineHeight: 1.1, margin: '16px 0 12px' }}>Something went wrong</h1>
            <p style={{ color: '#6b7d88', lineHeight: 1.7, margin: '0 0 24px' }}>
              The page could not load right now. Please try again.
            </p>
            <button
              onClick={() => reset()}
              style={{ background: '#07344d', color: '#fff', border: 0, borderRadius: 999, padding: '14px 22px', fontWeight: 700, cursor: 'pointer' }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
