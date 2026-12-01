import { db } from "@/db";
import { meditationSessions } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date");
  const q = db.select().from(meditationSessions);
  const rows = date
    ? await q.where(eq(meditationSessions.date, date)).orderBy(desc(meditationSessions.createdAt))
    : await q.orderBy(desc(meditationSessions.createdAt)).limit(30);
  return Response.json(rows);
}

export async function POST(req: Request) {
  const b = await req.json();
  const dur = Math.round(Number(b.durationSec));
  if (!b.date || !Number.isFinite(dur) || dur < 1) {
    return Response.json({ error: "Invalid session" }, { status: 400 });
  }
  const [row] = await db
    .insert(meditationSessions)
    .values({ date: String(b.date), durationSec: dur, poses: Math.max(0, Math.round(Number(b.poses) || 0)) })
    .returning();
  return Response.json(row);
}
