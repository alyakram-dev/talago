import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { drizzle as drizzleNode } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema/index.js';

export type NodeDb = ReturnType<typeof drizzleNode<typeof schema>>;
export type PgliteDb = ReturnType<typeof drizzlePglite<typeof schema>>;
export type Database = NodeDb | PgliteDb;

/** صندوق عالمي — يمنع فتح أكتر من اتصال PGlite لنفس الملف في وضع التطوير */
const globalForDb = globalThis as unknown as { __talagoDb?: Database };

/** يبحث عن جذر الـ monorepo (الملف اللي فيه pnpm-workspace.yaml) */
function findWorkspaceRoot(start: string): string {
  let dir = resolve(start);
  for (let i = 0; i < 6; i++) {
    if (existsSync(join(dir, 'pnpm-workspace.yaml'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return resolve(start);
}

export function pgliteDir(): string {
  return process.env.PGLITE_DIR ?? join(findWorkspaceRoot(process.cwd()), '.pglite', 'talago');
}

/**
 * وضعان:
 * - DATABASE_URL معطى  → Postgres حقيقي (Supabase)
 * - غير معطى           → PGlite محلي على القرص (تطوير بدون أي خدمة خارجية)
 */
export function getDb(): Database {
  if (globalForDb.__talagoDb) return globalForDb.__talagoDb;
  const url = process.env.DATABASE_URL;
  if (url) {
    globalForDb.__talagoDb = drizzleNode(postgres(url, { max: 10, prepare: false }), {
      schema,
      casing: 'snake_case',
    });
  } else {
    const dir = pgliteDir();
    mkdirSync(dir, { recursive: true });
    globalForDb.__talagoDb = drizzlePglite(new PGlite(dir), {
      schema,
      casing: 'snake_case',
    }) as unknown as Database;
  }
  return globalForDb.__talagoDb;
}

export function isLocalDatabase(): boolean {
  return !process.env.DATABASE_URL;
}

export { schema };
