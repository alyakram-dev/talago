import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate as migrateNode } from 'drizzle-orm/postgres-js/migrator';
import { getDb, isLocalDatabase, type NodeDb } from './client.js';

const migrationsFolder = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'drizzle');

export async function runMigrations(): Promise<void> {
  const db = getDb();
  if (isLocalDatabase()) {
    const { migrate } = await import('drizzle-orm/pglite/migrator');
    await migrate(db as unknown as Parameters<typeof migrate>[0], { migrationsFolder });
  } else {
    await migrateNode(db as NodeDb, { migrationsFolder });
  }
}

const isMain = process.argv[1]?.endsWith('migrate.ts') || process.argv[1]?.endsWith('migrate.js');
if (isMain) {
  runMigrations()
    .then(() => {
      console.log(`✔ migrations applied (${isLocalDatabase() ? 'PGlite local' : 'Postgres'})`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('✖ migration failed', err);
      process.exit(1);
    });
}
