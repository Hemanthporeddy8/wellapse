// Pose = joint angles in degrees.
// Limb angles are absolute, measured from "straight down", positive = toward screen-right
// (the direction the figure faces). Torso angle is measured from "straight up".
export type Pose = {
  t: number; // torso lean
  la: [number, number]; // far/left arm: upper, forearm
  ra: [number, number]; // near/right arm
  ll: [number, number]; // far/left leg: thigh, shin
  rl: [number, number]; // near/right leg
  lift?: number; // px off the ground (jumps)
};

const P = (
  t: number,
  la: [number, number],
  ra: [number, number],
  ll: [number, number],
  rl: [number, number],
  lift = 0,
): Pose => ({ t, la, ra, ll, rl, lift });

export type Exercise = {
  id: string;
  name: string;
  kind: "cardio" | "strength";
  emoji: string;
  met: number;
  view: "side" | "front";
  prop?: "dumbbell" | "barbell";
  pin: "feet" | "hands";
  pinX: number;
  period: number; // seconds per full loop
  poses: Pose[];
  muscles: string;
  tips: string[];
};

const STAND_SIDE = P(0, [3, 3], [3, 3], [0, 0], [0, 0]);
const PLANK = P(65, [0, 0], [0, 0], [-65, -65], [-65, -65]);

export const EXERCISES: Exercise[] = [
  {
    id: "jumping-jacks",
    name: "Jumping Jacks",
    kind: "cardio",
    emoji: "🤸",
    met: 8,
    view: "front",
    pin: "feet",
    pinX: 0,
    period: 1,
    poses: [
      P(0, [-8, -8], [8, 8], [-4, -4], [4, 4]),
      P(0, [-150, -165], [150, 165], [-22, -22], [22, 22], 14),
    ],
    muscles: "Full body · heart rate",
    tips: ["Land softly on the balls of your feet", "Keep your core tight", "Breathe steadily"],
  },
  {
    id: "high-knees",
    name: "High Knees",
    kind: "cardio",
    emoji: "🦵",
    met: 8,
    view: "side",
    pin: "feet",
    pinX: 0,
    period: 1.2,
    poses: [
      P(0, [50, 150], [-40, 40], [0, 0], [90, 5], 8),
      P(0, [3, 3], [3, 3], [0, 0], [0, 0]),
      P(0, [-40, 40], [50, 150], [90, 5], [0, 0], 8),
      P(0, [3, 3], [3, 3], [0, 0], [0, 0]),
    ],
    muscles: "Hip flexors · quads · cardio",
    tips: ["Drive knees to hip height", "Pump your arms", "Stay tall"],
  },
  {
    id: "running",
    name: "Running in Place",
    kind: "cardio",
    emoji: "🏃",
    met: 9.8,
    view: "side",
    pin: "feet",
    pinX: 0,
    period: 0.9,
    poses: [
      P(8, [-45, 45], [45, 140], [40, 5], [-30, -110], 10),
      P(8, [45, 140], [-45, 45], [-30, -110], [40, 5], 10),
    ],
    muscles: "Legs · lungs · glutes",
    tips: ["Lean slightly forward", "Relax your shoulders", "Quick light steps"],
  },
  {
    id: "burpees",
    name: "Burpees",
    kind: "cardio",
    emoji: "🔥",
    met: 10,
    view: "side",
    pin: "feet",
    pinX: -55,
    period: 4,
    poses: [
      STAND_SIDE,
      P(55, [10, 5], [10, 5], [100, -20], [100, -20]),
      PLANK,
      P(55, [10, 5], [10, 5], [100, -20], [100, -20]),
      P(0, [170, 178], [170, 178], [0, 0], [0, 0], 26),
    ],
    muscles: "Full body · max calorie burn",
    tips: ["Squat, plank, squat, jump", "Keep your back flat in the plank", "Land with soft knees"],
  },
  {
    id: "mountain-climbers",
    name: "Mountain Climbers",
    kind: "cardio",
    emoji: "⛰️",
    met: 8,
    view: "side",
    pin: "hands",
    pinX: 40,
    period: 0.9,
    poses: [
      P(65, [0, 0], [0, 0], [-65, -65], [50, -35]),
      P(65, [0, 0], [0, 0], [50, -35], [-65, -65]),
    ],
    muscles: "Core · shoulders · cardio",
    tips: ["Hands under shoulders", "Drive knees to chest", "Hips level"],
  },
  {
    id: "squat",
    name: "Bodyweight Squat",
    kind: "strength",
    emoji: "🏋️",
    met: 5,
    view: "side",
    pin: "feet",
    pinX: 0,
    period: 3.2,
    poses: [
      P(0, [88, 90], [88, 90], [0, 0], [0, 0]),
      P(38, [88, 90], [88, 90], [85, -30], [85, -30]),
    ],
    muscles: "Quads · glutes · hamstrings",
    tips: ["Chest up, knees track over toes", "Sit back like a chair", "Drive through your heels"],
  },
  {
    id: "pushup",
    name: "Push-ups",
    kind: "strength",
    emoji: "💪",
    met: 8,
    view: "side",
    pin: "hands",
    pinX: 45,
    period: 2.4,
    poses: [PLANK, P(82, [-70, 70], [-70, 70], [-82, -82], [-82, -82])],
    muscles: "Chest · triceps · shoulders",
    tips: ["Straight line from head to heels", "Elbows ~45° from body", "Lower with control"],
  },
  {
    id: "lunge",
    name: "Alternating Lunges",
    kind: "strength",
    emoji: "🚶",
    met: 4,
    view: "side",
    pin: "feet",
    pinX: 0,
    period: 5,
    poses: [
      STAND_SIDE,
      P(0, [3, 3], [3, 3], [80, -5], [-15, -80]),
      STAND_SIDE,
      P(0, [3, 3], [3, 3], [-15, -80], [80, -5]),
    ],
    muscles: "Quads · glutes · balance",
    tips: ["Back knee hovers above the floor", "Front knee stays over ankle", "Torso upright"],
  },
  {
    id: "shoulder-press",
    name: "Dumbbell Shoulder Press",
    kind: "strength",
    emoji: "🏋️‍♂️",
    met: 4,
    view: "side",
    prop: "dumbbell",
    pin: "feet",
    pinX: 0,
    period: 3,
    poses: [P(0, [20, 172], [20, 172], [0, 0], [0, 0]), P(0, [176, 180], [176, 180], [0, 0], [0, 0])],
    muscles: "Shoulders · triceps",
    tips: ["Brace your core", "Press straight overhead", "Don't arch your back"],
  },
  {
    id: "bicep-curl",
    name: "Dumbbell Bicep Curl",
    kind: "strength",
    emoji: "💪",
    met: 3.5,
    view: "side",
    prop: "dumbbell",
    pin: "feet",
    pinX: 0,
    period: 3,
    poses: [P(0, [4, 3], [4, 3], [0, 0], [0, 0]), P(0, [4, 152], [4, 152], [0, 0], [0, 0])],
    muscles: "Biceps · forearms",
    tips: ["Keep elbows pinned to your sides", "No swinging", "Squeeze at the top"],
  },
  {
    id: "lateral-raise",
    name: "Lateral Raise",
    kind: "strength",
    emoji: "🕊️",
    met: 3.5,
    view: "front",
    prop: "dumbbell",
    pin: "feet",
    pinX: 0,
    period: 3,
    poses: [
      P(0, [-8, -8], [8, 8], [-4, -4], [4, 4]),
      P(0, [-88, -92], [88, 92], [-4, -4], [4, 4]),
    ],
    muscles: "Side delts",
    tips: ["Lead with your elbows", "Stop at shoulder height", "Slow on the way down"],
  },
  {
    id: "deadlift",
    name: "Barbell Deadlift",
    kind: "strength",
    emoji: "🏗️",
    met: 6,
    view: "side",
    prop: "barbell",
    pin: "feet",
    pinX: 0,
    period: 3.6,
    poses: [P(0, [0, 0], [0, 0], [0, 0], [0, 0]), P(68, [0, 0], [0, 0], [22, -10], [22, -10])],
    muscles: "Hamstrings · glutes · back",
    tips: ["Hinge at the hips", "Neutral spine", "Bar stays close to your legs"],
  },
];

export const CARDIO = EXERCISES.filter((e) => e.kind === "cardio");
export const STRENGTH = EXERCISES.filter((e) => e.kind === "strength");

// --- forward kinematics for the 2D figure ---
const TORSO = 55;
const UA = 30;
const FA = 28;
const TH = 42;
const SH = 42;
export const GROUND_Y = 168;

const rad = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

export function blendPose(poses: Pose[], phase: number): Pose {
  const n = poses.length;
  const x = (((phase % 1) + 1) % 1) * n;
  const i = Math.floor(x);
  const a = poses[i % n];
  const b = poses[(i + 1) % n];
  const t = ease(x - i);
  const l2 = (p: [number, number], q: [number, number]): [number, number] => [
    lerp(p[0], q[0], t),
    lerp(p[1], q[1], t),
  ];
  return {
    t: lerp(a.t, b.t, t),
    la: l2(a.la, b.la),
    ra: l2(a.ra, b.ra),
    ll: l2(a.ll, b.ll),
    rl: l2(a.rl, b.rl),
    lift: lerp(a.lift ?? 0, b.lift ?? 0, t),
  };
}

export type XY = [number, number];
export type Skeleton = {
  hip: XY;
  shoulder: XY;
  head: XY;
  laE: XY;
  laH: XY;
  raE: XY;
  raH: XY;
  llK: XY;
  llA: XY;
  rlK: XY;
  rlA: XY;
};

export function solve(pose: Pose, pin: "feet" | "hands", pinX: number): Skeleton {
  const dirDown = (a: number): XY => [Math.sin(rad(a)), Math.cos(rad(a))];
  const hip: XY = [0, 0];
  const td: XY = [Math.sin(rad(pose.t)), -Math.cos(rad(pose.t))];
  const shoulder: XY = [hip[0] + td[0] * TORSO, hip[1] + td[1] * TORSO];
  const head: XY = [shoulder[0] + td[0] * 20, shoulder[1] + td[1] * 20];
  const chain = (o: XY, a1: number, l1: number, a2: number, l2: number): [XY, XY] => {
    const d1 = dirDown(a1);
    const m: XY = [o[0] + d1[0] * l1, o[1] + d1[1] * l1];
    const d2 = dirDown(a2);
    return [m, [m[0] + d2[0] * l2, m[1] + d2[1] * l2]];
  };
  const [laE, laH] = chain(shoulder, pose.la[0], UA, pose.la[1], FA);
  const [raE, raH] = chain(shoulder, pose.ra[0], UA, pose.ra[1], FA);
  const [llK, llA] = chain(hip, pose.ll[0], TH, pose.ll[1], SH);
  const [rlK, rlA] = chain(hip, pose.rl[0], TH, pose.rl[1], SH);

  const maxY = Math.max(llA[1], rlA[1], laH[1], raH[1]);
  const dy = GROUND_Y - (pose.lift ?? 0) - maxY;
  const pinPts = pin === "feet" ? [llA[0], rlA[0]] : [laH[0], raH[0]];
  const dx = pinX - (pinPts[0] + pinPts[1]) / 2;
  const mv = (p: XY): XY => [p[0] + dx, p[1] + dy];
  return {
    hip: mv(hip),
    shoulder: mv(shoulder),
    head: mv(head),
    laE: mv(laE),
    laH: mv(laH),
    raE: mv(raE),
    raH: mv(raH),
    llK: mv(llK),
    llA: mv(llA),
    rlK: mv(rlK),
    rlA: mv(rlA),
  };
}

/** Steps for walking: stride ≈ 0.415 × height. */
export function strideM(heightCm: number) {
  return (heightCm * 0.415) / 100;
}

/** Walking energy (kcal), net-ish estimate from weight (kg) and distance (km). */
export function walkCalories(weightKg: number, distanceM: number) {
  // ~0.57 kcal per kg per km walked
  return weightKg * (distanceM / 1000) * 0.57;
}

export function metCalories(met: number, weightKg: number, seconds: number) {
  return (met * weightKg * seconds) / 3600;
}
