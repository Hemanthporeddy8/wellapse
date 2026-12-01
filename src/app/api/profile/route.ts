import { db } from "@/db";
import { profile } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

async function getProfile() {
  await db.insert(profile).values({ id: 1 }).onConflictDoNothing();
  const [row] = await db.select().from(profile).where(eq(profile.id, 1));
  return row;
}

export async function GET() {
  return Response.json(await getProfile());
}

export async function PUT(req: Request) {
  const b = await req.json();
  await getProfile();
  const num = (v: unknown, min: number, max: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : undefined;
  };
  const patch = {
    name: typeof b.name === "string" && b.name.trim() ? b.name.trim().slice(0, 40) : undefined,
    weightKg: num(b.weightKg, 20, 400),
    heightCm: num(b.heightCm, 80, 250),
    age: num(b.age, 5, 110),
    sex: b.sex === "female" ? "female" : b.sex === "male" ? "male" : undefined,
    dailyCalorieGoal: num(b.dailyCalorieGoal, 800, 8000),
    stepGoal: num(b.stepGoal, 500, 100000),
  };
  const clean = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
  if (Object.keys(clean).length) {
    await db.update(profile).set(clean).where(eq(profile.id, 1));
  }
  return Response.json(await getProfile());
}
