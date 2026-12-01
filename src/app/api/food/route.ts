import { db } from "@/db";
import { foodLogs } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date");
  if (!date) return Response.json({ error: "date required" }, { status: 400 });
  const rows = await db
    .select()
    .from(foodLogs)
    .where(eq(foodLogs.date, date))
    .orderBy(desc(foodLogs.createdAt));
  return Response.json(rows);
}

export async function POST(req: Request) {
  const b = await req.json();
  const cal = Math.round(Number(b.calories));
  if (!b.date || !b.name || !Number.isFinite(cal) || cal < 0) {
    return Response.json({ error: "Invalid food entry" }, { status: 400 });
  }
  const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const image =
    typeof b.image === "string" && b.image.startsWith("data:image/") && b.image.length < 1_500_000
      ? b.image
      : null;
  const [row] = await db
    .insert(foodLogs)
    .values({
      date: String(b.date),
      meal: ["breakfast", "lunch", "dinner", "snack"].includes(b.meal) ? b.meal : "snack",
      name: String(b.name).slice(0, 120),
      emoji: b.emoji ? String(b.emoji).slice(0, 8) : null,
      calories: cal,
      protein: n(b.protein),
      carbs: n(b.carbs),
      fat: n(b.fat),
      image,
    })
    .returning();
  return Response.json(row);
}

export async function DELETE(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isFinite(id)) return Response.json({ error: "Bad id" }, { status: 400 });
  await db.delete(foodLogs).where(eq(foodLogs.id, id));
  return Response.json({ ok: true });
}
