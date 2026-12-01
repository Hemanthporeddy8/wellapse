"use client";

import { useEffect, useRef, useState } from "react";
import type { BodyPhoto } from "@/lib/api";
import { daysInMonth, prettyDate, prettyMonth, todayStr } from "@/lib/date";
import { loadImage } from "@/lib/imageTools";
import { Btn, Card } from "./ui";

const W = 480;
const H = 640;
const HOLD = 480; // ms per photo
const FADE = 180;
const END_CARD = 1800;

export default function Timelapse({
  month,
  months,
  onMonth,
  photos,
}: {
  month: string;
  months: string[];
  onMonth: (m: string) => void;
  photos: BodyPhoto[];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const [mime, setMime] = useState("video/webm");
  const [error, setError] = useState<string | null>(null);
  const withImages = photos.filter((p) => p.image);

  useEffect(() => {
    setUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
    setError(null);
  }, [month]);

  const today = todayStr();
  const isLastDay = Number(today.slice(8)) === daysInMonth(today.slice(0, 7));
  const monthEnded = month < today.slice(0, 7);
  const ready = (isLastDay && month === today.slice(0, 7)) || monthEnded;

  async function generate() {
    setError(null);
    if (withImages.length < 2) {
      setError("You need at least 2 photos in this month.");
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      setError("Video recording is not supported in this browser. Try Chrome, Edge, Firefox or Safari 14.1+.");
      return;
    }
    const canvas = canvasRef.current!;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;
    setBusy(true);
    setProgress(0);
    setUrl(null);
    try {
      const imgs = await Promise.all(withImages.map((p) => loadImage(p.image!)));
      const stream = canvas.captureStream(30);
      const type =
        ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"].find((t) =>
          MediaRecorder.isTypeSupported(t),
        ) ?? "";
      const rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 3_000_000 } : undefined);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      const stopped = new Promise<void>((res) => (rec.onstop = () => res()));

      const weights = withImages.map((p) => p.weightKg).filter((w): w is number => w != null);
      const total = imgs.length * HOLD + END_CARD;

      const drawFrame = (i: number, alpha: number) => {
        ctx.globalAlpha = alpha;
        ctx.drawImage(imgs[i], 0, 0, W, H);
        ctx.globalAlpha = 1;
      };
      const overlay = (i: number) => {
        const g = ctx.createLinearGradient(0, H - 170, 0, H);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, "rgba(0,0,0,0.75)");
        ctx.fillStyle = g;
        ctx.fillRect(0, H - 170, W, 170);
        ctx.fillStyle = "#fff";
        ctx.font = "700 34px system-ui, sans-serif";
        ctx.textBaseline = "alphabetic";
        ctx.fillText(prettyDate(withImages[i].date), 24, H - 78);
        ctx.font = "500 20px system-ui, sans-serif";
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        const w = withImages[i].weightKg;
        ctx.fillText(`Day ${Number(withImages[i].date.slice(8))}${w ? `  ·  ${w} kg` : ""}`, 24, H - 48);
        // progress bar
        ctx.fillStyle = "rgba(255,255,255,0.25)";
        ctx.fillRect(24, H - 26, W - 48, 6);
        ctx.fillStyle = "#fb923c";
        ctx.fillRect(24, H - 26, ((W - 48) * (i + 1)) / imgs.length, 6);
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.font = "700 16px system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("FitLens", W - 24, 36);
        ctx.textAlign = "left";
      };
      const endCard = (a: number) => {
        ctx.fillStyle = `rgba(15,23,42,${0.88 * a})`;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = a;
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.font = "700 38px system-ui, sans-serif";
        ctx.fillText(prettyMonth(month), W / 2, H / 2 - 50);
        ctx.font = "500 22px system-ui, sans-serif";
        ctx.fillStyle = "#fdba74";
        ctx.fillText(`${imgs.length} days of progress`, W / 2, H / 2 - 12);
        if (weights.length >= 2) {
          const d = weights[weights.length - 1] - weights[0];
          ctx.fillStyle = "#fff";
          ctx.fillText(
            `${weights[0]} → ${weights[weights.length - 1]} kg (${d > 0 ? "+" : ""}${d.toFixed(1)})`,
            W / 2,
            H / 2 + 30,
          );
        }
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.font = "500 16px system-ui, sans-serif";
        ctx.fillText("Made with FitLens", W / 2, H / 2 + 90);
        ctx.textAlign = "left";
        ctx.globalAlpha = 1;
      };

      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);
      rec.start(250);
      const t0 = performance.now();
      await new Promise<void>((resolve) => {
        const tick = (now: number) => {
          const t = now - t0;
          if (t >= total) return resolve();
          setProgress(Math.min(1, t / total));
          ctx.fillStyle = "#000";
          ctx.fillRect(0, 0, W, H);
          if (t < imgs.length * HOLD) {
            const i = Math.floor(t / HOLD);
            const local = t - i * HOLD;
            if (i > 0 && local < FADE) {
              drawFrame(i - 1, 1);
              drawFrame(i, local / FADE);
            } else drawFrame(i, 1);
            overlay(i);
          } else {
            const last = imgs.length - 1;
            drawFrame(last, 1);
            overlay(last);
            endCard(Math.min(1, (t - imgs.length * HOLD) / 400));
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      endCard(1);
      await new Promise((r) => setTimeout(r, 200));
      rec.stop();
      await stopped;
      stream.getTracks().forEach((tr) => tr.stop());
      const blob = new Blob(chunks, { type: type || "video/webm" });
      setMime(blob.type);
      setUrl(URL.createObjectURL(blob));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the timelapse.");
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (!url) return;
    const blob = await (await fetch(url)).blob();
    const ext = mime.includes("mp4") ? "mp4" : "webm";
    const file = new File([blob], `timelapse-${month}.${ext}`, { type: blob.type });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({ files: [file], title: `My ${prettyMonth(month)} transformation` });
      } catch {}
    } else {
      download();
    }
  }

  function download() {
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `timelapse-${month}.${mime.includes("mp4") ? "mp4" : "webm"}`;
    a.click();
  }

  return (
    <Card title="🎞️ Monthly timelapse">
      {ready && withImages.length >= 2 && !url && !busy && (
        <div className="mb-3 rounded-2xl bg-gradient-to-r from-orange-100 to-rose-100 p-3 text-sm text-rose-800">
          🎉 {prettyMonth(month)} is wrapped up! Your timelapse is ready to be created.
        </div>
      )}
      <div className="flex items-center gap-2">
        <select
          value={month}
          onChange={(e) => onMonth(e.target.value)}
          className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          {months.map((m) => (
            <option key={m} value={m}>
              {prettyMonth(m)}
            </option>
          ))}
        </select>
        <span className="text-xs text-slate-500">{withImages.length} photos</span>
      </div>

      <div className="mt-3 flex justify-center">
        <div
          className="relative w-full max-w-[280px] overflow-hidden rounded-2xl bg-slate-900"
          style={{ aspectRatio: `${W}/${H}` }}
        >
          <canvas ref={canvasRef} className={`absolute inset-0 h-full w-full ${url && !busy ? "hidden" : ""}`} />
          {url && !busy && (
            <video src={url} controls autoPlay loop muted playsInline className="absolute inset-0 h-full w-full object-cover" />
          )}
          {!url && !busy && (
            <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white/70">
              {withImages.length >= 2
                ? "Create a video of your month with the date on every frame."
                : "Take daily photos — the video needs at least 2 days."}
            </div>
          )}
          {busy && (
            <div className="absolute inset-x-0 top-0 h-1 bg-white/20">
              <div className="h-full bg-orange-400" style={{ width: `${progress * 100}%` }} />
            </div>
          )}
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        <Btn onClick={generate} disabled={busy || withImages.length < 2} className="flex-1">
          {busy ? `Rendering… ${Math.round(progress * 100)}%` : url ? "↻ Re-create" : "🎬 Create timelapse"}
        </Btn>
        {url && !busy && (
          <>
            <Btn variant="dark" onClick={download}>
              ⬇ Save
            </Btn>
            <Btn variant="soft" onClick={share}>
              ↗ Share
            </Btn>
          </>
        )}
      </div>
    </Card>
  );
}
