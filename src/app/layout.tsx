import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "FitLens — body progress, food scanner, workouts & meditation",
  description:
    "Daily body photo reports, monthly timelapse, cartoon food scanner, walking & workout tracker, and a 3D temple yoga meditation.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f97316",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gradient-to-b from-orange-50 via-white to-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
