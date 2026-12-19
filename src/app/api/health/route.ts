import { sql } from "kysely";
import { db } from "@/core/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await sql`select 1`.execute(db());
    return Response.json({ ok: true, db: "terhubung" });
  } catch {
    return Response.json({ ok: false, db: "tidak terhubung" }, { status: 503 });
  }
}
