"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Joint, JOINTS, V3, YogaPose } from "@/lib/yoga";

export type Theme = "dawn" | "day" | "dusk" | "night";

type ThemeCfg = {
  top: string;
  horizon: string;
  fog: string;
  hemiSky: string;
  hemiGround: string;
  hemiInt: number;
  sun: string;
  sunInt: number;
  sunPos: [number, number, number];
  glow: number;
  lamp: number;
  stars: number;
  orb: string;
  orbPos: [number, number, number];
  orbR: number;
  fireflies: number;
};

export const THEMES: Record<Theme, ThemeCfg> = {
  dawn: {
    top: "#6f78b8",
    horizon: "#ffc3a0",
    fog: "#f1c3b0",
    hemiSky: "#ffd8c2",
    hemiGround: "#5d4a52",
    hemiInt: 0.9,
    sun: "#ffb98a",
    sunInt: 1.6,
    sunPos: [-10, 7, 10],
    glow: 1.2,
    lamp: 8,
    stars: 0.15,
    orb: "#ffd7a8",
    orbPos: [-70, 14, -70],
    orbR: 6,
    fireflies: 0.2,
  },
  day: {
    top: "#4f9be0",
    horizon: "#dcefff",
    fog: "#cfe5f5",
    hemiSky: "#ffffff",
    hemiGround: "#6e7b5a",
    hemiInt: 1.25,
    sun: "#fff1d6",
    sunInt: 2.6,
    sunPos: [8, 16, 10],
    glow: 0.3,
    lamp: 0,
    stars: 0,
    orb: "#fff7cf",
    orbPos: [35, 70, -70],
    orbR: 5,
    fireflies: 0,
  },
  dusk: {
    top: "#3a2d70",
    horizon: "#ff9466",
    fog: "#c97c6e",
    hemiSky: "#ffb18a",
    hemiGround: "#3b2d3d",
    hemiInt: 0.75,
    sun: "#ff9a5a",
    sunInt: 1.4,
    sunPos: [12, 5, 10],
    glow: 2.2,
    lamp: 25,
    stars: 0.5,
    orb: "#ff8a58",
    orbPos: [70, 10, -70],
    orbR: 7,
    fireflies: 0.7,
  },
  night: {
    top: "#050a22",
    horizon: "#1d2b58",
    fog: "#111a3c",
    hemiSky: "#6b83c9",
    hemiGround: "#1a2230",
    hemiInt: 0.55,
    sun: "#8fb1ff",
    sunInt: 0.8,
    sunPos: [-10, 16, 8],
    glow: 3,
    lamp: 40,
    stars: 1,
    orb: "#f5f1e4",
    orbPos: [-40, 45, -70],
    orbR: 4,
    fireflies: 1,
  },
};

export function themeForHour(h: number): Theme {
  if (h >= 5 && h < 8) return "dawn";
  if (h >= 8 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "night";
}

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rad = (d: number) => (d * Math.PI) / 180;

export default function TempleScene({
  pose,
  theme,
  autoRotate,
  className = "",
}: {
  pose: YogaPose;
  theme: Theme;
  autoRotate: boolean;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef({ pose, theme, autoRotate });
  live.current = { pose, theme, autoRotate };

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      el.innerHTML =
        '<div style="color:#fff;padding:24px;text-align:center">3D is not supported on this device.</div>';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog("#cfe5f5", 22, 140);
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 400);
    camera.position.set(0.5, 1.7, 5.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.05, 0);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.minDistance = 2.8;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotateSpeed = 0.7;
    controls.update();

    // ---------- helpers ----------
    const M = (color: string, o: THREE.MeshStandardMaterialParameters = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });
    const world = new THREE.Group();
    scene.add(world);
    const add = (m: THREE.Object3D, x = 0, y = 0, z = 0, parent: THREE.Object3D = world) => {
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    };
    const box = (w: number, h: number, d: number, mat: THREE.Material, shadow = false) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.receiveShadow = true;
      m.castShadow = shadow;
      return m;
    };
    const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, seg = 20) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
      m.receiveShadow = true;
      m.castShadow = true;
      return m;
    };
    const roof = (halfW: number, halfD: number, h: number, mat: THREE.Material) => {
      const g = new THREE.ConeGeometry(1, h, 4, 1);
      g.rotateY(Math.PI / 4);
      const m = new THREE.Mesh(g, mat);
      m.scale.set(halfW / 0.7071, 1, halfD / 0.7071);
      m.castShadow = true;
      return m;
    };

    const stone = M("#b9b0a2", { roughness: 0.95 });
    const darkStone = M("#8d8579", { roughness: 0.95 });
    const red = M("#b3261e", { roughness: 0.6 });
    const gold = M("#e2b13c", { roughness: 0.3, metalness: 0.7, emissive: "#6b4a00", emissiveIntensity: 0.25 });
    const roofMat = M("#4a2a2a", { roughness: 0.7 });
    const wood = M("#6b4423");
    const glowMats: THREE.MeshStandardMaterial[] = [];
    const lamps: THREE.PointLight[] = [];

    // ---------- sky ----------
    const domeGeo = new THREE.SphereGeometry(180, 24, 16);
    const domeColors = new Float32Array(domeGeo.attributes.position.count * 3);
    domeGeo.setAttribute("color", new THREE.BufferAttribute(domeColors, 3));
    const dome = new THREE.Mesh(
      domeGeo,
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }),
    );
    scene.add(dome);

    const starPos = new Float32Array(500 * 3);
    const rs = rng(7);
    for (let i = 0; i < 500; i++) {
      const th = rs() * Math.PI * 2;
      const ph = Math.acos(0.05 + rs() * 0.95);
      starPos[i * 3] = 170 * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = 170 * Math.cos(ph);
      starPos[i * 3 + 2] = 170 * Math.sin(ph) * Math.sin(th);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: "#ffffff",
      size: 1.6,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 16),
      new THREE.MeshBasicMaterial({ color: "#fff", fog: false }),
    );
    scene.add(orb);

    // ---------- lights ----------
    const hemi = new THREE.HemisphereLight("#fff", "#444", 1);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight("#fff", 2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -7;
    sun.shadow.camera.right = 7;
    sun.shadow.camera.top = 7;
    sun.shadow.camera.bottom = -7;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 50;
    sun.shadow.bias = -0.0006;
    sun.target.position.set(0, 0.5, 0);
    scene.add(sun, sun.target);

    // ---------- ground & courtyard ----------
    const ground = new THREE.Mesh(new THREE.CircleGeometry(150, 48), M("#4a7550", { roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    world.add(ground);

    const PLATFORM_TOP = 0.3;
    const platform = cyl(4.2, 4.5, 0.3, stone, 56);
    platform.castShadow = false;
    add(platform, 0, 0.15, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.04, 8, 64), gold);
    ring.rotation.x = Math.PI / 2;
    add(ring, 0, PLATFORM_TOP + 0.01, 0);
    const mat = box(1.1, 0.03, 2.3, M("#2a8a8c", { roughness: 0.9 }));
    add(mat, 0, PLATFORM_TOP + 0.015, 0.15);
    const path = box(2.6, 0.06, 22, darkStone);
    add(path, 0, 0.03, 3.4);

    // ---------- main temple hall ----------
    const hz = -12;
    add(box(17, 0.8, 11, stone), 0, 0.4, hz);
    add(box(15.4, 0.5, 9.6, darkStone), 0, 1.05, hz);
    // steps
    add(box(5, 0.25, 1.2, stone), 0, 0.125, hz + 6.2);
    add(box(4.4, 0.25, 0.9, stone), 0, 0.375, hz + 5.7);
    const hallTop = 1.3;
    const colH = 3.5;
    for (let i = 0; i < 7; i++) {
      const x = -7.2 + i * 2.4;
      add(cyl(0.24, 0.27, colH, red, 16), x, hallTop + colH / 2, hz + 4.3);
      add(box(0.7, 0.2, 0.7, gold), x, hallTop + 0.1, hz + 4.3);
    }
    add(box(15.8, 0.3, 0.3, gold), 0, hallTop + colH + 0.1, hz + 4.3);
    add(box(15.4, colH, 0.35, M("#8a2b22")), 0, hallTop + colH / 2, hz - 4.6);
    add(box(0.35, colH, 9, M("#8a2b22")), -7.6, hallTop + colH / 2, hz);
    add(box(0.35, colH, 9, M("#8a2b22")), 7.6, hallTop + colH / 2, hz);
    add(box(16.8, 0.45, 10.8, red), 0, hallTop + colH + 0.35, hz);
    add(roof(8.9, 5.9, 2.6, roofMat), 0, hallTop + colH + 0.55 + 1.3, hz);
    add(box(6.2, 1.3, 4.2, M("#8a2b22")), 0, hallTop + colH + 0.55 + 2.0, hz);
    add(roof(4.0, 3.0, 2.2, roofMat), 0, hallTop + colH + 0.55 + 2.65 + 1.1, hz);
    add(cyl(0.05, 0.12, 1.4, gold, 8), 0, hallTop + colH + 0.55 + 2.65 + 2.2 + 0.6, hz);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), gold), 0, hallTop + colH + 0.55 + 2.65 + 2.2 + 1.3, hz);
    // roof ridge ornaments
    [-1, 1].forEach((s) => add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), gold), s * 7.9, hallTop + colH + 0.9, hz + 5.1));

    // golden Buddha inside
    const buddha = new THREE.Group();
    add(box(2.4, 0.5, 1.8, M("#7a4b2a")), 0, 0, 0, buddha);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 16), gold);
    body.scale.set(1, 1.1, 0.8);
    add(body, 0, 1.0, 0, buddha);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 14), gold), 0, 2.15, 0.02, buddha);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 8, 40), gold);
    add(halo, 0, 2.2, -0.35, buddha);
    buddha.position.set(0, hallTop + 0.25, hz - 2.8);
    buddha.traverse((o) => {
      (o as THREE.Mesh).castShadow = true;
    });
    world.add(buddha);
    const hallLight = new THREE.PointLight("#ffb55a", 30, 16, 1.6);
    hallLight.position.set(0, hallTop + 2.6, hz + 1);
    world.add(hallLight);

    // ---------- pagodas ----------
    const pagoda = (x: number, z: number, s: number) => {
      const g = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const w = (3.4 - i * 0.55) * 1;
        const y = 0.6 + i * 2.1;
        add(box(w, 1.5, w, i % 2 ? M("#8a2b22") : M("#a53a2e"), true), 0, y + 0.75, 0, g);
        add(roof(w * 0.95, w * 0.95, 1.0, roofMat), 0, y + 1.5 + 0.5, 0, g);
        const trim = box(w * 1.7, 0.12, w * 1.7, gold);
        add(trim, 0, y + 1.5 + 0.02, 0, g);
        if (i < 4) {
          const gm = M("#ffcf70", { emissive: "#ff9d2e", emissiveIntensity: 1 });
          glowMats.push(gm);
          add(box(w * 0.3, 0.55, 0.05, gm), 0, y + 0.75, w / 2 + 0.03, g);
        }
      }
      add(cyl(0.04, 0.09, 1.8, gold, 8), 0, 0.6 + 5 * 2.1 + 0.2, 0, g);
      add(box(4.4, 0.6, 4.4, stone), 0, 0.3, 0, g);
      g.scale.setScalar(s);
      g.position.set(x, 0, z);
      world.add(g);
    };
    pagoda(17, -9, 1.1);
    pagoda(-17, -10, 0.9);

    // ---------- torii gate ----------
    const gz = 14;
    [-2.4, 2.4].forEach((x) => add(cyl(0.22, 0.26, 4.4, red, 14), x, 2.2, gz));
    add(box(7.4, 0.38, 0.55, M("#222")), 0, 4.55, gz);
    add(box(6.2, 0.26, 0.4, red), 0, 3.7, gz);
    add(box(1.0, 0.7, 0.2, gold), 0, 4.1, gz);

    // ---------- stone lanterns ----------
    const lanternPos: [number, number][] = [
      [-2.2, 3.2], [2.2, 3.2], [-2.2, 7.6], [2.2, 7.6], [-2.2, 11.6], [2.2, 11.6],
    ];
    lanternPos.forEach(([x, z], i) => {
      const g = new THREE.Group();
      add(cyl(0.3, 0.36, 0.2, stone, 10), 0, 0.1, 0, g);
      add(cyl(0.1, 0.12, 0.8, stone, 10), 0, 0.6, 0, g);
      const gm = M("#ffcf70", { emissive: "#ff9d2e", emissiveIntensity: 1 });
      glowMats.push(gm);
      add(box(0.36, 0.36, 0.36, gm), 0, 1.2, 0, g);
      add(roof(0.34, 0.34, 0.34, darkStone), 0, 1.55, 0, g);
      g.position.set(x, 0, z);
      world.add(g);
      if (i % 2 === 0) {
        const l = new THREE.PointLight("#ffa84a", 0, 9, 1.8);
        l.position.set(x, 1.3, z);
        world.add(l);
        lamps.push(l);
      }
    });

    // ---------- lotus ponds ----------
    const petalGeo = new THREE.SphereGeometry(1, 8, 6);
    const petalMat = M("#f7a8c8", { roughness: 0.6, emissive: "#a04a6c", emissiveIntensity: 0.15 });
    const lotus = (x: number, z: number, s: number) => {
      const g = new THREE.Group();
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.5 * s, 0.02, 14), M("#2f7a4a"));
      add(pad, 0, 0.03, 0, g);
      for (let i = 0; i < 8; i++) {
        const p = new THREE.Mesh(petalGeo, petalMat);
        p.scale.set(0.09 * s, 0.03 * s, 0.24 * s);
        const holder = new THREE.Group();
        p.position.set(0, 0, 0.18 * s);
        holder.add(p);
        holder.rotation.set(-0.8, (i / 8) * Math.PI * 2, 0, "YXZ");
        holder.position.y = 0.08;
        g.add(holder);
      }
      g.position.set(x, 0.02, z);
      world.add(g);
    };
    [-9.5, 9.5].forEach((px, k) => {
      const pond = new THREE.Mesh(
        new THREE.CircleGeometry(3.6, 40),
        M("#2f7fa4", { roughness: 0.12, metalness: 0.35 }),
      );
      pond.rotation.x = -Math.PI / 2;
      add(pond, px, 0.02, 4);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.22, 6, 40), darkStone);
      rim.rotation.x = Math.PI / 2;
      add(rim, px, 0.1, 4);
      const r = rng(20 + k);
      for (let i = 0; i < 6; i++) {
        const a = r() * Math.PI * 2;
        const d = r() * 2.4;
        lotus(px + Math.cos(a) * d, 4 + Math.sin(a) * d, 0.8 + r() * 0.8);
      }
    });

    // ---------- trees ----------
    const r2 = rng(99);
    const trunkMat = M("#5a3a28");
    const blossom = [M("#f4a6c0", { roughness: 0.9 }), M("#f8c0d4", { roughness: 0.9 }), M("#e98fb0", { roughness: 0.9 })];
    const leaf = [M("#3f8a4f", { roughness: 0.9 }), M("#2f7a46", { roughness: 0.9 })];
    const canopyGeo = new THREE.IcosahedronGeometry(1, 1);
    let placed = 0;
    let attempts = 0;
    while (placed < 26 && attempts < 400) {
      attempts++;
      const a = r2() * Math.PI * 2;
      const d = 9 + r2() * 45;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d - 4;
      const inTemple = Math.abs(x) < 12 && z < -4 && z > -19;
      const inPagoda = (Math.abs(x) > 12 && Math.abs(x) < 22 && z < -3 && z > -16);
      const inPond = Math.abs(Math.abs(x) - 9.5) < 5 && Math.abs(z - 4) < 5;
      const onPath = Math.abs(x) < 4.5 && z > -4 && z < 17;
      if (inTemple || inPagoda || inPond || onPath) continue;
      placed++;
      const t = new THREE.Group();
      const h = 2.2 + r2() * 1.4;
      add(cyl(0.16, 0.26, h, trunkMat, 7), 0, h / 2, 0, t);
      const pink = r2() > 0.35;
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(canopyGeo, pink ? blossom[i % 3] : leaf[i % 2]);
        m.castShadow = false;
        const sc = 1.2 + r2() * 0.9;
        m.scale.set(sc, sc * 0.8, sc);
        m.position.set((r2() - 0.5) * 2, h + 0.5 + r2() * 0.9, (r2() - 0.5) * 2);
        t.add(m);
      }
      t.position.set(x, 0, z);
      world.add(t);
    }

    // distant mountains
    const mountMat = M("#5d7088", { roughness: 1 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3;
      const h = 30 + ((i * 37) % 25);
      const m = new THREE.Mesh(new THREE.ConeGeometry(26 + (i % 3) * 8, h, 6), mountMat);
      m.position.set(Math.cos(a) * 125, h / 2 - 1, Math.sin(a) * 125);
      world.add(m);
    }

    // ---------- falling petals & fireflies ----------
    const PCOUNT = 240;
    const petalPos = new Float32Array(PCOUNT * 3);
    const rp = rng(5);
    for (let i = 0; i < PCOUNT; i++) {
      petalPos[i * 3] = (rp() - 0.5) * 36;
      petalPos[i * 3 + 1] = rp() * 12;
      petalPos[i * 3 + 2] = (rp() - 0.5) * 36;
    }
    const petalPts = new THREE.Points(
      (() => {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(petalPos, 3));
        return g;
      })(),
      new THREE.PointsMaterial({ color: "#ffc2d8", size: 0.1, transparent: true, opacity: 0.9, depthWrite: false }),
    );
    scene.add(petalPts);

    const FCOUNT = 70;
    const ffPos = new Float32Array(FCOUNT * 3);
    const ffSeed = new Float32Array(FCOUNT);
    for (let i = 0; i < FCOUNT; i++) {
      ffPos[i * 3] = (rp() - 0.5) * 30;
      ffPos[i * 3 + 1] = 0.4 + rp() * 3;
      ffPos[i * 3 + 2] = (rp() - 0.5) * 30 + 2;
      ffSeed[i] = rp() * 100;
    }
    const ffBase = ffPos.slice();
    const ffMat = new THREE.PointsMaterial({
      color: "#ffe98a",
      size: 0.14,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ffPts = new THREE.Points(
      (() => {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(ffPos, 3));
        return g;
      })(),
      ffMat,
    );
    scene.add(ffPts);

    // ---------- the yogi ----------
    const skin = M("#e0ac84", { roughness: 0.7 });
    const shirt = M("#f2e6d0", { roughness: 0.8 });
    const pants = M("#e0782c", { roughness: 0.8 });
    const hair = M("#1c1412", { roughness: 0.6 });
    const dark = M("#150e0c");

    const yogi = new THREE.Group();
    world.add(yogi);
    const J = {} as Record<Joint, THREE.Group>;
    const mk = (name: Joint, parent: THREE.Object3D, x: number, y: number, z: number, order?: THREE.EulerOrder) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      if (order) g.rotation.order = order;
      parent.add(g);
      J[name] = g;
      return g;
    };
    const limb = (len: number, r: number, m: THREE.Material, parent: THREE.Object3D) => {
      const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 4, 10), m);
      mesh.position.y = -len / 2;
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const ball = (r: number, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };

    const pelvis = ball(0.15, pants, yogi);
    pelvis.scale.set(1.2, 0.85, 0.9);
    const torso = mk("torso", yogi, 0, 0, 0);
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.32, 4, 14), shirt);
    chest.position.y = 0.27;
    chest.scale.set(1, 1, 0.72);
    chest.castShadow = true;
    torso.add(chest);
    const head = mk("head", torso, 0, 0.58, 0);
    ball(0.04, skin, head, 0, 0.04, 0).scale.set(1, 1.4, 1);
    ball(0.105, skin, head, 0, 0.16, 0.005).scale.set(0.95, 1.08, 1);
    const hairM = ball(0.112, hair, head, 0, 0.18, -0.015);
    hairM.scale.set(0.98, 0.95, 1);
    ball(0.05, hair, head, 0, 0.3, -0.05);
    ball(0.012, dark, head, -0.04, 0.17, 0.098);
    ball(0.012, dark, head, 0.04, 0.17, 0.098);
    ball(0.014, skin, head, 0, 0.145, 0.108);

    (["L", "R"] as const).forEach((side) => {
      const s = side === "L" ? 1 : -1;
      const u = mk(`uArm${side}` as Joint, torso, 0.2 * s, 0.49, 0, "XZY");
      ball(0.062, shirt, u);
      limb(0.3, 0.05, shirt, u);
      const f = mk(`fArm${side}` as Joint, u, 0, -0.3, 0);
      limb(0.27, 0.042, skin, f);
      ball(0.048, skin, f, 0, -0.29, 0);

      const th = mk(`th${side}` as Joint, yogi, 0.09 * s, 0, 0, "XZY");
      limb(0.42, 0.078, pants, th);
      const sh = mk(`sh${side}` as Joint, th, 0, -0.42, 0);
      limb(0.42, 0.06, pants, sh);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.05, 0.21), skin);
      foot.position.set(0, -0.43, 0.05);
      foot.castShadow = true;
      sh.add(foot);
    });
    const cur = {} as Record<Joint, V3>;
    JOINTS.forEach((j) => (cur[j] = [0, 0, 0]));
    const box3 = new THREE.Box3();
    let yogiY = PLATFORM_TOP + 0.03 + 0.9;

    // ---------- theme ----------
    let appliedTheme: Theme | null = null;
    const tmpA = new THREE.Color();
    const tmpB = new THREE.Color();
    const applyTheme = (t: Theme) => {
      const c = THEMES[t];
      tmpA.set(c.top);
      tmpB.set(c.horizon);
      const pos = domeGeo.attributes.position;
      const col = domeGeo.attributes.color as THREE.BufferAttribute;
      const out = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i) / 180;
        const k = Math.pow(Math.min(1, Math.max(0, y)), 0.55);
        out.copy(tmpB).lerp(tmpA, k);
        col.setXYZ(i, out.r, out.g, out.b);
      }
      col.needsUpdate = true;
      (scene.fog as THREE.Fog).color.set(c.fog);
      hemi.color.set(c.hemiSky);
      hemi.groundColor.set(c.hemiGround);
      hemi.intensity = c.hemiInt;
      sun.color.set(c.sun);
      sun.intensity = c.sunInt;
      sun.position.set(...c.sunPos);
      glowMats.forEach((m) => (m.emissiveIntensity = c.glow));
      lamps.forEach((l) => (l.intensity = c.lamp));
      hallLight.intensity = 30 + c.lamp * 1.5;
      starMat.opacity = c.stars;
      (orb.material as THREE.MeshBasicMaterial).color.set(c.orb);
      orb.position.set(...c.orbPos);
      orb.scale.setScalar(c.orbR);
      ffMat.opacity = c.fireflies;
      appliedTheme = t;
    };

    // ---------- sizing ----------
    const resize = () => {
      const w = el.clientWidth || 600;
      const h = el.clientHeight || 400;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    // ---------- loop ----------
    const clock = new THREE.Clock();
    let raf = 0;
    let time = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(clock.getDelta(), 0.05);
      time += dt;
      const { pose: p, theme: th, autoRotate: ar } = live.current;
      if (appliedTheme !== th) applyTheme(th);

      const k = 1 - Math.exp(-dt * 2.0);
      JOINTS.forEach((j) => {
        const target = p.rot[j] ?? [0, 0, 0];
        const c = cur[j];
        c[0] += (target[0] - c[0]) * k;
        c[1] += (target[1] - c[1]) * k;
        c[2] += (target[2] - c[2]) * k;
        J[j].rotation.set(rad(c[0]), rad(c[1]), rad(c[2]));
      });

      // breathing (10s cycle)
      const b = Math.sin((time * Math.PI * 2) / 10);
      chest.scale.set(1 + b * 0.035, 1 + b * 0.012, 0.72 * (1 + b * 0.05));
      torso.position.y = b * 0.004;

      // keep the lowest point resting on the mat
      yogi.position.y = 0;
      yogi.updateMatrixWorld(true);
      box3.setFromObject(yogi, true);
      const targetY = PLATFORM_TOP + 0.03 - box3.min.y;
      yogiY += (targetY - yogiY) * Math.min(1, dt * 8);
      yogi.position.y = yogiY;

      // petals
      const pa = petalPts.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < PCOUNT; i++) {
        let y = petalPos[i * 3 + 1] - dt * (0.35 + (i % 5) * 0.05);
        if (y < 0) y = 12;
        petalPos[i * 3 + 1] = y;
        petalPos[i * 3] += Math.sin(time * 0.6 + i) * dt * 0.25;
        petalPos[i * 3 + 2] += Math.cos(time * 0.5 + i * 1.3) * dt * 0.2;
      }
      pa.needsUpdate = true;

      if (ffMat.opacity > 0.01) {
        const fa = ffPts.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < FCOUNT; i++) {
          const s = ffSeed[i];
          ffPos[i * 3] = ffBase[i * 3] + Math.sin(time * 0.5 + s) * 0.8;
          ffPos[i * 3 + 1] = ffBase[i * 3 + 1] + Math.sin(time * 0.8 + s * 2) * 0.4;
          ffPos[i * 3 + 2] = ffBase[i * 3 + 2] + Math.cos(time * 0.4 + s) * 0.8;
        }
        fa.needsUpdate = true;
        ffMat.size = 0.12 + Math.sin(time * 3) * 0.02;
      }

      controls.autoRotate = ar;
      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mt = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mt)) mt.forEach((x) => x.dispose());
        else if (mt) mt.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className={className} />;
}
