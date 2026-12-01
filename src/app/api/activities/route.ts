import { db } from "@/db";
import { activities } from "@/db/schema";
import { desc, eq, gte } from "drizzle-orm";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date");
  const from = req.nextUrl.searchParams.get("from");
  const q = db.select().from(activities);
  const rows = date
    ? await q.where(eq(activities.date, date)).orderBy(desc(activities.createdAt))
    : from
      ? await q.where(gte(activities.date, from)).orderBy(desc(activities.createdAt))
      : await q.orderBy(desc(activities.createdAt)).limit(50);
  return Response.json(rows);
}

export async function POST(req: Request) {
  const b = await req.json();
  if (!b.date || !["walk", "cardio", "strength"].includes(b.type) || !b.name) {
    return Response.json({ error: "Invalid activity" }, { status: 400 });
  }
  const n = (v: unknown) => {
    const x = Math.round(Number(v));
    return Number.isFinite(x) && x > 0 ? x : 0;
  };
  const [row] = await db
    .insert(activities)
    .values({
      date: String(b.date),
      type: b.type,
      name: String(b.name).slice(0, 120),
      durationSec: n(b.durationSec),
      steps: n(b.steps),
      distanceM: Math.max(0, Number(b.distanceM) || 0),
      calories: n(b.calories),
      details: b.details ?? null,
    })
    .returning();
  return Response.json(row);
}

export async function DELETE(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isFinite(id)) return Response.json({ error: "Bad id" }, { status: 400 });
  await db.delete(activities).where(eq(activities.id, id));
  return Response.json({ ok: true });
}
