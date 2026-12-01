"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { api, Profile } from "@/lib/api";
import { AppCtx } from "./ui";
import Dashboard from "./Dashboard";
import BodyTracker from "./BodyTracker";
import FoodScanner from "./FoodScanner";
import Move from "./Move";

const Meditation = dynamic(() => import("./Meditation"), {
  ssr: false,
  loading: () => <div className="grid h-72 place-items-center text-slate-500">Preparing the temple…</div>,
});

const TABS = [
  { id: "home", label: "Home", icon: "🏠" },
  { id: "body", label: "Body", icon: "📸" },
  { id: "food", label: "Food", icon: "🍽️" },
  { id: "move", label: "Move", icon: "🏃" },
  { id: "zen", label: "Zen", icon: "🧘" },
];

export default function AppShell() {
  const [tab, setTab] = useState("home");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Profile>("/api/profile")
      .then(setProfile)
      .catch((e) => setError(e.message));
    const saved = window.localStorage.getItem("fitlens-tab");
    if (saved && TABS.some((t) => t.id === saved)) setTab(saved);
  }, []);

  const go = useCallback((t: string) => {
    setTab(t);
    window.localStorage.setItem("fitlens-tab", t);
    window.scrollTo({ top: 0 });
  }, []);
  const bump = useCallback(() => setRefreshKey((k) => k + 1), []);

  if (error) {
    return <div className="grid min-h-screen place-items-center p-6 text-rose-600">{error}</div>;
  }
  if (!profile) {
    return <div className="grid min-h-screen place-items-center text-slate-500">Loading FitLens…</div>;
  }

  return (
    <AppCtx.Provider value={{ profile, setProfile, refreshKey, bump, go }}>
      <div className="mx-auto min-h-screen w-full max-w-3xl pb-28">
        <header className="sticky top-0 z-30 border-b border-orange-100 bg-white/85 px-4 py-3 backdrop-blur">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 text-lg text-white shadow">
                ◉
              </span>
              <div>
                <h1 className="text-lg font-bold leading-none text-slate-900">FitLens</h1>
                <p className="text-[11px] text-slate-500">Track · Transform · Breathe</p>
              </div>
            </div>
            <div className="text-right text-xs text-slate-500">
              Hi, <span className="font-semibold text-slate-800">{profile.name}</span>
            </div>
          </div>
        </header>

        <main className="space-y-4 px-3 pt-4">
          {tab === "home" && <Dashboard />}
          {tab === "body" && <BodyTracker />}
          {tab === "food" && <FoodScanner />}
          {tab === "move" && <Move />}
          {tab === "zen" && <Meditation />}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto grid max-w-3xl grid-cols-5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => go(t.id)}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition ${
                tab === t.id ? "text-orange-600" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <span
                className={`grid h-8 w-12 place-items-center rounded-full text-xl transition ${
                  tab === t.id ? "bg-orange-100" : ""
                }`}
              >
                {t.icon}
              </span>
              {t.label}
            </button>
          ))}
        </div>
      </nav>
    </AppCtx.Provider>
  );
}
