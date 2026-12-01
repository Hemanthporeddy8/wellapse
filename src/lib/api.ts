export type Profile = {
  id: number;
  name: string;
  weightKg: number;
  heightCm: number;
  age: number;
  sex: string;
  dailyCalorieGoal: number;
  stepGoal: number;
};

export type BodyReport = {
  prevDate: string | null;
  headline: string;
  bullets: string[];
  weightDelta: number | null;
  changeScore: number | null;
  brightnessDelta: number | null;
  caloriesIn: number;
  caloriesOut: number;
  steps: number;
  heatmap?: string | null;
};

export type BodyPhoto = {
  id: number;
  date: string;
  image?: string;
  weightKg: number | null;
  note: string | null;
  report: BodyReport | null;
};

export type FoodLog = {
  id: number;
  date: string;
  meal: string;
  name: string;
  emoji: string | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  image: string | null;
};

export type Activity = {
  id: number;
  date: string;
  type: "walk" | "cardio" | "strength";
  name: string;
  durationSec: number;
  steps: number;
  distanceM: number;
  calories: number;
  details: unknown;
};

export type Summary = {
  date: string;
  eaten: number;
  burned: number;
  steps: number;
  distanceM: number;
  activeMin: number;
  protein: number;
  carbs: number;
  fat: number;
  meditationSec: number;
  photoDone: boolean;
  photoStreak: number;
  week: { date: string; eaten: number; burned: number }[];
};

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const j = await res.json();
      if (j?.error) msg = j.error;
    } catch {}
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const post = <T,>(url: string, body: unknown) =>
  api<T>(url, { method: "POST", body: JSON.stringify(body) });
