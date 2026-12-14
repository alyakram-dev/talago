import { sql } from 'drizzle-orm';
import { getDb } from '@talago/db';

export const dynamic = 'force-dynamic';

/** فحص صحة الخدمة — يستخدمه Render health checks وVercel. */
export async function GET() {
  try {
    const db = getDb();
    await db.execute(sql`select 1`);
    return Response.json({
      ok: true,
      database: 'up',
      time: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        database: 'down',
        error: error instanceof Error ? error.message.slice(0, 200) : 'unknown',
      },
      { status: 503 },
    );
  }
}