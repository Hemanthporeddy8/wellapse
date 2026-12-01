"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, FoodLog, post } from "@/lib/api";
import { FILTERS, Food, FOODS, STICKERS } from "@/lib/foods";
import { todayStr } from "@/lib/date";
import { fileToDataUrl, loadImage, resizeToJpeg } from "@/lib/imageTools";
import { Btn, Card, Field, inputCls, Toast, useApp } from "./ui";

const CW = 720;
const CH = 900;

type Sticker = { id: number; emoji: string; x: number; y: number; size: number; rot: number };
type Item = { food: Food; qty: number };

function Cam({ onShot, onCancel }: { onShot: (d: string) => void; onCancel: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1440 } }, audio: false })
      .then((s) => {
        if (off) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        if (ref.current) {
          ref.current.srcObject = s;
          ref.current.play().catch(() => {});
        }
      })
      .catch(() => setErr("Camera unavailable — upload a photo instead."));
    return () => {
      off = true;
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  async function snap() {
    const v = ref.current;
    if (!v?.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    onShot(await resizeToJpeg(c.toDataURL("image/jpeg", 0.92), CW, CH, 0.9));
  }
  return (
    <div className="space-y-3">
      <div className="relative mx-auto w-full max-w-[340px] overflow-hidden rounded-3xl bg-black" style={{ aspectRatio: `${CW}/${CH}` }}>
        <video ref={ref} playsInline muted className="absolute inset-0 h-full w-full object-cover" />
        <div className="pointer-events-none absolute inset-6 rounded-3xl border-2 border-dashed border-white/60" />
        {err && <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white">{err}</div>}
      </div>
      <div className="flex justify-center gap-2">
        <Btn onClick={snap} disabled={!!err}>
          📷 Snap food
        </Btn>
        <Btn variant="danger" onClick={onCancel}>
          Cancel
        </Btn>
      </div>
    </div>
  );
}

function burst(ctx: CanvasRenderingContext2D, cx: number, cy: number, r1: number, r2: number, n: number) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1;
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export default function FoodScanner() {
  const { bump, refreshKey } = useApp();
  const today = todayStr();
  const [stage, setStage] = useState<"idle" | "camera" | "edit">("idle");
  const [photo, setPhoto] = useState<string | null>(null);
  const [baseImg, setBaseImg] = useState<HTMLImageElement | null>(null);
  const [filter, setFilter] = useState("none");
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [caption, setCaption] = useState("Yum! 😋");
  const [comic, setComic] = useState(true);
  const [badge, setBadge] = useState(true);
  const [items, setItems] = useState<Item[]>([]);
  const [meal, setMeal] = useState("lunch");
  const [query, setQuery] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanMsg, setScanMsg] = useState<string | null>(null);
  const [logs, setLogs] = useState<FoodLog[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [custom, setCustom] = useState({ name: "", kcal: "" });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const idRef = useRef(1);
  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);

  const total = useMemo(
    () => Math.round(items.reduce((s, i) => s + i.food.kcal * i.qty, 0)),
    [items],
  );
  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2400);
  };

  const loadLogs = useCallback(async () => {
    setLogs(await api<FoodLog[]>(`/api/food?date=${today}`));
  }, [today]);
  useEffect(() => {
    loadLogs().catch(() => {});
  }, [loadLogs, refreshKey]);

  const draw = useCallback(
    (canvas: HTMLCanvasElement, forExport: boolean) => {
      canvas.width = CW;
      canvas.height = CH;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#111";
      ctx.fillRect(0, 0, CW, CH);
      if (baseImg) {
        ctx.save();
        const f = FILTERS.find((x) => x.id === filter)?.css ?? "none";
        if ("filter" in ctx) ctx.filter = f;
        ctx.drawImage(baseImg, 0, 0, CW, CH);
        ctx.restore();
      }
      if (comic) {
        // halftone dots in corners + thick comic border
        ctx.save();
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        for (let y = 0; y < 170; y += 16) {
          for (let x = 0; x < 170 - y; x += 16) {
            ctx.beginPath();
            ctx.arc(x + 10, y + 10, 5 - (x + y) / 60, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
        ctx.lineWidth = 16;
        ctx.strokeStyle = "#111";
        ctx.strokeRect(8, 8, CW - 16, CH - 16);
        ctx.lineWidth = 6;
        ctx.strokeStyle = "#fff";
        ctx.strokeRect(22, 22, CW - 44, CH - 44);
      }
      if (caption.trim()) {
        ctx.save();
        ctx.font = "800 44px system-ui, 'Segoe UI Emoji', sans-serif";
        const w = Math.min(CW - 120, ctx.measureText(caption).width + 60);
        const x = (CW - w) / 2;
        const y = 56;
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = "#111";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(x, y, w, 84, 28);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(CW / 2 - 18, y + 82);
        ctx.lineTo(CW / 2 - 40, y + 118);
        ctx.lineTo(CW / 2 + 8, y + 82);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#111";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(caption, CW / 2, y + 44, w - 40);
        ctx.restore();
      }
      if (badge && total > 0) {
        ctx.save();
        ctx.translate(130, CH - 150);
        ctx.rotate(-0.12);
        burst(ctx, 0, 0, 108, 80, 14);
        ctx.fillStyle = "#ffd60a";
        ctx.strokeStyle = "#111";
        ctx.lineWidth = 6;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#111";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "900 56px system-ui, sans-serif";
        ctx.fillText(String(total), 0, -10);
        ctx.font = "800 26px system-ui, sans-serif";
        ctx.fillText("KCAL 🔥", 0, 34);
        ctx.restore();
      }
      stickers.forEach((s) => {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.font = `${s.size}px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = 10;
        ctx.fillText(s.emoji, 0, 0);
        ctx.shadowBlur = 0;
        if (!forExport && s.id === sel) {
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 3;
          ctx.setLineDash([10, 8]);
          ctx.strokeRect(-s.size * 0.6, -s.size * 0.6, s.size * 1.2, s.size * 1.2);
        }
        ctx.restore();
      });
    },
    [baseImg, filter, comic, caption, badge, total, stickers, sel],
  );

  useEffect(() => {
    if (stage === "edit" && canvasRef.current) draw(canvasRef.current, false);
  }, [stage, draw]);

  async function loadPhoto(dataUrl: string) {
    setPhoto(dataUrl);
    setBaseImg(await loadImage(dataUrl));
    setStickers([]);
    setSel(null);
    setItems([]);
    setScanMsg(null);
    setFilter("pop");
    setStage("edit");
  }

  async function onFile(f?: File) {
    if (!f) return;
    try {
      loadPhoto(await resizeToJpeg(await fileToDataUrl(f), CW, CH, 0.9));
    } catch {
      flash("Could not read that image");
    }
  }

  function addSticker(emoji: string) {
    const id = idRef.current++;
    setStickers((s) => [
      ...s,
      { id, emoji, x: 140 + Math.random() * (CW - 280), y: 260 + Math.random() * (CH - 560), size: 130, rot: (Math.random() - 0.5) * 0.5 },
    ]);
    setSel(id);
  }
  const patchSel = (p: Partial<Sticker>) => setStickers((all) => all.map((s) => (s.id === sel ? { ...s, ...p } : s)));
  const selected = stickers.find((s) => s.id === sel);

  function toCanvas(e: React.PointerEvent) {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * CW, y: ((e.clientY - r.top) / r.height) * CH };
  }
  function down(e: React.PointerEvent) {
    const p = toCanvas(e);
    for (let i = stickers.length - 1; i >= 0; i--) {
      const s = stickers[i];
      if (Math.abs(p.x - s.x) < s.size * 0.6 && Math.abs(p.y - s.y) < s.size * 0.6) {
        drag.current = { id: s.id, dx: s.x - p.x, dy: s.y - p.y };
        setSel(s.id);
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        return;
      }
    }
    setSel(null);
  }
  function move(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    const p = toCanvas(e);
    setStickers((all) => all.map((s) => (s.id === d.id ? { ...s, x: p.x + d.dx, y: p.y + d.dy } : s)));
  }

  async function scan() {
    if (!photo) return;
    setScanning(true);
    setScanMsg(null);
    try {
      const small = await resizeToJpeg(photo, 512, 640, 0.8);
      const res = await post<{ mode: string; items: { name: string; emoji?: string; portion?: string; calories: number; protein: number; carbs: number; fat: number }[]; error?: string }>(
        "/api/food/analyze",
        { image: small },
      );
      if (res.mode === "ai" && res.items.length) {
        setItems(
          res.items.map((i) => ({
            qty: 1,
            food: { name: i.name, emoji: i.emoji || "🍽️", serving: i.portion || "as shown", kcal: i.calories, protein: i.protein, carbs: i.carbs, fat: i.fat },
          })),
        );
        setScanMsg("AI estimated these items from your photo. Adjust portions if needed.");
      } else if (res.mode === "ai") {
        setScanMsg("No food detected — pick items from the list below.");
      } else {
        setScanMsg(
          res.error ??
            "Automatic photo recognition needs an OPENAI_API_KEY on the server. Pick what's on your plate below — calories are calculated for you.",
        );
      }
    } catch {
      setScanMsg("Scan failed — pick items manually below.");
    } finally {
      setScanning(false);
    }
  }

  const addFood = (f: Food) =>
    setItems((arr) => {
      const i = arr.findIndex((x) => x.food.name === f.name);
      if (i >= 0) return arr.map((x, k) => (k === i ? { ...x, qty: x.qty + 1 } : x));
      return [...arr, { food: f, qty: 1 }];
    });
  const filtered = FOODS.filter((f) => f.name.toLowerCase().includes(query.toLowerCase())).slice(0, 18);

  async function logMeal() {
    if (!items.length) return;
    try {
      const thumb = photo ? await resizeToJpeg(photo, 240, 300, 0.6) : null;
      for (let i = 0; i < items.length; i++) {
        const { food, qty } = items[i];
        await post("/api/food", {
          date: today,
          meal,
          name: qty === 1 ? food.name : `${food.name} ×${qty}`,
          emoji: food.emoji,
          calories: food.kcal * qty,
          protein: food.protein * qty,
          carbs: food.carbs * qty,
          fat: food.fat * qty,
          image: i === 0 ? thumb : null,
        });
      }
      flash(`Logged ${total} kcal`);
      setItems([]);
      await loadLogs();
      bump();
    } catch (e) {
      flash(e instanceof Error ? e.message : "Could not log meal");
    }
  }

  async function exportBlob(): Promise<Blob | null> {
    const c = document.createElement("canvas");
    draw(c, true);
    return new Promise((r) => c.toBlob((b) => r(b), "image/jpeg", 0.92));
  }
  async function share() {
    const blob = await exportBlob();
    if (!blob) return;
    const file = new File([blob], "fitlens-meal.jpg", { type: "image/jpeg" });
    const text = `${caption} ${total ? `· ${total} kcal ` : ""}#FitLens #healthyeating`;
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({ files: [file], text, title: "My meal" });
        return;
      } catch {
        return;
      }
    }
    download(blob);
    try {
      await navigator.clipboard.writeText(text);
      flash("Saved image & copied caption — post it anywhere!");
    } catch {
      flash("Image saved — post it anywhere!");
    }
  }
  function download(b?: Blob | null) {
    const go = (blob: Blob) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "fitlens-meal.jpg";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    if (b) go(b);
    else exportBlob().then((x) => x && go(x));
  }

  async function removeLog(id: number) {
    await api(`/api/food?id=${id}`, { method: "DELETE" });
    await loadLogs();
    bump();
  }

  const todayTotal = logs.reduce((s, l) => s + l.calories, 0);

  return (
    <>
      <Toast msg={toast} />
      <Card title="🍽️ Food scanner & cartoon studio">
        {stage === "idle" && (
          <div className="space-y-3 text-center">
            <div className="text-6xl">🍕🐼📸</div>
            <p className="text-sm text-slate-600">
              Snap your meal, get calories, decorate it with cartoon stickers like Snapchat, then share it.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Btn onClick={() => setStage("camera")}>📷 Scan with camera</Btn>
              <Btn variant="ghost" onClick={() => fileRef.current?.click()}>
                🖼 Upload
              </Btn>
              <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />
            </div>
          </div>
        )}
        {stage === "camera" && <Cam onShot={loadPhoto} onCancel={() => setStage("idle")} />}
        {stage === "edit" && (
          <div className="space-y-4">
            <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-2xl shadow-lg ring-1 ring-slate-200">
              <canvas
                ref={canvasRef}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={() => (drag.current = null)}
                onPointerCancel={() => (drag.current = null)}
                className="block w-full touch-none"
                style={{ aspectRatio: `${CW}/${CH}` }}
              />
            </div>

            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600">Cartoon stickers (tap to add, drag to move)</p>
              <div className="flex gap-1 overflow-x-auto pb-2">
                {STICKERS.map((s) => (
                  <button key={s} onClick={() => addSticker(s)} className="shrink-0 rounded-xl bg-slate-100 px-2 py-1 text-2xl hover:bg-orange-100">
                    {s}
                  </button>
                ))}
              </div>
              {selected && (
                <div className="mt-1 flex flex-wrap items-center gap-2 rounded-2xl bg-orange-50 p-2 text-sm">
                  <span className="text-xl">{selected.emoji}</span>
                  <Btn variant="ghost" className="!px-3 !py-1" onClick={() => patchSel({ size: Math.min(400, selected.size + 20) })}>＋</Btn>
                  <Btn variant="ghost" className="!px-3 !py-1" onClick={() => patchSel({ size: Math.max(40, selected.size - 20) })}>－</Btn>
                  <Btn variant="ghost" className="!px-3 !py-1" onClick={() => patchSel({ rot: selected.rot - 0.2 })}>↺</Btn>
                  <Btn variant="ghost" className="!px-3 !py-1" onClick={() => patchSel({ rot: selected.rot + 0.2 })}>↻</Btn>
                  <Btn variant="danger" className="!px-3 !py-1" onClick={() => { setStickers((a) => a.filter((s) => s.id !== sel)); setSel(null); }}>
                    🗑
                  </Btn>
                </div>
              )}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${filter === f.id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-[1fr_auto_auto] items-end gap-2">
              <Field label="Speech bubble">
                <input className={inputCls} value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={40} />
              </Field>
              <button onClick={() => setComic(!comic)} className={`rounded-xl px-3 py-2 text-xs font-semibold ${comic ? "bg-slate-900 text-white" : "bg-slate-100"}`}>
                Comic
              </button>
              <button onClick={() => setBadge(!badge)} className={`rounded-xl px-3 py-2 text-xs font-semibold ${badge ? "bg-yellow-300 text-slate-900" : "bg-slate-100"}`}>
                kcal 💥
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <Btn onClick={share} className="flex-1">
                ↗ Share to social
              </Btn>
              <Btn variant="dark" onClick={() => download()}>
                ⬇ Save
              </Btn>
              <Btn variant="ghost" onClick={() => setStage("idle")}>
                New photo
              </Btn>
            </div>
          </div>
        )}
      </Card>

      {stage === "edit" && (
        <Card title="🔥 Calories in this meal" action={<span className="text-lg font-extrabold text-orange-600">{total} kcal</span>}>
          <Btn variant="soft" onClick={scan} disabled={scanning} className="w-full">
            {scanning ? "Scanning…" : "✨ Scan food in photo"}
          </Btn>
          {scanMsg && <p className="mt-2 rounded-xl bg-sky-50 p-3 text-xs text-sky-800">{scanMsg}</p>}

          {items.length > 0 && (
            <ul className="mt-3 space-y-2">
              {items.map((it, idx) => (
                <li key={it.food.name + idx} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-2">
                  <span className="text-2xl">{it.food.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{it.food.name}</div>
                    <div className="text-xs text-slate-500">
                      {it.food.serving} · P{Math.round(it.food.protein * it.qty)} C{Math.round(it.food.carbs * it.qty)} F{Math.round(it.food.fat * it.qty)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button className="h-7 w-7 rounded-full bg-white ring-1 ring-slate-300" onClick={() => setItems((a) => a.flatMap((x, k) => (k !== idx ? [x] : x.qty > 0.5 ? [{ ...x, qty: x.qty - 0.5 }] : [])))}>
                      −
                    </button>
                    <span className="w-8 text-center text-sm font-semibold">{it.qty}</span>
                    <button className="h-7 w-7 rounded-full bg-white ring-1 ring-slate-300" onClick={() => setItems((a) => a.map((x, k) => (k === idx ? { ...x, qty: x.qty + 0.5 } : x)))}>
                      +
                    </button>
                  </div>
                  <div className="w-14 text-right text-sm font-bold">{Math.round(it.food.kcal * it.qty)}</div>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3">
            <input className={inputCls} placeholder="Search food (pizza, rice, apple…)" value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className="mt-2 grid max-h-56 grid-cols-2 gap-2 overflow-y-auto">
              {filtered.map((f) => (
                <button key={f.name} onClick={() => addFood(f)} className="flex items-center gap-2 rounded-xl bg-white p-2 text-left ring-1 ring-slate-200 hover:bg-orange-50">
                  <span className="text-2xl">{f.emoji}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold">{f.name}</span>
                    <span className="block text-[11px] text-slate-500">
                      {f.kcal} kcal · {f.serving}
                    </span>
                  </span>
                </button>
              ))}
              {filtered.length === 0 && <p className="col-span-2 text-xs text-slate-500">No match — add it manually below.</p>}
            </div>
            <div className="mt-2 grid grid-cols-[1fr_90px_auto] gap-2">
              <input className={inputCls} placeholder="Custom food" value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} />
              <input className={inputCls} type="number" placeholder="kcal" value={custom.kcal} onChange={(e) => setCustom({ ...custom, kcal: e.target.value })} />
              <Btn
                variant="ghost"
                onClick={() => {
                  const k = Number(custom.kcal);
                  if (!custom.name.trim() || !(k >= 0)) return;
                  addFood({ name: custom.name.trim(), emoji: "🍴", serving: "1 serving", kcal: k, protein: 0, carbs: 0, fat: 0 });
                  setCustom({ name: "", kcal: "" });
                }}
              >
                Add
              </Btn>
            </div>
          </div>

          <div className="mt-3 flex gap-2">
            <select value={meal} onChange={(e) => setMeal(e.target.value)} className={`${inputCls} !w-auto`}>
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
              <option value="snack">Snack</option>
            </select>
            <Btn onClick={logMeal} disabled={!items.length} className="flex-1">
              ✓ Log {total} kcal
            </Btn>
          </div>
        </Card>
      )}

      <Card title="Today's meals" action={<span className="text-sm font-bold text-orange-600">{todayTotal} kcal</span>}>
        {logs.length === 0 ? (
          <p className="text-sm text-slate-500">Nothing logged yet. Scan your first meal!</p>
        ) : (
          <ul className="space-y-2">
            {logs.map((l) => (
              <li key={l.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-2">
                {l.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.image} alt="" className="h-12 w-10 rounded-lg object-cover" />
                ) : (
                  <span className="grid h-12 w-10 place-items-center text-2xl">{l.emoji ?? "🍽️"}</span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{l.name}</div>
                  <div className="text-xs capitalize text-slate-500">
                    {l.meal} · P{Math.round(l.protein)} C{Math.round(l.carbs)} F{Math.round(l.fat)}
                  </div>
                </div>
                <div className="text-sm font-bold">{l.calories}</div>
                <button onClick={() => removeLog(l.id)} className="text-slate-400 hover:text-rose-500" aria-label="Delete">
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
