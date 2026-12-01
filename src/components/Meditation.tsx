"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, post, Summary } from "@/lib/api";
import { AmbientMusic } from "@/lib/ambient";
import { todayStr } from "@/lib/date";
import { DAILY_INTENTIONS, SEQUENCE } from "@/lib/yoga";
import { Theme, themeForHour } from "./TempleScene";
import { Btn, Card, useApp } from "./ui";

const TempleScene = dynamic(() => import("./TempleScene"), { ssr: false });

const THEME_OPTIONS: { id: Theme; label: string; icon: string }[] = [
  { id: "dawn", label: "Dawn", icon: "🌅" },
  { id: "day", label: "Day", icon: "☀️" },
  { id: "dusk", label: "Dusk", icon: "🌇" },
  { id: "night", label: "Night", icon: "🌙" },
];

export default function Meditation() {
  const { bump, refreshKey } = useApp();
  const [theme, setTheme] = useState<Theme>("day");
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [poseIdx, setPoseIdx] = useState(0);
  const [poseLeft, setPoseLeft] = useState(SEQUENCE[0].seconds);
  const [elapsed, setElapsed] = useState(0);
  const [volume, setVolume] = useState(0.5);
  const [music, setMusic] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [done, setDone] = useState<{ sec: number; poses: number } | null>(null);
  const [todayMin, setTodayMin] = useState(0);
  const [breath, setBreath] = useState<"inhale" | "exhale">("inhale");
  const musicRef = useRef<AmbientMusic | null>(null);
  const idxRef = useRef(0);
  const elapsedRef = useRef(0);
  const leftRef = useRef(SEQUENCE[0].seconds);

  const today = todayStr();
  const intention = useMemo(
    () => DAILY_INTENTIONS[new Date().getDay() % DAILY_INTENTIONS.length],
    [],
  );
  const pose = SEQUENCE[poseIdx];
  const totalSec = SEQUENCE.reduce((s, p) => s + p.seconds, 0);

  useEffect(() => {
    setTheme(themeForHour(new Date().getHours()));
  }, []);

  useEffect(() => {
    api<Summary>(`/api/summary?date=${today}`)
      .then((s) => setTodayMin(Math.round(s.meditationSec / 60)))
      .catch(() => {});
  }, [today, refreshKey]);

  // music engine lifecycle
  useEffect(() => {
    const m = new AmbientMusic();
    musicRef.current = m;
    return () => m.stop();
  }, []);

  useEffect(() => {
    musicRef.current?.setVolume(volume);
  }, [volume]);

  const finish = useCallback(
    async (completedPoses: number) => {
      musicRef.current?.stop();
      setRunning(false);
      setPaused(false);
      const sec = elapsedRef.current;
      if (sec >= 5) {
        setDone({ sec, poses: completedPoses });
        try {
          await post("/api/meditation", { date: todayStr(), durationSec: sec, poses: completedPoses });
          bump();
        } catch {}
      }
    },
    [bump],
  );

  // session timer
  useEffect(() => {
    if (!running || paused) return;
    const id = window.setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);
      leftRef.current -= 1;
      if (leftRef.current <= 0) {
        const next = idxRef.current + 1;
        if (next >= SEQUENCE.length) {
          void finish(SEQUENCE.length);
          return;
        }
        idxRef.current = next;
        leftRef.current = SEQUENCE[next].seconds;
        setPoseIdx(next);
        musicRef.current?.bowl();
      }
      setPoseLeft(leftRef.current);
    }, 1000);
    return () => clearInterval(id);
  }, [running, paused, finish]);

  // breath cue: 4s in, 6s out
  useEffect(() => {
    if (!running || paused) return;
    let inhale = true;
    setBreath("inhale");
    let t = window.setTimeout(function step() {
      inhale = !inhale;
      setBreath(inhale ? "inhale" : "exhale");
      t = window.setTimeout(step, inhale ? 4000 : 6000);
    }, 4000);
    return () => clearTimeout(t);
  }, [running, paused]);

  async function start() {
    setDone(null);
    idxRef.current = 0;
    elapsedRef.current = 0;
    leftRef.current = SEQUENCE[0].seconds;
    setPoseIdx(0);
    setPoseLeft(SEQUENCE[0].seconds);
    setElapsed(0);
    setRunning(true);
    setPaused(false);
    setAutoRotate(false);
    if (music) {
      await musicRef.current?.start(volume);
      musicRef.current?.bowl();
    }
  }

  function skip(delta: number) {
    const next = Math.min(SEQUENCE.length - 1, Math.max(0, idxRef.current + delta));
    idxRef.current = next;
    leftRef.current = SEQUENCE[next].seconds;
    setPoseIdx(next);
    setPoseLeft(SEQUENCE[next].seconds);
    musicRef.current?.bowl();
  }

  function togglePause() {
    if (paused) {
      setPaused(false);
      if (music) void musicRef.current?.start(volume);
    } else {
      setPaused(true);
      musicRef.current?.stop();
    }
  }

  async function toggleMusic() {
    const next = !music;
    setMusic(next);
    if (!running) return;
    if (next) await musicRef.current?.start(volume);
    else musicRef.current?.stop();
  }

  const previewPose = running ? pose : SEQUENCE[0];
  const progress = running ? Math.min(100, (elapsed / totalSec) * 100) : 0;

  return (
    <>
      <Card className="!p-0 overflow-hidden !ring-0 bg-slate-900">
        <div className="relative h-[420px] w-full sm:h-[500px]">
          <TempleScene pose={previewPose} theme={theme} autoRotate={autoRotate} className="h-full w-full" />

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
            <div className="rounded-2xl bg-black/35 px-3 py-2 text-white backdrop-blur">
              <div className="text-[10px] uppercase tracking-widest text-white/70">
                {running ? `Pose ${poseIdx + 1} of ${SEQUENCE.length}` : "Meditate with us"}
              </div>
              <div className="text-base font-semibold leading-tight">
                {running ? pose.name : "The Temple of Calm"}
              </div>
              {running && <div className="text-xs italic text-white/70">{pose.sanskrit}</div>}
            </div>
            {running && (
              <div className="rounded-2xl bg-black/35 px-3 py-2 text-center text-white backdrop-blur">
                <div className="text-2xl font-bold tabular-nums">{poseLeft}s</div>
              </div>
            )}
          </div>

          {running && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3">
              <div className="mx-auto max-w-md rounded-2xl bg-black/40 p-3 text-center text-white backdrop-blur">
                <div className="flex items-center justify-center gap-3">
                  <div
                    className="h-8 w-8 rounded-full bg-gradient-to-br from-sky-300 to-violet-400"
                    style={{
                      transform: breath === "inhale" ? "scale(1.5)" : "scale(0.8)",
                      transition: `transform ${breath === "inhale" ? 4 : 6}s ease-in-out`,
                    }}
                  />
                  <span className="w-16 text-sm font-semibold uppercase tracking-widest">{breath}</span>
                </div>
                <p className="mt-2 text-sm text-white/90">{pose.hint}</p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/20">
                  <div className="h-full bg-white/80 transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>

      {!running && !done && (
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-600">Today&apos;s intention</p>
          <p className="mt-1 text-lg font-semibold text-slate-800">&ldquo;{intention}&rdquo;</p>
          <p className="mt-2 text-sm text-slate-600">
            A guided {Math.round(totalSec / 60)}-minute flow: our 3D guide moves through {SEQUENCE.length} poses inside
            the temple courtyard while calm music plays. You&apos;ve meditated <b>{todayMin} min</b> today.
          </p>
          <Btn onClick={start} className="mt-4 w-full !py-3 !text-base">
            🧘 Begin today&apos;s session
          </Btn>
        </Card>
      )}

      {done && !running && (
        <Card className="bg-gradient-to-br from-violet-50 to-sky-50 text-center">
          <div className="text-4xl">🪷</div>
          <h3 className="mt-1 text-lg font-bold text-slate-900">Beautifully done</h3>
          <p className="text-sm text-slate-600">
            {Math.floor(done.sec / 60)} min {done.sec % 60}s · {done.poses} poses. Saved to your daily log.
          </p>
          <Btn onClick={start} variant="soft" className="mt-3">
            Practice again
          </Btn>
        </Card>
      )}

      {running && (
        <div className="grid grid-cols-4 gap-2">
          <Btn variant="ghost" onClick={() => skip(-1)} disabled={poseIdx === 0}>
            ⏮
          </Btn>
          <Btn variant="dark" onClick={togglePause}>
            {paused ? "▶ Resume" : "⏸ Pause"}
          </Btn>
          <Btn variant="ghost" onClick={() => skip(1)} disabled={poseIdx === SEQUENCE.length - 1}>
            ⏭
          </Btn>
          <Btn variant="danger" onClick={() => finish(poseIdx + 1)}>
            End
          </Btn>
        </div>
      )}

      <Card title="Scene & sound">
        <div className="grid grid-cols-4 gap-2">
          {THEME_OPTIONS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              className={`rounded-2xl py-2 text-xs font-semibold ${
                theme === t.id ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <div className="text-xl">{t.icon}</div>
              {t.label}
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={toggleMusic}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
              music ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
            }`}
          >
            {music ? "🎵 Music on" : "🔇 Music off"}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="flex-1 accent-violet-600"
            aria-label="Volume"
          />
          <button
            onClick={() => setAutoRotate(!autoRotate)}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
              autoRotate ? "bg-sky-100 text-sky-700" : "bg-slate-100 text-slate-500"
            }`}
          >
            🔄 Orbit
          </button>
        </div>
        <p className="mt-3 text-xs text-slate-500">Drag to look around the temple · pinch or scroll to zoom.</p>
      </Card>

      <Card title="Today's flow">
        <ol className="space-y-1.5">
          {SEQUENCE.map((p, i) => (
            <li
              key={`${p.id}-${i}`}
              className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${
                running && i === poseIdx
                  ? "bg-violet-100 font-semibold text-violet-800"
                  : running && i < poseIdx
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-50 text-slate-700"
              }`}
            >
              <span>
                {i + 1}. {p.name}
              </span>
              <span className="text-xs opacity-70">{p.seconds}s</span>
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}
