import { connection, NextResponse } from "next/server";
import { getDb } from "@/server/db/mongodb";

export async function GET() {
  // Run at request time, not during the build. Keep this outside try/catch.
  await connection();

  try {
    await getDb().command({ ping: 1 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[health/db] MongoDB ping failed:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}