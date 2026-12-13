import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * حذف قاعدة البيانات المحلية (PGlite) — للتطوير فقط.
 * لا تعمل أبدًا على Postgres حقيقي: اكتب SQL بنفسك.
 */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = process.env.PGLITE_DIR ?? path.join(root, '.pglite', 'talago');

if (process.env.DATABASE_URL) {
  console.error('✖ DATABASE_URL مضبوط — الـ reset المحلي متوقف لحماية بياناتك.');
  process.exit(1);
}

await rm(dir, { recursive: true, force: true });
await mkdir(dir, { recursive: true });
console.log(`✔ deleted local database at ${dir}`);
