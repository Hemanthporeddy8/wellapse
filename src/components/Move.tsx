"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Activity, api, post, Summary } from "@/lib/api";
import { fmtDuration, prettyDate, todayStr } from "@/lib/date";
import { CARDIO, Exercise, metCalories, STRENGTH, strideM, walkCalories } from "@/lib/exercises";
import ExerciseFigure from "./ExerciseFigure";
import { Btn, Card, Field, inputCls, Ring, Stat, Toast, useApp } from "./ui";

type Sub = "walk" | "cardio" | "strength" | "log";

function beep() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.6);
    setTimeout(() => ctx.close(), 900);
  } catch {}
}

function haversine(a: GeolocationCoordinates, b: GeolocationCoordinates) {
  const R = 6371000;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/* ------------------------------ Walking ------------------------------ */
function Walk({ onSaved, toast }: { onSaved: () => void; toast: (m: string) => void }) {
  const { profile, refreshKey } = useApp();
  const stride = strideM(profile.heightCm);
  const kcalPerStep = (profile.weightKg * 0.57 * stride) / 1000;
  const [status, setStatus] = useState<"idle" | "active" | "paused">("idle");
  const [sec, setSec] = useState(0);
  const [gpsDist, setGpsDist] = useState(0);
  const [motionSteps, setMotionSteps] = useState(0);
  const [gpsMsg, setGpsMsg] = useState<string | null>(null);
  const [target, setTarget] = useState(200);
  const [manual, setManual] = useState({ steps: "", minutes: "" });
  const watch = useRef<number | null>(null);
  const timer = useRef<number | null>(null);
  const last = useRef<GeolocationCoordinates | null>(null);
  const motionH = useRef<((e: DeviceMotionEvent) => void) | null>(null);
  const live = useRef({ sec: 0, gpsDist: 0, motionSteps: 0 });
  live.current = { sec, gpsDist, motionSteps };

  useEffect(() => {
    api<Summary>(`/api/summary?date=${todayStr()}`)
      .then((s) => {
        const surplus = s.eaten - s.burned - profile.dailyCalorieGoal;
        setTarget(surplus > 0 ? Math.ceil(surplus / 10) * 10 : 150);
      })
      .catch(() => {});
  }, [profile.dailyCalorieGoal, refreshKey]);

  const steps = motionSteps > 0 ? motionSteps : Math.round(gpsDist / stride);
  const dist = gpsDist > 0 ? gpsDist : motionSteps * stride;
  const kcal = Math.round(walkCalories(profile.weightKg, dist));

  const stopSensors = useCallback(() => {
    if (watch.current != null) navigator.geolocation?.clearWatch(watch.current);
    watch.current = null;
    if (timer.current != null) clearInterval(timer.current);
    timer.current = null;
    if (motionH.current) window.removeEventListener("devicemotion", motionH.current);
    motionH.current = null;
    last.current = null;
  }, []);
  useEffect(() => stopSensors, [stopSensors]);

  async function begin(resume = false) {
    if (!resume) {
      setSec(0);
      setGpsDist(0);
      setMotionSteps(0);
    }
    setGpsMsg(null);
    setStatus("active");
    timer.current = window.setInterval(() => setSec((s) => s + 1), 1000);

    if ("geolocation" in navigator) {
      watch.current = navigator.geolocation.watchPosition(
        (pos) => {
          const c = pos.coords;
          if (c.accuracy > 35) return;
          const l = last.current;
          if (l) {
            const d = haversine(l, c);
            if (d > 3 && d < 60) {
              setGpsDist((x) => x + d);
              last.current = c;
            }
          } else last.current = c;
        },
        (err) => setGpsMsg(err.code === 1 ? "Location blocked — using motion sensor / manual entry." : "GPS signal weak."),
        { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 },
      );
    } else setGpsMsg("GPS not available on this device.");

    // accelerometer step detector
    const DME = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
    try {
      if (typeof DME.requestPermission === "function") {
        const r = await DME.requestPermission();
        if (r !== "granted") return;
      }
    } catch {
      return;
    }
    let base = 1;
    let f = 0;
    let above = false;
    let lastStep = 0;
    const h = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null || a.z == null) return;
      const mag = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z) / 9.81;
      base = base * 0.98 + mag * 0.02;
      f = f * 0.6 + (mag - base) * 0.4;
      const now = performance.now();
      if (!above && f > 0.12 && now - lastStep > 300) {
        above = true;
        lastStep = now;
        setMotionSteps((s) => s + 1);
      } else if (above && f < 0.03) above = false;
    };
    motionH.current = h;
    window.addEventListener("devicemotion", h);
  }

  function pause() {
    stopSensors();
    setStatus("paused");
  }

  async function finish() {
    stopSensors();
    const { sec: s } = live.current;
    setStatus("idle");
    if (steps < 5 && s < 20) {
      toast("Walk too short to save");
      return;
    }
    await post("/api/activities", {
      date: todayStr(),
      type: "walk",
      name: "Walk",
      durationSec: s,
      steps,
      distanceM: dist,
      calories: kcal,
      details: { source: gpsDist > 0 ? "gps" : motionSteps > 0 ? "motion" : "manual" },
    });
    toast(`Walk saved · ${kcal} kcal`);
    setSec(0);
    setGpsDist(0);
    setMotionSteps(0);
    onSaved();
  }

  async function saveManual() {
    const st = Math.round(Number(manual.steps));
    const mins = Number(manual.minutes) || Math.round(st / 100);
    if (!(st > 0)) return;
    const d = st * stride;
    await post("/api/activities", {
      date: todayStr(),
      type: "walk",
      name: "Walk (manual)",
      durationSec: Math.round(mins * 60),
      steps: st,
      distanceM: d,
      calories: Math.round(walkCalories(profile.weightKg, d)),
      details: { source: "manual" },
    });
    toast("Walk logged");
    setManual({ steps: "", minutes: "" });
    onSaved();
  }

  const planSteps = Math.ceil(target / Math.max(kcalPerStep, 0.001));
  const planKm = (planSteps * stride) / 1000;
  const planMin = Math.round((planKm / 5) * 60);
  const burnedPct = target > 0 ? Math.min(1, kcal / target) : 0;

  return (
    <>
      <Card title="👟 Walking tracker">
        <div className="flex items-center gap-4">
          <Ring value={kcal} max={target} size={128} stroke={12} color="#10b981">
            <div>
              <div className="text-3xl font-extrabold tabular-nums">{steps.toLocaleString()}</div>
              <div className="text-[11px] uppercase tracking-wide text-slate-500">steps</div>
            </div>
          </Ring>
          <div className="grid flex-1 grid-cols-2 gap-2">
            <Stat label="Calories" value={kcal} unit="kcal" tone="orange" />
            <Stat label="Distance" value={(dist / 1000).toFixed(2)} unit="km" tone="sky" />
            <Stat label="Time" value={fmtDuration(sec)} tone="violet" />
            <Stat label="Pace" value={dist > 50 ? (sec / 60 / (dist / 1000)).toFixed(1) : "–"} unit="min/km" tone="emerald" />
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          {status === "idle" && (
            <Btn onClick={() => begin()} className="flex-1">
              ▶ Start walk
            </Btn>
          )}
          {status === "active" && (
            <Btn variant="dark" onClick={pause} className="flex-1">
              ⏸ Pause
            </Btn>
          )}
          {status === "paused" && (
            <Btn onClick={() => begin(true)} className="flex-1">
              ▶ Resume
            </Btn>
          )}
          {status !== "idle" && (
            <Btn variant="danger" onClick={finish}>
              ■ Finish & save
            </Btn>
          )}
        </div>
        {gpsMsg && <p className="mt-2 text-xs text-amber-700">{gpsMsg}</p>}
        <p className="mt-2 text-xs text-slate-500">
          Uses GPS distance and your phone&apos;s motion sensor. Your stride is estimated at {stride.toFixed(2)} m from your height.
        </p>
      </Card>

      <Card title="🎯 Walk off your calories">
        <Field label="Calories to burn by walking">
          <input type="number" className={inputCls} value={target} onChange={(e) => setTarget(Math.max(0, Number(e.target.value)))} />
        </Field>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Stat label="Steps" value={planSteps.toLocaleString()} tone="emerald" />
          <Stat label="Distance" value={planKm.toFixed(1)} unit="km" tone="sky" />
          <Stat label="Time" value={planMin} unit="min" tone="violet" />
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${burnedPct * 100}%` }} />
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Based on {profile.weightKg} kg body weight · prefilled from today&apos;s calorie surplus.
        </p>
      </Card>

      <Card title="✍️ Add a walk manually">
        <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
          <Field label="Steps">
            <input type="number" className={inputCls} value={manual.steps} onChange={(e) => setManual({ ...manual, steps: e.target.value })} />
          </Field>
          <Field label="Minutes">
            <input type="number" className={inputCls} value={manual.minutes} onChange={(e) => setManual({ ...manual, minutes: e.target.value })} />
          </Field>
          <Btn variant="soft" onClick={saveManual}>
            Log
          </Btn>
        </div>
      </Card>
    </>
  );
}

/* ------------------------------ Cardio ------------------------------ */
function ExercisePicker({ list, selected, onPick }: { list: Exercise[]; selected: string; onPick: (e: Exercise) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {list.map((e) => (
        <button
          key={e.id}
          onClick={() => onPick(e)}
          className={`overflow-hidden rounded-2xl text-left ring-2 transition ${selected === e.id ? "ring-orange-500" : "ring-transparent hover:ring-orange-200"} bg-white shadow-sm`}
        >
          <ExerciseFigure exercise={e} className="block w-full" />
          <div className="px-2 py-1.5">
            <div className="truncate text-xs font-bold">{e.name}</div>
            <div className="truncate text-[10px] text-slate-500">{e.muscles}</div>
          </div>
        </button>
      ))}
    </div>
  );
}

function Cardio({ onSaved, toast }: { onSaved: () => void; toast: (m: string) => void }) {
  const { profile } = useApp();
  const [ex, setEx] = useState<Exercise>(CARDIO[0]);
  const [running, setRunning] = useState(false);
  const [sec, setSec] = useState(0);
  const [goal, setGoal] = useState(60);
  const secRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      secRef.current += 1;
      setSec(secRef.current);
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (running && goal > 0 && sec >= goal) {
      setRunning(false);
      beep();
    }
  }, [sec, goal, running]);

  const kcal = Math.round(metCalories(ex.met, profile.weightKg, sec));

  async function save() {
    if (sec < 5) {
      toast("Do a few more seconds first!");
      return;
    }
    await post("/api/activities", {
      date: todayStr(),
      type: "cardio",
      name: ex.name,
      durationSec: sec,
      calories: kcal,
      details: { met: ex.met, exerciseId: ex.id },
    });
    toast(`${ex.name} saved · ${kcal} kcal`);
    secRef.current = 0;
    setSec(0);
    setRunning(false);
    onSaved();
  }

  return (
    <>
      <Card title={`${ex.emoji} ${ex.name}`}>
        <ExerciseFigure exercise={ex} playing={running || sec === 0} className="mx-auto block w-full max-w-sm rounded-2xl" />
        <p className="mt-2 text-xs text-slate-500">{ex.muscles}</p>
        <ul className="mt-1 list-disc pl-5 text-xs text-slate-600">
          {ex.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat label="Time" value={fmtDuration(sec)} tone="violet" />
          <Stat label="Burned" value={kcal} unit="kcal" tone="orange" />
          <Stat label="Intensity" value={ex.met} unit="MET" tone="rose" />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {[30, 60, 180, 300].map((g) => (
            <button
              key={g}
              onClick={() => setGoal(g)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${goal === g ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"}`}
            >
              {g < 60 ? `${g}s` : `${g / 60} min`}
            </button>
          ))}
          <button
            onClick={() => setGoal(0)}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${goal === 0 ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"}`}
          >
            Open
          </button>
        </div>
        <div className="mt-3 flex gap-2">
          <Btn onClick={() => setRunning(!running)} className="flex-1">
            {running ? "⏸ Pause" : sec > 0 ? "▶ Resume" : "▶ Start"}
          </Btn>
          <Btn variant="dark" onClick={save} disabled={sec < 1}>
            ✓ Save
          </Btn>
          <Btn
            variant="ghost"
            onClick={() => {
              secRef.current = 0;
              setSec(0);
              setRunning(false);
            }}
          >
            ↺
          </Btn>
        </div>
      </Card>
      <Card title="Choose a cardio move">
        <ExercisePicker
          list={CARDIO}
          selected={ex.id}
          onPick={(e) => {
            setEx(e);
            secRef.current = 0;
            setSec(0);
            setRunning(false);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </Card>
    </>
  );
}

/* ------------------------------ Strength ------------------------------ */
type SetRow = { reps: number; kg: number };

function Strength({ onSaved, toast, history }: { onSaved: () => void; toast: (m: string) => void; history: Activity[] }) {
  const { profile } = useApp();
  const [ex, setEx] = useState<Exercise>(STRENGTH[0]);
  const [sets, setSets] = useState<SetRow[]>([]);
  const [reps, setReps] = useState(10);
  const [kg, setKg] = useState(0);
  const [rest, setRest] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (rest <= 0) return;
    const id = window.setTimeout(() => {
      setRest((r) => {
        if (r === 1) beep();
        return r - 1;
      });
    }, 1000);
    return () => clearTimeout(id);
  }, [rest]);

  const best = useMemo(() => {
    let b = 0;
    let lastSets: SetRow[] = [];
    for (const a of history) {
      if (a.type !== "strength" || a.name !== ex.name) continue;
      const s = (a.details as { sets?: SetRow[] } | null)?.sets ?? [];
      if (!lastSets.length) lastSets = s;
      for (const r of s) b = Math.max(b, r.kg);
    }
    return { b, lastSets };
  }, [history, ex.name]);

  useEffect(() => {
    setSets([]);
    setRest(0);
    const l = best.lastSets[best.lastSets.length - 1];
    setKg(l?.kg ?? 0);
    setReps(l?.reps ?? 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ex.id]);

  const durationSec = sets.reduce((s, r) => s + r.reps * 3 + 45, 0);
  const kcal = Math.round(metCalories(ex.met, profile.weightKg, durationSec));
  const volume = sets.reduce((s, r) => s + r.reps * r.kg, 0);

  async function save() {
    if (!sets.length) return;
    await post("/api/activities", {
      date: todayStr(),
      type: "strength",
      name: ex.name,
      durationSec,
      calories: kcal,
      details: { sets, volume },
    });
    toast(`${ex.name} saved · ${sets.length} sets · ${kcal} kcal`);
    setSets([]);
    setRest(0);
    onSaved();
  }

  return (
    <>
      <Card title={`${ex.emoji} ${ex.name}`} action={<Btn variant="ghost" className="!py-1 !text-xs" onClick={() => setPlaying(!playing)}>{playing ? "⏸" : "▶"} Demo</Btn>}>
        <ExerciseFigure exercise={ex} playing={playing} className="mx-auto block w-full max-w-sm rounded-2xl" />
        <p className="mt-2 text-xs text-slate-500">{ex.muscles}</p>
        <ul className="mt-1 list-disc pl-5 text-xs text-slate-600">
          {ex.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        {best.b > 0 && <p className="mt-2 rounded-xl bg-amber-50 p-2 text-xs text-amber-800">🏆 Your best weight: {best.b} kg</p>}

        <div className="mt-3 grid grid-cols-2 gap-3">
          <Field label="Reps">
            <div className="flex items-center gap-1">
              <button className="h-9 w-9 rounded-xl bg-slate-100" onClick={() => setReps(Math.max(1, reps - 1))}>−</button>
              <input type="number" className={`${inputCls} text-center`} value={reps} onChange={(e) => setReps(Math.max(0, Number(e.target.value)))} />
              <button className="h-9 w-9 rounded-xl bg-slate-100" onClick={() => setReps(reps + 1)}>+</button>
            </div>
          </Field>
          <Field label="Weight (kg, 0 = bodyweight)">
            <div className="flex items-center gap-1">
              <button className="h-9 w-9 rounded-xl bg-slate-100" onClick={() => setKg(Math.max(0, kg - 2.5))}>−</button>
              <input type="number" className={`${inputCls} text-center`} value={kg} onChange={(e) => setKg(Math.max(0, Number(e.target.value)))} />
              <button className="h-9 w-9 rounded-xl bg-slate-100" onClick={() => setKg(kg + 2.5)}>+</button>
            </div>
          </Field>
        </div>
        <Btn
          className="mt-3 w-full"
          onClick={() => {
            setSets([...sets, { reps, kg }]);
            setRest(60);
          }}
        >
          ＋ Add set {sets.length + 1}
        </Btn>
        {rest > 0 && (
          <div className="mt-2 flex items-center justify-between rounded-xl bg-sky-50 p-2 text-sm text-sky-800">
            <span>😮‍💨 Rest {rest}s</span>
            <button className="text-xs underline" onClick={() => setRest(0)}>
              skip
            </button>
          </div>
        )}
        {sets.length > 0 && (
          <>
            <ul className="mt-3 space-y-1">
              {sets.map((s, i) => (
                <li key={i} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                  <span className="font-semibold">Set {i + 1}</span>
                  <span>
                    {s.reps} reps × {s.kg ? `${s.kg} kg` : "bodyweight"}
                  </span>
                  <button className="text-slate-400 hover:text-rose-500" onClick={() => setSets(sets.filter((_, k) => k !== i))}>
                    ✕
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Stat label="Sets" value={sets.length} tone="violet" />
              <Stat label="Volume" value={Math.round(volume)} unit="kg" tone="sky" />
              <Stat label="Burned" value={kcal} unit="kcal" tone="orange" />
            </div>
            <Btn variant="dark" onClick={save} className="mt-3 w-full">
              ✓ Save exercise
            </Btn>
          </>
        )}
      </Card>
      <Card title="Choose an exercise">
        <ExercisePicker
          list={STRENGTH}
          selected={ex.id}
          onPick={(e) => {
            setEx(e);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </Card>
    </>
  );
}

/* ------------------------------ Log ------------------------------ */
function Log({ history, onChanged }: { history: Activity[]; onChanged: () => void }) {
  const groups = useMemo(() => {
    const m = new Map<string, Activity[]>();
    history.forEach((a) => m.set(a.date, [...(m.get(a.date) ?? []), a]));
    return [...m.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [history]);
  const icon = { walk: "👟", cardio: "🔥", strength: "🏋️" } as const;
  return (
    <>
      {groups.length === 0 && (
        <Card>
          <p className="text-sm text-slate-500">No workouts yet — start with a walk or a cardio move.</p>
        </Card>
      )}
      {groups.map(([date, acts]) => (
        <Card
          key={date}
          title={prettyDate(date)}
          action={<span className="text-sm font-bold text-emerald-600">{acts.reduce((s, a) => s + a.calories, 0)} kcal</span>}
        >
          <ul className="space-y-2">
            {acts.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-2.5">
                <span className="text-2xl">{icon[a.type]}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{a.name}</div>
                  <div className="text-xs text-slate-500">
                    {fmtDuration(a.durationSec)}
                    {a.steps > 0 && ` · ${a.steps.toLocaleString()} steps`}
                    {a.distanceM > 0 && ` · ${(a.distanceM / 1000).toFixed(2)} km`}
                    {a.type === "strength" && ` · ${((a.details as { sets?: unknown[] } | null)?.sets ?? []).length} sets`}
                  </div>
                </div>
                <div className="text-sm font-bold">{a.calories}</div>
                <button
                  className="text-slate-400 hover:text-rose-500"
                  onClick={async () => {
                    await api(`/api/activities?id=${a.id}`, { method: "DELETE" });
                    onChanged();
                  }}
                  aria-label="Delete"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </>
  );
}

export default function Move() {
  const { bump } = useApp();
  const [sub, setSub] = useState<Sub>("walk");
  const [history, setHistory] = useState<Activity[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const flash = useCallback((m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2400);
  }, []);

  const load = useCallback(() => {
    api<Activity[]>("/api/activities").then(setHistory).catch(() => {});
  }, []);
  useEffect(load, [load]);
  const changed = useCallback(() => {
    load();
    bump();
  }, [load, bump]);

  const tabs: { id: Sub; label: string }[] = [
    { id: "walk", label: "👟 Walk" },
    { id: "cardio", label: "🔥 Cardio" },
    { id: "strength", label: "🏋️ Weights" },
    { id: "log", label: "📒 Log" },
  ];

  return (
    <>
      <Toast msg={toast} />
      <div className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-200/70 p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setSub(t.id)}
            className={`rounded-xl py-2 text-xs font-bold transition ${sub === t.id ? "bg-white text-orange-600 shadow" : "text-slate-600"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {sub === "walk" && <Walk onSaved={changed} toast={flash} />}
      {sub === "cardio" && <Cardio onSaved={changed} toast={flash} />}
      {sub === "strength" && <Strength onSaved={changed} toast={flash} history={history} />}
      {sub === "log" && <Log history={history} onChanged={changed} />}
    </>
  );
}
