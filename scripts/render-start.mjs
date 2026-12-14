import { spawnSync } from 'node:child_process';

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit', env: process.env });
  if (result.error) {
    console.error(`[render-start] ${command} failed:`, result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!process.env.DATABASE_URL) {
  console.error('[render-start] DATABASE_URL is required. Attach a Postgres database in Render.');
  process.exit(1);
}

console.log('[render-start] applying database migrations…');
run('node', ['packages/db/dist/migrate.js']);

if (process.env.SEED_ON_START === 'true') {
  console.log('[render-start] seeding demo catalogue (idempotent)…');
  run('node', ['packages/db/dist/seed.js']);
}

console.log('[render-start] starting Next.js…');
run('pnpm', ['--filter', '@talago/web', 'start']);
