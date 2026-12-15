import { existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { drizzle as drizzleNode } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema/index.js';

export type NodeDb = ReturnType<typeof drizzleNode<typeof schema>>;
export type Database = NodeDb;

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
 * - DATABASE_URL معطى  → Postgres حقيقي (Supabase / Cloudflare Workers)
 * - غير معطى           → PGlite محلي على القرص (تطوير بدون أي خدمة خارجية)
 *
 * ملاحظة: PGlite يُحمَّل ديناميكيًا فقط عند عدم وجود DATABASE_URL حتى لا يُحمَّل في Cloudflare.
 */
export function getDb(): Database {
  if (globalForDb.__talagoDb) return globalForDb.__talagoDb;
  const url = process.env.DATABASE_URL;
  if (url) {
    const client = postgres(url, {
      max: 1,
      prepare: false,
      idle_timeout: 20,
      connect_timeout: 10,
    });
    globalForDb.__talagoDb = drizzleNode(client, {
      schema,
      casing: 'snake_case',
    });
  } else {
    const dir = pgliteDir();
    mkdirSync(dir, { recursive: true });
    // Dynamic require keeps PGlite out of Cloudflare/edge bundles.
    const require = createRequire(import.meta.url);
    const { PGlite } = require('@electric-sql/pglite') as typeof import('@electric-sql/pglite');
    const { drizzle } = require('drizzle-orm/pglite') as typeof import('drizzle-orm/pglite');
    globalForDb.__talagoDb = drizzle(new PGlite(dir), {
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
