// Joint rotations (degrees [x, y, z]) for the 3D yogi.
// The model faces +z (toward the default camera); its LEFT side is +x.
//  - limbs hang along -y; +x rotation swings a hanging limb backwards, -x forwards
//  - +z rotation swings a hanging limb out to the model's left (+x)
export type Joint =
  | "torso"
  | "head"
  | "uArmL"
  | "fArmL"
  | "uArmR"
  | "fArmR"
  | "thL"
  | "shL"
  | "thR"
  | "shR";

export const JOINTS: Joint[] = [
  "torso",
  "head",
  "uArmL",
  "fArmL",
  "uArmR",
  "fArmR",
  "thL",
  "shL",
  "thR",
  "shR",
];

export type V3 = [number, number, number];

export type YogaPose = {
  id: string;
  name: string;
  sanskrit: string;
  hint: string;
  seconds: number;
  rot: Partial<Record<Joint, V3>>;
};

const swapLR: Record<Joint, Joint> = {
  torso: "torso",
  head: "head",
  uArmL: "uArmR",
  fArmL: "fArmR",
  uArmR: "uArmL",
  fArmR: "fArmL",
  thL: "thR",
  shL: "shR",
  thR: "thL",
  shR: "shL",
};

export function mirror(p: YogaPose, id: string, name: string): YogaPose {
  const rot: Partial<Record<Joint, V3>> = {};
  (Object.keys(p.rot) as Joint[]).forEach((j) => {
    const [x, y, z] = p.rot[j]!;
    rot[swapLR[j]] = [x, -y, -z];
  });
  return { ...p, id, name, rot };
}

const mountain: YogaPose = {
  id: "mountain",
  name: "Mountain Pose",
  sanskrit: "Tadasana",
  hint: "Stand tall, feet grounded. Breathe slowly through your nose.",
  seconds: 30,
  rot: { uArmL: [0, 0, 8], uArmR: [0, 0, -8] },
};

const salute: YogaPose = {
  id: "salute",
  name: "Upward Salute",
  sanskrit: "Urdhva Hastasana",
  hint: "Inhale and sweep your arms overhead. Lengthen through your spine.",
  seconds: 30,
  rot: { uArmL: [0, 0, 170], uArmR: [0, 0, -170], head: [-14, 0, 0], torso: [-5, 0, 0] },
};

const chair: YogaPose = {
  id: "chair",
  name: "Chair Pose",
  sanskrit: "Utkatasana",
  hint: "Sit back as if on a chair. Weight in your heels, arms reaching high.",
  seconds: 30,
  rot: {
    torso: [28, 0, 0],
    head: [-12, 0, 0],
    uArmL: [0, 0, 172],
    uArmR: [0, 0, -172],
    thL: [-78, 0, 3],
    thR: [-78, 0, -3],
    shL: [100, 0, 0],
    shR: [100, 0, 0],
  },
};

const fold: YogaPose = {
  id: "fold",
  name: "Standing Forward Fold",
  sanskrit: "Uttanasana",
  hint: "Hinge from the hips and let your head and arms hang heavy. Exhale and release.",
  seconds: 30,
  rot: {
    torso: [150, 0, 0],
    head: [20, 0, 0],
    uArmL: [-150, 0, 4],
    uArmR: [-150, 0, -4],
  },
};

const warriorLeft: YogaPose = {
  id: "warrior-l",
  name: "Warrior II (left)",
  sanskrit: "Virabhadrasana II",
  hint: "Bend your left knee over the ankle, arms reaching long, gaze over your fingertips.",
  seconds: 30,
  rot: {
    thL: [0, 0, 80],
    shL: [0, 0, -80],
    thR: [0, 0, -54],
    uArmL: [0, 0, 90],
    uArmR: [0, 0, -90],
    head: [0, 75, 0],
  },
};

const goddess: YogaPose = {
  id: "goddess",
  name: "Goddess Pose",
  sanskrit: "Utkata Konasana",
  hint: "Wide stance, knees tracking over toes, elbows bent like a cactus. Feel your strength.",
  seconds: 30,
  rot: {
    thL: [0, 0, 58],
    thR: [0, 0, -58],
    shL: [0, 0, -58],
    shR: [0, 0, 58],
    uArmL: [0, 0, 90],
    fArmL: [0, 0, 90],
    uArmR: [0, 0, -90],
    fArmR: [0, 0, -90],
  },
};

const treeLeft: YogaPose = {
  id: "tree-l",
  name: "Tree Pose (left leg lifted)",
  sanskrit: "Vrikshasana",
  hint: "Root through your standing foot. Press your palms overhead like branches.",
  seconds: 30,
  rot: {
    thL: [0, 0, 45],
    shL: [0, 0, -135],
    uArmL: [0, 0, 172],
    uArmR: [0, 0, -172],
  },
};

const seated: YogaPose = {
  id: "seated",
  name: "Easy Seat Meditation",
  sanskrit: "Sukhasana",
  hint: "Sit tall, hands resting on your knees. Close your eyes. Follow the breath.",
  seconds: 60,
  rot: {
    thL: [-90, 0, 40],
    thR: [-90, 0, -40],
    shL: [170, 0, 0],
    shR: [170, 0, 0],
    uArmL: [-32, 0, 16],
    uArmR: [-32, 0, -16],
    head: [6, 0, 0],
  },
};

export const SEQUENCE: YogaPose[] = [
  mountain,
  salute,
  chair,
  fold,
  mountain,
  warriorLeft,
  mirror(warriorLeft, "warrior-r", "Warrior II (right)"),
  goddess,
  treeLeft,
  mirror(treeLeft, "tree-r", "Tree Pose (right leg lifted)"),
  seated,
];

export const DAILY_INTENTIONS = [
  "I breathe in calm and breathe out tension.",
  "My body is strong and my mind is still.",
  "I am present in this moment.",
  "Every breath brings me back to myself.",
  "I move with patience and kindness.",
  "I release what I cannot control.",
  "Small steps every day create lasting change.",
];
