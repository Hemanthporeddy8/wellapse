import { db } from "@/db";
import { bodyPhotos, profile } from "@/db/schema";
import { and, asc, desc, eq, like, lt, sql } from "drizzle-orm";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const month = sp.get("month");
  const before = sp.get("before");

  if (before) {
    const [row] = await db
      .select()
      .from(bodyPhotos)
      .where(lt(bodyPhotos.date, before))
      .orderBy(desc(bodyPhotos.date))
      .limit(1);
    return Response.json(row ?? null);
  }

  if (month) {
    const rows = await db
      .select()
      .from(bodyPhotos)
      .where(like(bodyPhotos.date, `${month}-%`))
      .orderBy(asc(bodyPhotos.date));
    return Response.json(rows);
  }

  const rows = await db
    .select({
      id: bodyPhotos.id,
      date: bodyPhotos.date,
      weightKg: bodyPhotos.weightKg,
      note: bodyPhotos.note,
      report: sql`${bodyPhotos.report} - 'heatmap'`.as("report"),
    })
    .from(bodyPhotos)
    .orderBy(desc(bodyPhotos.date));
  return Response.json(rows);
}

export async function POST(req: Request) {
  const b = await req.json();
  if (typeof b.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(b.date)) {
    return Response.json({ error: "Invalid date" }, { status: 400 });
  }
  if (typeof b.image !== "string" || !b.image.startsWith("data:image/")) {
    return Response.json({ error: "Image required" }, { status: 400 });
  }
  if (b.image.length > 4_000_000) {
    return Response.json({ error: "Image too large" }, { status: 413 });
  }
  const weight = Number(b.weightKg);
  const weightKg = Number.isFinite(weight) && weight > 0 ? weight : null;
  const values = {
    date: b.date,
    image: b.image,
    weightKg,
    note: typeof b.note === "string" ? b.note.slice(0, 500) : null,
    report: b.report ?? null,
  };
  const [row] = await db
    .insert(bodyPhotos)
    .values(values)
    .onConflictDoUpdate({ target: bodyPhotos.date, set: values })
    .returning({ id: bodyPhotos.id });
  if (weightKg) {
    await db.insert(profile).values({ id: 1 }).onConflictDoNothing();
    await db.update(profile).set({ weightKg }).where(eq(profile.id, 1));
  }
  return Response.json({ id: row.id });
}

export async function DELETE(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isFinite(id)) return Response.json({ error: "Bad id" }, { status: 400 });
  await db.delete(bodyPhotos).where(and(eq(bodyPhotos.id, id)));
  return Response.json({ ok: true });
}
