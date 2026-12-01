"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, BodyPhoto, BodyReport, post, Summary } from "@/lib/api";
import { monthKey, parseDate, prettyDate, prettyMonth, todayStr, toDateStr } from "@/lib/date";
import { comparePhotos, fileToDataUrl, resizeToJpeg } from "@/lib/imageTools";
import { Btn, Card, Field, inputCls, Stat, Toast, useApp } from "./ui";
import Timelapse from "./Timelapse";

const PW = 480;
const PH = 640;

function daysBetween(a: string, b: string) {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86400000);
}

function Camera({
  ghost,
  onCapture,
  onCancel,
}: {
  ghost: string | null;
  onCapture: (dataUrl: string) => void;
  onCancel: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [error, setError] = useState<string | null>(null);
  const [showGhost, setShowGhost] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function open() {
      try {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1080 }, height: { ideal: 1440 } },
          audio: false,
        });
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          await videoRef.current.play().catch(() => {});
        }
      } catch {
        setError("Camera unavailable. You can upload a photo instead.");
      }
    }
    open();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [facing]);

  const snap = useCallback(async () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    const out = await resizeToJpeg(c.toDataURL("image/jpeg", 0.9), PW, PH, 0.74);
    onCapture(out);
  }, [onCapture]);

  function timer() {
    let n = 5;
    setCountdown(n);
    const id = window.setInterval(() => {
      n -= 1;
      if (n <= 0) {
        clearInterval(id);
        setCountdown(null);
        void snap();
      } else setCountdown(n);
    }, 1000);
  }

  return (
    <div className="space-y-3">
      <div className="relative mx-auto w-full max-w-[320px] overflow-hidden rounded-3xl bg-black" style={{ aspectRatio: "3/4" }}>
        <video
          ref={videoRef}
          playsInline
          muted
          className="absolute inset-0 h-full w-full object-cover"
          style={{ transform: facing === "user" ? "scaleX(-1)" : undefined }}
        />
        {ghost && showGhost && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ghost} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
        )}
        <svg viewBox="0 0 120 160" className="absolute inset-0 h-full w-full" fill="none" stroke="white" strokeOpacity="0.6" strokeDasharray="3 3" strokeWidth="0.8">
          <circle cx="60" cy="24" r="10" />
          <path d="M42 42 Q60 38 78 42 L84 90 L74 90 L72 150 L62 150 L60 100 L58 150 L48 150 L46 90 L36 90 Z" />
        </svg>
        {countdown && (
          <div className="absolute inset-0 grid place-items-center bg-black/30 text-8xl font-black text-white">{countdown}</div>
        )}
        {error && <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white">{error}</div>}
      </div>
      <p className="text-center text-xs text-slate-500">
        Stand in the outline, same spot and lighting each day. {ghost ? "Line up with yesterday's ghost image." : ""}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Btn onClick={snap} disabled={!!error}>
          📷 Capture
        </Btn>
        <Btn variant="ghost" onClick={timer} disabled={!!error || countdown !== null}>
          ⏱ 5s timer
        </Btn>
        <Btn variant="ghost" onClick={() => setFacing(facing === "user" ? "environment" : "user")}>
          🔄 Flip
        </Btn>
        {ghost && (
          <Btn variant="ghost" onClick={() => setShowGhost(!showGhost)}>
            👻 {showGhost ? "Hide" : "Show"} ghost
          </Btn>
        )}
        <Btn variant="danger" onClick={onCancel}>
          Cancel
        </Btn>
      </div>
    </div>
  );
}

function CompareSlider({ before, after, beforeLabel, afterLabel }: { before: string; after: string; beforeLabel: string; afterLabel: string }) {
  const [pos, setPos] = useState(50);
  return (
    <div>
      <div className="relative mx-auto w-full max-w-[320px] select-none overflow-hidden rounded-2xl bg-slate-200" style={{ aspectRatio: "3/4" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={after} alt="After" className="absolute inset-0 h-full w-full object-cover" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={before} alt="Before" className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
        <div className="absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }}>
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-2 py-1 text-xs shadow">⇆</div>
        </div>
        <span className="absolute left-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] text-white">{beforeLabel}</span>
        <span className="absolute right-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] text-white">{afterLabel}</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        className="mx-auto mt-2 block w-full max-w-[320px] accent-orange-500"
        aria-label="Compare before and after"
      />
    </div>
  );
}

function ReportView({ photo, fresh }: { photo: BodyPhoto; fresh?: BodyReport | null }) {
  const report = fresh ?? photo.report;
  const [prev, setPrev] = useState<BodyPhoto | null>(null);
  const [view, setView] = useState<"slider" | "heat">("slider");

  useEffect(() => {
    let alive = true;
    api<BodyPhoto | null>(`/api/photos?before=${photo.date}`)
      .then((p) => alive && setPrev(p))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [photo.date]);

  const [detail, setDetail] = useState<BodyReport | null>(report);
  useEffect(() => {
    setDetail(report);
    if (report && report.heatmap === undefined && photo.id) {
      // full report (with heat-map) lives on the month endpoint
      api<BodyPhoto[]>(`/api/photos?month=${monthKey(photo.date)}`)
        .then((rows) => {
          const r = rows.find((x) => x.id === photo.id)?.report;
          if (r) setDetail(r);
        })
        .catch(() => {});
    }
  }, [report, photo.id, photo.date]);

  if (!report) return <p className="text-sm text-slate-500">No report for this day.</p>;
  const d = detail ?? report;

  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 p-4 text-white">
        <p className="text-xs uppercase tracking-wide text-white/80">Daily report · {prettyDate(photo.date)}</p>
        <h3 className="mt-1 text-lg font-bold leading-snug">{d.headline}</h3>
      </div>
      {prev?.image && photo.image && (
        <>
          <div className="flex gap-2">
            <button
              onClick={() => setView("slider")}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${view === "slider" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"}`}
            >
              Before / after
            </button>
            {d.heatmap && (
              <button
                onClick={() => setView("heat")}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${view === "heat" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"}`}
              >
                Change heat-map
              </button>
            )}
          </div>
          {view === "slider" || !d.heatmap ? (
            <CompareSlider before={prev.image} after={photo.image} beforeLabel={prettyDate(prev.date)} afterLabel={prettyDate(photo.date)} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={d.heatmap} alt="Heat-map of changes" className="mx-auto w-full max-w-[320px] rounded-2xl" />
          )}
        </>
      )}
      <div className="grid grid-cols-3 gap-2">
        <Stat
          label="Weight Δ"
          value={d.weightDelta == null ? "—" : `${d.weightDelta > 0 ? "+" : ""}${d.weightDelta.toFixed(1)}`}
          unit={d.weightDelta == null ? undefined : "kg"}
          tone={d.weightDelta == null ? "slate" : d.weightDelta <= 0 ? "emerald" : "orange"}
        />
        <Stat label="Visible change" value={d.changeScore == null ? "—" : `${d.changeScore}`} unit={d.changeScore == null ? undefined : "%"} tone="violet" />
        <Stat label="Net kcal" value={d.caloriesIn - d.caloriesOut} tone="sky" />
      </div>
      <ul className="space-y-2">
        {d.bullets.map((b, i) => (
          <li key={i} className="flex gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
            <span>•</span>
            <span>{b}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function BodyTracker() {
  const { profile, bump } = useApp();
  const today = todayStr();
  const [all, setAll] = useState<BodyPhoto[]>([]);
  const [month, setMonth] = useState(monthKey(today));
  const [monthPhotos, setMonthPhotos] = useState<BodyPhoto[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [weight, setWeight] = useState<string>(String(profile.weightKg));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [selected, setSelected] = useState<BodyPhoto | null>(null);
  const [freshReport, setFreshReport] = useState<BodyReport | null>(null);
  const [yesterday, setYesterday] = useState<BodyPhoto | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2600);
  };

  const loadAll = useCallback(async () => {
    const rows = await api<BodyPhoto[]>("/api/photos");
    setAll(rows);
  }, []);
  const loadMonth = useCallback(async (m: string) => {
    const rows = await api<BodyPhoto[]>(`/api/photos?month=${m}`);
    setMonthPhotos(rows);
    return rows;
  }, []);

  useEffect(() => {
    loadAll().catch(() => {});
    api<BodyPhoto | null>(`/api/photos?before=${today}`).then(setYesterday).catch(() => {});
  }, [loadAll, today]);

  useEffect(() => {
    loadMonth(month)
      .then((rows) => {
        const t = rows.find((r) => r.date === today);
        if (t && month === monthKey(today)) setSelected((s) => s ?? t);
      })
      .catch(() => {});
  }, [month, loadMonth, today]);

  const todays = all.find((p) => p.date === today);
  const months = useMemo(() => {
    const set = new Set(all.map((p) => monthKey(p.date)));
    set.add(monthKey(today));
    return [...set].sort().reverse();
  }, [all, today]);

  const weights = useMemo(
    () => all.filter((p) => p.weightKg != null).slice(0, 30).reverse(),
    [all],
  );

  async function onFile(f: File | undefined) {
    if (!f) return;
    try {
      const url = await fileToDataUrl(f);
      setPending(await resizeToJpeg(url, PW, PH, 0.74));
      setCapturing(false);
    } catch {
      flash("Could not read that image");
    }
  }

  async function save() {
    if (!pending) return;
    setBusy(true);
    try {
      const w = Number(weight);
      const weightKg = Number.isFinite(w) && w > 0 ? w : null;
      const prev = await api<(BodyPhoto & { image: string }) | null>(`/api/photos?before=${today}`);
      let changeScore: number | null = null;
      let brightnessDelta: number | null = null;
      let heatmap: string | null = null;
      let sum: Summary | null = null;
      if (prev) {
        const cmp = await comparePhotos(prev.image, pending);
        changeScore = cmp.changeScore;
        brightnessDelta = cmp.brightnessDelta;
        heatmap = cmp.heatmap;
        sum = await api<Summary>(`/api/summary?date=${prev.date}`).catch(() => null);
      }
      const gap = prev ? daysBetween(prev.date, today) : 0;
      const weightDelta = prev?.weightKg != null && weightKg != null ? Math.round((weightKg - prev.weightKg) * 10) / 10 : null;
      const caloriesIn = sum?.eaten ?? 0;
      const caloriesOut = sum?.burned ?? 0;
      const steps = sum?.steps ?? 0;

      const bullets: string[] = [];
      let headline: string;
      if (!prev) {
        headline = "Day 1 — your baseline is saved. Tomorrow we'll compare against today.";
        bullets.push("Keep the same spot, distance and lighting every day for the most accurate comparison.");
        bullets.push("Log your meals and workouts so each report can explain what drove your changes.");
      } else {
        const when = gap === 1 ? "yesterday" : `${gap} days ago`;
        if (weightDelta != null && weightDelta < -0.05) headline = `Down ${Math.abs(weightDelta)} kg since ${when}. Great momentum!`;
        else if (weightDelta != null && weightDelta > 0.05) headline = `Up ${weightDelta} kg since ${when}. Daily fluctuations are normal — look at the trend.`;
        else if (changeScore != null && changeScore < 8) headline = `Steady and consistent compared with ${when}. Consistency builds results.`;
        else headline = `Visible differences vs ${when} — see the heat-map to spot where.`;
        if (weightDelta != null) bullets.push(`Weight: ${weightDelta > 0 ? "+" : ""}${weightDelta} kg vs ${prettyDate(prev.date)} (${prev.weightKg} → ${weightKg} kg).`);
        else bullets.push("Add your weight with each photo to track the scale alongside the visuals.");
        if (changeScore != null) bullets.push(`${changeScore}% of the photo changed noticeably (posture, outline, clothing or light). Brighter areas on the heat-map show where.`);
        if (brightnessDelta != null && Math.abs(brightnessDelta) > 8)
          bullets.push(`Lighting differs by ${Math.abs(brightnessDelta)}% (${brightnessDelta > 0 ? "brighter" : "darker"}). Use similar lighting for a fairer comparison.`);
        if (sum && (caloriesIn || caloriesOut)) {
          const net = caloriesIn - caloriesOut;
          bullets.push(
            `On ${prettyDate(prev.date)} you ate ${caloriesIn} kcal and burned ${caloriesOut} kcal (net ${net > 0 ? "+" : ""}${net}) against a ${profile.dailyCalorieGoal} kcal goal${steps ? `, with ${steps.toLocaleString()} steps` : ""}.`,
          );
          bullets.push(
            net > profile.dailyCalorieGoal
              ? "That was above goal — a longer walk or a cardio session today can balance it."
              : "Energy intake was within goal — nice discipline.",
          );
        } else bullets.push("No food or workouts were logged yesterday — log them so reports can explain your progress.");
        if (gap > 1) bullets.push(`It's been ${gap} days since your last photo — daily photos make a smoother timelapse.`);
        bullets.push("Visual analysis is a guide, not a medical measurement. Trust your weekly trend over any single day.");
      }
      const report: BodyReport = {
        prevDate: prev?.date ?? null,
        headline,
        bullets,
        weightDelta,
        changeScore,
        brightnessDelta,
        caloriesIn,
        caloriesOut,
        steps,
        heatmap,
      };
      await post("/api/photos", { date: today, image: pending, weightKg, note, report });
      setFreshReport(report);
      setPending(null);
      setNote("");
      await loadAll();
      const rows = await loadMonth(monthKey(today));
      setMonth(monthKey(today));
      setSelected(rows.find((r) => r.date === today) ?? null);
      bump();
      flash("Photo saved — report ready");
    } catch (e) {
      flash(e instanceof Error ? e.message : "Could not save photo");
    } finally {
      setBusy(false);
    }
  }

  async function remove(p: BodyPhoto) {
    if (!confirm(`Delete the photo from ${prettyDate(p.date)}?`)) return;
    await api(`/api/photos?id=${p.id}`, { method: "DELETE" });
    setSelected(null);
    setFreshReport(null);
    await loadAll();
    await loadMonth(month);
    bump();
  }

  const days = useMemo(() => {
    const [y, m] = month.split("-").map(Number);
    const n = new Date(y, m, 0).getDate();
    return Array.from({ length: n }, (_, i) => toDateStr(new Date(y, m - 1, i + 1)));
  }, [month]);

  const minW = Math.min(...weights.map((w) => w.weightKg!));
  const maxW = Math.max(...weights.map((w) => w.weightKg!));

  return (
    <>
      <Toast msg={toast} />
      <Card title="📸 Today's body photo" action={todays ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">Done ✓</span> : null}>
        {capturing ? (
          <Camera ghost={yesterday?.image ?? null} onCapture={(d) => { setPending(d); setCapturing(false); }} onCancel={() => setCapturing(false)} />
        ) : pending ? (
          <div className="space-y-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pending} alt="Preview" className="mx-auto w-full max-w-[280px] rounded-2xl" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Weight today (kg)">
                <input type="number" step="0.1" className={inputCls} value={weight} onChange={(e) => setWeight(e.target.value)} />
              </Field>
              <Field label="Note (optional)">
                <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Felt strong…" />
              </Field>
            </div>
            <div className="flex gap-2">
              <Btn onClick={save} disabled={busy} className="flex-1">
                {busy ? "Analyzing…" : todays ? "Replace today's photo" : "Save & get my report"}
              </Btn>
              <Btn variant="ghost" onClick={() => setPending(null)} disabled={busy}>
                Retake
              </Btn>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">
              {todays
                ? "Today's photo is saved. You can replace it, or review your report below."
                : yesterday
                  ? `Take today's photo and we'll compare it with ${prettyDate(yesterday.date)}.`
                  : "Take your first photo to set the baseline. Each day after, you get a comparison report."}
            </p>
            <div className="flex flex-wrap gap-2">
              <Btn onClick={() => setCapturing(true)}>📷 Open camera</Btn>
              <Btn variant="ghost" onClick={() => fileRef.current?.click()}>
                🖼 Upload photo
              </Btn>
              <input ref={fileRef} type="file" accept="image/*" capture="user" hidden onChange={(e) => onFile(e.target.files?.[0])} />
            </div>
          </div>
        )}
      </Card>

      {selected && (
        <Card
          title={`Report — ${prettyDate(selected.date)}`}
          action={
            <Btn variant="danger" className="!py-1 !text-xs" onClick={() => remove(selected)}>
              Delete
            </Btn>
          }
        >
          <ReportView photo={selected} fresh={selected.date === today ? freshReport : null} />
          {selected.note && <p className="mt-3 text-sm italic text-slate-500">“{selected.note}”</p>}
        </Card>
      )}

      {weights.length >= 2 && (
        <Card title="⚖️ Weight trend">
          <svg viewBox="0 0 300 80" className="h-24 w-full">
            <polyline
              fill="none"
              stroke="#f97316"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={weights
                .map((w, i) => {
                  const x = (i / (weights.length - 1)) * 290 + 5;
                  const y = maxW === minW ? 40 : 70 - ((w.weightKg! - minW) / (maxW - minW)) * 60;
                  return `${x},${y}`;
                })
                .join(" ")}
            />
          </svg>
          <div className="flex justify-between text-xs text-slate-500">
            <span>{prettyDate(weights[0].date)} · {weights[0].weightKg} kg</span>
            <span>{prettyDate(weights[weights.length - 1].date)} · {weights[weights.length - 1].weightKg} kg</span>
          </div>
        </Card>
      )}

      <Card title={`🗓️ ${prettyMonth(month)}`}>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
          {days.map((d) => {
            const p = monthPhotos.find((x) => x.date === d);
            return (
              <button
                key={d}
                onClick={() => p && (setSelected(p), window.scrollTo({ top: 0, behavior: "smooth" }))}
                disabled={!p}
                className={`relative overflow-hidden rounded-xl bg-slate-100 ring-1 ${selected?.id === p?.id && p ? "ring-orange-500" : "ring-slate-200"}`}
                style={{ aspectRatio: "3/4" }}
              >
                {p?.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt={d} className="absolute inset-0 h-full w-full object-cover" />
                )}
                <span className={`absolute bottom-0 left-0 right-0 text-center text-[10px] font-semibold ${p ? "bg-black/50 text-white" : "text-slate-400"}`}>
                  {Number(d.slice(8))}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <Timelapse month={month} months={months} onMonth={setMonth} photos={monthPhotos} />
    </>
  );
}
