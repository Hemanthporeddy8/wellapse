"use client";

import { useEffect, useRef, useState } from "react";
import { blendPose, Exercise, GROUND_Y, Skeleton, solve } from "@/lib/exercises";

export default function ExerciseFigure({
  exercise,
  playing = true,
  speed = 1,
  className = "",
}: {
  exercise: Exercise;
  playing?: boolean;
  speed?: number;
  className?: string;
}) {
  const [sk, setSk] = useState<Skeleton>(() =>
    solve(blendPose(exercise.poses, 0), exercise.pin, exercise.pinX),
  );
  const phase = useRef(0);

  useEffect(() => {
    phase.current = 0;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (playing) phase.current += (dt * speed) / exercise.period;
      setSk(solve(blendPose(exercise.poses, phase.current), exercise.pin, exercise.pinX));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [exercise, playing, speed]);

  const line = (a: [number, number], b: [number, number], w: number, color: string, op = 1) => (
    <line
      x1={a[0]}
      y1={a[1]}
      x2={b[0]}
      y2={b[1]}
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      opacity={op}
    />
  );
  const front = exercise.view === "front";
  const footTo = (a: [number, number], dir: number): [number, number] =>
    front ? [a[0] + dir * 9, a[1] + 1] : [a[0] + 13, a[1] + 1];

  const propEl = () => {
    if (!exercise.prop) return null;
    if (exercise.prop === "barbell") {
      const c: [number, number] = [(sk.laH[0] + sk.raH[0]) / 2, (sk.laH[1] + sk.raH[1]) / 2];
      return (
        <g>
          <circle cx={c[0]} cy={c[1]} r={16} fill="#1f2937" />
          <circle cx={c[0]} cy={c[1]} r={9} fill="#374151" />
          <circle cx={c[0]} cy={c[1]} r={3} fill="#9ca3af" />
        </g>
      );
    }
    return (
      <g fill="#1f2937">
        {front ? (
          <>
            <rect x={sk.laH[0] - 9} y={sk.laH[1] - 4} width={18} height={8} rx={3} />
            <rect x={sk.raH[0] - 9} y={sk.raH[1] - 4} width={18} height={8} rx={3} />
          </>
        ) : (
          <>
            <circle cx={sk.laH[0]} cy={sk.laH[1]} r={7} />
            <circle cx={sk.raH[0]} cy={sk.raH[1]} r={7} />
          </>
        )}
      </g>
    );
  };

  const FAR = "#fb923c";
  const NEAR = "#f97316";
  const BODY = "#ea580c";
  const LEG_FAR = "#475569";
  const LEG_NEAR = "#334155";

  return (
    <svg viewBox="-115 -10 230 190" className={className} role="img" aria-label={exercise.name}>
      <defs>
        <radialGradient id="fig-bg" cx="50%" cy="40%" r="75%">
          <stop offset="0%" stopColor="#fff7ed" />
          <stop offset="100%" stopColor="#fed7aa" />
        </radialGradient>
      </defs>
      <rect x="-115" y="-10" width="230" height="190" fill="url(#fig-bg)" rx="14" />
      <ellipse cx={(sk.llA[0] + sk.rlA[0]) / 2} cy={GROUND_Y + 4} rx={46} ry={5} fill="#7c2d12" opacity={0.18} />
      <line x1="-105" y1={GROUND_Y + 4} x2="105" y2={GROUND_Y + 4} stroke="#9a3412" strokeWidth={2} opacity={0.35} />
      {/* far limbs */}
      {line(sk.hip, sk.llK, 9, LEG_FAR)}
      {line(sk.llK, sk.llA, 8, LEG_FAR)}
      {line(sk.llA, footTo(sk.llA, -1), 6, "#1e293b")}
      {line(sk.shoulder, sk.laE, 7, FAR)}
      {line(sk.laE, sk.laH, 6, "#fdba74")}
      {/* torso */}
      {line(sk.hip, sk.shoulder, 16, BODY)}
      <circle cx={sk.head[0]} cy={sk.head[1]} r={12} fill="#fdba74" stroke="#9a3412" strokeWidth={1.5} />
      <circle
        cx={sk.head[0] + (front ? 0 : 4)}
        cy={sk.head[1] - 1}
        r={1.8}
        fill="#7c2d12"
      />
      {/* near limbs */}
      {line(sk.hip, sk.rlK, 10, LEG_NEAR)}
      {line(sk.rlK, sk.rlA, 9, LEG_NEAR)}
      {line(sk.rlA, footTo(sk.rlA, 1), 7, "#0f172a")}
      {line(sk.shoulder, sk.raE, 8, NEAR)}
      {line(sk.raE, sk.raH, 7, "#fdba74")}
      {propEl()}
      <circle cx={sk.laH[0]} cy={sk.laH[1]} r={4} fill="#fdba74" />
      <circle cx={sk.raH[0]} cy={sk.raH[1]} r={4.5} fill="#fdba74" />
    </svg>
  );
}
