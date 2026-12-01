"use client";

import { useEffect, useState } from "react";
import { api, Profile, Summary } from "@/lib/api";
import { prettyDate, todayStr } from "@/lib/date";
import { strideM } from "@/lib/exercises";
import { Btn, Card, Field, inputCls, Ring, Stat, useApp } from "./ui";

export default function Dashboard() {
  const { profile, setProfile, refreshKey, go } = useApp();
  const [sum, setSum] = useState<Summary | null>(null);
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState<Profile>(profile);
  const [saving, setSaving] = useState(false);
  const today = todayStr();

  useEffect(() => {
    api<Summary>(`/api/summary?date=${today}`).then(setSum).catch(() => {});
  }, [today, refreshKey]);

  const goal = profile.dailyCalorieGoal;
  const eaten = sum?.eaten ?? 0;
  const burned = sum?.burned ?? 0;
  const net = eaten - burned;
  const remaining = goal - net;
  const steps = sum?.steps ?? 0;
  const kcalPerStep = (profile.weightKg * 0.57 * strideM(profile.heightCm)) / 1000;
  const stepsToBurn = remaining < 0 ? Math.ceil(-remaining / Math.max(kcalPerStep, 0.01)) : 0;

  const bmr =
    10 * form.weightKg + 6.25 * form.heightCm - 5 * form.age + (form.sex === "female" ? -161 : 5);
  const maintenance = Math.round(bmr * 1.4);

  async function save() {
    setSaving(true);
    try {
      const p = await api<Profile>("/api/profile", { method: "PUT", body: JSON.stringify(form) });
      setProfile(p);
      setEdit(false);
    } finally {
      setSaving(false);
    }
  }

  const weekMax = Math.max(goal, ...(sum?.week.map((d) => Math.max(d.eaten, d.burned)) ?? [0]));

  return (
    <>
      <Card className="bg-gradient-to-br from-orange-500 via-rose-500 to-fuchsia-600 !text-white !ring-0">
        <div className="flex items-center gap-4">
          <Ring value={Math.min(net, goal)} max={goal} size={112} stroke={12} color="#fff">
            <div>
              <div className="text-2xl font-extrabold leading-none text-white">{Math.max(remaining, 0)}</div>
              <div className="text-[10px] uppercase tracking-wide text-white/80">kcal left</div>
            </div>
          </Ring>
          <div className="flex-1 text-white">
            <p className="text-xs text-white/80">{prettyDate(today)}</p>
            <h2 className="text-xl font-bold">Today&apos;s energy</h2>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-white/20 p-2">
                <div className="text-lg font-bold">{eaten}</div>eaten
              </div>
              <div className="rounded-xl bg-white/20 p-2">
                <div className="text-lg font-bold">{burned}</div>burned
              </div>
              <div className="rounded-xl bg-white/20 p-2">
                <div className="text-lg font-bold">{goal}</div>goal
              </div>
            </div>
          </div>
        </div>
        {remaining < 0 && (
          <p className="mt-3 rounded-xl bg-white/20 p-3 text-sm">
            You&apos;re <b>{-remaining} kcal</b> over today&apos;s goal. A walk of about{" "}
            <b>{stepsToBurn.toLocaleString()} steps</b> (~{((stepsToBurn * strideM(profile.heightCm)) / 1000).toFixed(1)} km)
            balances it.
          </p>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card>
          <div className="flex items-center gap-3">
            <Ring value={steps} max={profile.stepGoal} size={70} stroke={8} color="#10b981">
              <span className="text-lg">👟</span>
            </Ring>
            <div>
              <div className="text-xl font-bold">{steps.toLocaleString()}</div>
              <div className="text-xs text-slate-500">of {profile.stepGoal.toLocaleString()} steps</div>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <Ring value={Math.round((sum?.meditationSec ?? 0) / 60)} max={10} size={70} stroke={8} color="#8b5cf6">
              <span className="text-lg">🧘</span>
            </Ring>
            <div>
              <div className="text-xl font-bold">{Math.round((sum?.meditationSec ?? 0) / 60)} min</div>
              <div className="text-xs text-slate-500">of 10 min calm</div>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Daily checklist">
        <div className="space-y-2">
          <button
            onClick={() => go("body")}
            className="flex w-full items-center justify-between rounded-2xl bg-slate-50 p-3 text-left hover:bg-orange-50"
          >
            <span className="flex items-center gap-3">
              <span className="text-2xl">📸</span>
              <span>
                <b className="block text-sm">Body photo</b>
                <span className="text-xs text-slate-500">
                  {sum?.photoDone ? "Done — view today's report" : "Take today's photo for your report"}
                </span>
              </span>
            </span>
            <span className={sum?.photoDone ? "text-emerald-600" : "text-orange-600"}>
              {sum?.photoDone ? "✓" : "→"}
            </span>
          </button>
          <button
            onClick={() => go("food")}
            className="flex w-full items-center justify-between rounded-2xl bg-slate-50 p-3 text-left hover:bg-orange-50"
          >
            <span className="flex items-center gap-3">
              <span className="text-2xl">🍽️</span>
              <span>
                <b className="block text-sm">Scan your meals</b>
                <span className="text-xs text-slate-500">{eaten > 0 ? `${eaten} kcal logged` : "Nothing logged yet"}</span>
              </span>
            </span>
            <span className={eaten > 0 ? "text-emerald-600" : "text-orange-600"}>{eaten > 0 ? "✓" : "→"}</span>
          </button>
          <button
            onClick={() => go("move")}
            className="flex w-full items-center justify-between rounded-2xl bg-slate-50 p-3 text-left hover:bg-orange-50"
          >
            <span className="flex items-center gap-3">
              <span className="text-2xl">🏃</span>
              <span>
                <b className="block text-sm">Move</b>
                <span className="text-xs text-slate-500">
                  {burned > 0 ? `${burned} kcal burned · ${sum?.activeMin} min active` : "Walk, cardio or lift"}
                </span>
              </span>
            </span>
            <span className={burned > 0 ? "text-emerald-600" : "text-orange-600"}>{burned > 0 ? "✓" : "→"}</span>
          </button>
          <button
            onClick={() => go("zen")}
            className="flex w-full items-center justify-between rounded-2xl bg-slate-50 p-3 text-left hover:bg-orange-50"
          >
            <span className="flex items-center gap-3">
              <span className="text-2xl">🛕</span>
              <span>
                <b className="block text-sm">Meditate with us</b>
                <span className="text-xs text-slate-500">3D temple yoga with calm music</span>
              </span>
            </span>
            <span className={(sum?.meditationSec ?? 0) > 0 ? "text-emerald-600" : "text-orange-600"}>
              {(sum?.meditationSec ?? 0) > 0 ? "✓" : "→"}
            </span>
          </button>
        </div>
        {sum && sum.photoStreak > 0 && (
          <p className="mt-3 text-center text-sm text-slate-600">
            🔥 <b>{sum.photoStreak}-day</b> photo streak — keep it going for a great timelapse!
          </p>
        )}
      </Card>

      <Card title="This week (kcal)">
        <div className="flex h-32 items-end gap-2">
          {sum?.week.map((d) => (
            <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex h-24 w-full items-end justify-center gap-0.5">
                <div
                  className="w-1/2 rounded-t bg-orange-400"
                  style={{ height: `${weekMax ? (d.eaten / weekMax) * 100 : 0}%` }}
                  title={`Eaten ${d.eaten}`}
                />
                <div
                  className="w-1/2 rounded-t bg-emerald-400"
                  style={{ height: `${weekMax ? (d.burned / weekMax) * 100 : 0}%` }}
                  title={`Burned ${d.burned}`}
                />
              </div>
              <span className="text-[10px] text-slate-500">
                {new Date(d.date + "T00:00").toLocaleDateString(undefined, { weekday: "narrow" })}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <i className="h-2 w-2 rounded-full bg-orange-400" /> Eaten
          </span>
          <span className="flex items-center gap-1">
            <i className="h-2 w-2 rounded-full bg-emerald-400" /> Burned
          </span>
        </div>
      </Card>

      <div className="grid grid-cols-3 gap-2">
        <Stat label="Protein" value={sum?.protein ?? 0} unit="g" tone="rose" />
        <Stat label="Carbs" value={sum?.carbs ?? 0} unit="g" tone="sky" />
        <Stat label="Fat" value={sum?.fat ?? 0} unit="g" tone="violet" />
      </div>

      <Card
        title="Your profile & goals"
        action={
          <Btn variant="ghost" onClick={() => { setForm(profile); setEdit(!edit); }} className="!py-1.5 !text-xs">
            {edit ? "Close" : "Edit"}
          </Btn>
        }
      >
        {!edit ? (
          <p className="text-sm text-slate-600">
            {profile.weightKg} kg · {profile.heightCm} cm · {profile.age} y · goal {profile.dailyCalorieGoal} kcal ·{" "}
            {profile.stepGoal.toLocaleString()} steps
          </p>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Name">
                <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="Sex">
                <select className={inputCls} value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </Field>
              <Field label="Weight (kg)">
                <input type="number" className={inputCls} value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })} />
              </Field>
              <Field label="Height (cm)">
                <input type="number" className={inputCls} value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })} />
              </Field>
              <Field label="Age">
                <input type="number" className={inputCls} value={form.age} onChange={(e) => setForm({ ...form, age: Number(e.target.value) })} />
              </Field>
              <Field label="Daily step goal">
                <input type="number" className={inputCls} value={form.stepGoal} onChange={(e) => setForm({ ...form, stepGoal: Number(e.target.value) })} />
              </Field>
            </div>
            <Field label="Daily calorie goal (kcal)">
              <input type="number" className={inputCls} value={form.dailyCalorieGoal} onChange={(e) => setForm({ ...form, dailyCalorieGoal: Number(e.target.value) })} />
            </Field>
            <div className="flex flex-wrap gap-2 text-xs">
              <Btn variant="soft" className="!py-1.5 !text-xs" onClick={() => setForm({ ...form, dailyCalorieGoal: maintenance - 500 })}>
                Lose · {maintenance - 500}
              </Btn>
              <Btn variant="soft" className="!py-1.5 !text-xs" onClick={() => setForm({ ...form, dailyCalorieGoal: maintenance })}>
                Maintain · {maintenance}
              </Btn>
              <Btn variant="soft" className="!py-1.5 !text-xs" onClick={() => setForm({ ...form, dailyCalorieGoal: maintenance + 300 })}>
                Gain · {maintenance + 300}
              </Btn>
            </div>
            <Btn onClick={save} disabled={saving} className="w-full">
              {saving ? "Saving…" : "Save profile"}
            </Btn>
          </div>
        )}
      </Card>
    </>
  );
}
