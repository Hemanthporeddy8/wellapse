import { db } from "@/db";
import { activities, bodyPhotos, foodLogs, meditationSessions } from "@/db/schema";
import { desc, eq, gte } from "drizzle-orm";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

function addDays(dateStr: string, n: number) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return Response.json({ error: "date required" }, { status: 400 });
  }
  const weekStart = addDays(date, -6);

  const [foods, acts, med, photoDates] = await Promise.all([
    db.select().from(foodLogs).where(gte(foodLogs.date, weekStart)),
    db.select().from(activities).where(gte(activities.date, weekStart)),
    db.select().from(meditationSessions).where(eq(meditationSessions.date, date)),
    db.select({ date: bodyPhotos.date }).from(bodyPhotos).orderBy(desc(bodyPhotos.date)).limit(400),
  ]);

  const today = {
    eaten: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    burned: 0,
    steps: 0,
    distanceM: 0,
    activeSec: 0,
  };
  for (const f of foods) {
    if (f.date !== date) continue;
    today.eaten += f.calories;
    today.protein += f.protein;
    today.carbs += f.carbs;
    today.fat += f.fat;
  }
  for (const a of acts) {
    if (a.date !== date) continue;
    today.burned += a.calories;
    today.steps += a.steps;
    today.distanceM += a.distanceM;
    today.activeSec += a.durationSec;
  }

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStart, i);
    return {
      date: d,
      eaten: foods.filter((f) => f.date === d).reduce((s, f) => s + f.calories, 0),
      burned: acts.filter((a) => a.date === d).reduce((s, a) => s + a.calories, 0),
    };
  });

  const set = new Set(photoDates.map((p) => p.date));
  let cursor = set.has(date) ? date : addDays(date, -1);
  let streak = 0;
  while (set.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  return Response.json({
    date,
    eaten: Math.round(today.eaten),
    burned: Math.round(today.burned),
    steps: today.steps,
    distanceM: today.distanceM,
    activeMin: Math.round(today.activeSec / 60),
    protein: Math.round(today.protein),
    carbs: Math.round(today.carbs),
    fat: Math.round(today.fat),
    meditationSec: med.reduce((s, m) => s + m.durationSec, 0),
    photoDone: set.has(date),
    photoStreak: streak,
    week,
  });
}
