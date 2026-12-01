export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image"));
    img.src = src;
  });
}

export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Could not read file"));
    r.readAsDataURL(file);
  });
}

/** Center-crop to the given aspect ratio and downscale to a JPEG data URL. */
export async function resizeToJpeg(
  src: string,
  width: number,
  height: number,
  quality = 0.72,
  mirror = false,
): Promise<string> {
  const img = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const targetRatio = width / height;
  const ratio = img.width / img.height;
  let sw = img.width;
  let sh = img.height;
  if (ratio > targetRatio) sw = img.height * targetRatio;
  else sh = img.width / targetRatio;
  const sx = (img.width - sw) / 2;
  const sy = (img.height - sh) / 2;
  if (mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

const AW = 72;
const AH = 96;

function grayData(img: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = AW;
  c.height = AH;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, AW, AH);
  const d = ctx.getImageData(0, 0, AW, AH).data;
  const g = new Float32Array(AW * AH);
  for (let i = 0; i < g.length; i++) {
    g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  }
  return g;
}

export type Comparison = {
  changeScore: number; // 0-100 percent of pixels that visibly changed
  brightnessDelta: number; // -100..100
  heatmap: string; // data URL of change heat-map
};

/** Compare two body photos on-device: pixel change %, lighting delta, heat-map. */
export async function comparePhotos(prevSrc: string, curSrc: string): Promise<Comparison> {
  const [a, b] = await Promise.all([loadImage(prevSrc), loadImage(curSrc)]);
  const ga = grayData(a);
  const gb = grayData(b);
  const meanA = ga.reduce((s, v) => s + v, 0) / ga.length;
  const meanB = gb.reduce((s, v) => s + v, 0) / gb.length;
  // normalise lighting so we compare shape/texture instead of exposure
  const off = meanB - meanA;

  const out = document.createElement("canvas");
  out.width = AW;
  out.height = AH;
  const octx = out.getContext("2d")!;
  const img = octx.createImageData(AW, AH);
  let changed = 0;
  for (let i = 0; i < ga.length; i++) {
    const diff = Math.abs(gb[i] - off - ga[i]);
    const t = Math.min(1, diff / 80);
    if (diff > 28) changed++;
    img.data[i * 4] = 255 * t;
    img.data[i * 4 + 1] = 90 * (1 - t) + 40;
    img.data[i * 4 + 2] = 255 * (1 - t);
    img.data[i * 4 + 3] = 40 + 200 * t;
  }
  octx.putImageData(img, 0, 0);

  const big = document.createElement("canvas");
  big.width = 360;
  big.height = 480;
  const bctx = big.getContext("2d")!;
  bctx.imageSmoothingEnabled = true;
  bctx.drawImage(b, 0, 0, 360, 480);
  bctx.globalAlpha = 0.75;
  bctx.drawImage(out, 0, 0, 360, 480);

  return {
    changeScore: Math.round((changed / ga.length) * 1000) / 10,
    brightnessDelta: Math.round(((meanB - meanA) / 255) * 100),
    heatmap: big.toDataURL("image/jpeg", 0.7),
  };
}
