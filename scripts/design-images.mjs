// Makes the Design Studio photos. Run it on your PC; the site never calls Gemini.
//
//   node scripts/design-images.mjs generate            AI photo for every style that has none yet, then tint
//   node scripts/design-images.mjs generate suit/tuxedo   (re)generate just these styles, then tint
//   node scripts/design-images.mjs tint                re-tint all colours from the saved photos (free)
//   node scripts/design-images.mjs worn                "See it worn" photo for every style that has none yet
//   node scripts/design-images.mjs worn dress/wrap      (re)make just these
//   node scripts/design-images.mjs worn-masks [dress/wrap]  find the garment in worn photos (free, local model)
//   node scripts/design-images.mjs worn-tint [dress/wrap]   recolour worn photos into every colour (free)
//
// 1. generate: Gemini draws each style ONCE, in white fabric on a green screen, from the
//    style's `prompt` in data/design-catalog.json. Saved to design-assets/<garment>-<style>.jpg
//    (committed, so re-tinting never needs the API again).
// 2. tint: removes the green, then for every colour of the garment multiplies the white fabric
//    by the colour (keeping folds and shading) and saves public/designs/<garment>/<style>/<color>.jpg.
//    Lists the styles that have photos in data/design-photos.json (the site reads it).
// 3. worn: Gemini photographs a model wearing the style, in one colour, as described by the
//    style's `worn` entry (colour, model, outfit).
//    Saved to design-assets/worn/<garment>-<style>.jpg and public/designs/<garment>/<style>/worn.jpg.
// 4. worn-masks + worn-tint: recolour each worn photo into the garment's other colours, without
//    Gemini (see the "worn colours" section below).
//
// generate and worn need GEMINI_API_KEY in .env.local. Optional GEMINI_IMAGE_MODEL (default below).

import { readFile, writeFile, mkdir, access, rm } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_DIR = join(ROOT, "design-assets");
const OUT_DIR = join(ROOT, "public", "designs");
const MANIFEST = join(ROOT, "data", "design-photos.json");
const DEFAULT_MODEL = "gemini-3.1-flash-image";

// Output picture: same 5:8 shape as the studio preview, on the studio's cream background.
const OUT_W = 750;
const OUT_H = 1200;
const PADDING = 24; // small, so the garment fills the preview
const BACKGROUND = { r: 0xfd, g: 0xf8, b: 0xf0 };

const catalog = JSON.parse(await readFile(join(ROOT, "data", "design-catalog.json"), "utf8"));
const allStyles = catalog.garments.flatMap((g) => g.styles.map((s) => ({ garment: g, style: s })));
const key = ({ garment, style }) => `${garment.id}/${style.id}`;
const sourcePath = ({ garment, style }) => join(SOURCE_DIR, `${garment.id}-${style.id}.jpg`);
const wornSourcePath = ({ garment, style }) => join(SOURCE_DIR, "worn", `${garment.id}-${style.id}.jpg`);
const wornOutPath = ({ garment, style }) => join(OUT_DIR, garment.id, style.id, "worn.jpg");

const exists = (p) => access(p).then(() => true, () => false);

async function loadEnv() {
  const env = {};
  const text = await readFile(join(ROOT, ".env.local"), "utf8").catch(() => "");
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return { ...env, ...process.env };
}

// Fabric per garment, so the photo shows a believable weave and drape. `sheen` is how much
// light the fabric reflects in the tinted versions (silk shines, wool and cotton barely).
const FABRIC = {
  suit: { text: "fine worsted wool with a subtle twill weave", sheen: 0.1 },
  dress: { text: "smooth crepe with a soft natural drape", sheen: 0.14 },
  "ao-dai": { text: "lustrous silk with a gentle sheen and fluid drape", sheen: 0.3 },
  shirt: { text: "crisp cotton poplin", sheen: 0.06 },
};

function buildPrompt(garment, style) {
  return [
    `Photorealistic high-end fashion e-commerce photograph of ${style.prompt}.`,
    `The fabric is ${FABRIC[garment.id].text}, plain white with no pattern or print (black items mentioned above stay black).`,
    "Shown on an invisible ghost mannequin: no person, no head, no hands, no hanger.",
    "Straight front view, the whole garment fully visible from top to bottom and centred, with empty margin on every side.",
    "Shot on a medium-format camera with an 85mm lens: soft key light from the upper left with gentle fill, so natural folds, drape, seams and fine stitching cast subtle realistic shadows and the weave texture is visible up close.",
    "A real photograph of real cloth, not a 3D render, not an illustration.",
    "Background: one flat solid chroma-key green (#00B140) from edge to edge, no gradient, no floor, no shadow.",
    "No clothing labels or tags, no text, no logo, no watermark, no other objects.",
  ].join(" ");
}

function buildWornPrompt(garment, style) {
  const { model, outfit } = style.worn;
  return [
    `Photorealistic full-length fashion catalogue photograph of ${model} wearing ${outfit}.`,
    `The garment's fabric is ${FABRIC[garment.id].text}, with realistic drape, folds and sheen, and is plain with no embroidery, print or pattern unless described above.`,
    "A natural, relaxed, elegant standing pose facing the camera, body turned very slightly, arms relaxed by the sides, a gentle natural smile.",
    "The whole figure is visible from head to toe and centred, with empty margin above the head and below the feet.",
    "Soft diffused studio light from the left with gentle fill.",
    "The background is one seamless very light warm cream backdrop (#FDF8F0) that fills the entire frame edge to edge and curves smoothly into the floor, with only a soft shadow at the feet: no visible room, window, wall, floor texture or backdrop edges.",
    "No props, nothing held in the hands, no bag.",
    "Shot on a full-frame camera with an 85mm lens. A real photograph, not a 3D render or illustration. No text, no logo, no watermark.",
  ].join(" ");
}

// ------------------------------------------------------------------ generate

/** Asks Gemini for one 2K image and returns it as a Buffer. */
async function requestImage(prompt, env) {
  const model = env.GEMINI_IMAGE_MODEL || DEFAULT_MODEL;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
          imageConfig: { aspectRatio: "2:3", imageSize: "2K" },
        },
      }),
    }
  );

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = body.error?.message ?? `HTTP ${res.status}`;
    if (res.status === 429) {
      throw new Error(
        `Gemini quota exceeded (429). Image output usually needs a paid (billing-enabled) key.\n  ${msg}`
      );
    }
    throw new Error(`Gemini returned ${res.status}: ${msg}`);
  }

  const parts = body.candidates?.[0]?.content?.parts ?? [];
  const image = parts.find((p) => p.inlineData?.data);
  if (!image) {
    const text = parts.map((p) => p.text).filter(Boolean).join(" ");
    throw new Error(`No image in the reply${text ? `: ${text.slice(0, 200)}` : ""}`);
  }

  return Buffer.from(image.inlineData.data, "base64");
}

// High-quality JPEG with full colour detail (4:4:4), so the green edges key cleanly.
const saveSource = (buffer, file) =>
  mkdir(dirname(file), { recursive: true }).then(() =>
    sharp(buffer).jpeg({ quality: 92, chromaSubsampling: "4:4:4", mozjpeg: true }).toFile(file)
  );

async function generateOne(item, env) {
  await saveSource(await requestImage(buildPrompt(item.garment, item.style), env), sourcePath(item));
}

async function generateWorn(item, env) {
  await saveSource(await requestImage(buildWornPrompt(item.garment, item.style), env), wornSourcePath(item));
  await mkdir(dirname(wornOutPath(item)), { recursive: true });
  // Same 5:8 shape as the mannequin pictures; trims a little off the sides of the 2:3 photo.
  await sharp(wornSourcePath(item))
    .resize({ width: OUT_W, height: OUT_H, fit: "cover" })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(wornOutPath(item));
}

// ------------------------------------------------------------------ tint

/** Green screen → transparent; returns a tight RGBA cut-out plus each pixel's brightness. */
async function cutOut(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  let minX = width, minY = height, maxX = -1, maxY = -1;

  for (let i = 0; i < width * height; i++) {
    const o = i * 4;
    const r = data[o], g = data[o + 1], b = data[o + 2];
    const spill = g - Math.max(r, b); // how much greener than grey this pixel is
    const alpha = spill <= 25 ? 1 : spill >= 70 ? 0 : 1 - (spill - 25) / 45;
    if (spill > 0) data[o + 1] = Math.max(r, b); // remove the green fringe
    data[o + 3] = Math.round(alpha * 255);
    if (alpha > 0.5) {
      const x = i % width, y = (i / width) | 0;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) throw new Error(`${file}: nothing left after removing the green background`);

  const cut = await sharp(data, { raw: { width, height, channels: 4 } })
    .extract({ left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 })
    .resize({ width: OUT_W - PADDING * 2, height: OUT_H - PADDING * 2, fit: "inside" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Brightness of each pixel, scaled so the brightest fabric (98th percentile) counts as white.
  const px = cut.info.width * cut.info.height;
  const lum = new Float32Array(px);
  const fabric = [];
  for (let i = 0; i < px; i++) {
    const o = i * 4;
    lum[i] = (0.299 * cut.data[o] + 0.587 * cut.data[o + 1] + 0.114 * cut.data[o + 2]) / 255;
    if (cut.data[o + 3] > 240) fabric.push(lum[i]);
  }
  fabric.sort((a, b) => a - b);
  const white = fabric[Math.floor(fabric.length * 0.98)] || 1;
  for (let i = 0; i < px; i++) lum[i] = Math.min(1, lum[i] / white);

  return { ...cut, lum };
}

function toRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

async function tintStyle(item) {
  const { data, info, lum } = await cutOut(sourcePath(item));
  const dir = join(OUT_DIR, item.garment.id, item.style.id);
  await mkdir(dir, { recursive: true });

  for (const color of item.garment.colors) {
    const [cr, cg, cb] = toRgb(color.hex);
    // Very dark colours would flatten to black under a plain multiply, so lift their
    // highlights a little to keep the folds visible.
    const lift = Math.max(0, 0.22 - (0.299 * cr + 0.587 * cg + 0.114 * cb) / 255) * 0.5;
    const sheen = FABRIC[item.garment.id].sheen;
    const out = Buffer.alloc(data.length);
    for (let i = 0; i < lum.length; i++) {
      const o = i * 4;
      // Deepen the folds a little: white cloth photographs with softer shadows than coloured cloth.
      const l = Math.pow(lum[i], 1.25);
      // Light catching the top of a fold: blend toward white on the brightest parts only.
      const spec = lum[i] > 0.88 ? ((lum[i] - 0.88) / 0.12) * sheen : 0;
      const shine = lift * l * l * 255;
      const px = [cr, cg, cb].map((c) => Math.min(255, c * l + shine));
      out[o] = px[0] + (255 - px[0]) * spec;
      out[o + 1] = px[1] + (255 - px[1]) * spec;
      out[o + 2] = px[2] + (255 - px[2]) * spec;
      out[o + 3] = data[o + 3];
    }
    const garmentLayer = await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
    await sharp({ create: { width: OUT_W, height: OUT_H, channels: 3, background: BACKGROUND } })
      .composite([{ input: garmentLayer, gravity: "center" }])
      .jpeg({ quality: 84, mozjpeg: true })
      .toFile(join(dir, `${color.id}.jpg`));
  }
}

async function tintAll() {
  const done = [];
  for (const item of allStyles) {
    if (!(await exists(sourcePath(item)))) continue;
    await tintStyle(item);
    done.push(key(item));
    console.log(`  tinted ${key(item)} → ${item.garment.colors.length} colours`);
  }
  await writeManifest();
}

/**
 * data/design-photos.json: which styles have tinted photos, which have a worn photo, and which
 * colours each worn photo has been recoloured into.
 */
async function writeManifest() {
  const styles = [];
  const worn = [];
  const wornColors = {};
  for (const item of allStyles) {
    if (await exists(join(OUT_DIR, item.garment.id, item.style.id, `${item.garment.colors[0].id}.jpg`))) {
      styles.push(key(item));
    }
    if (await exists(wornOutPath(item))) worn.push(key(item));
    const colors = [];
    for (const color of item.garment.colors) {
      if (await exists(wornColorPath(item, color))) colors.push(color.id);
    }
    if (colors.length) wornColors[key(item)] = colors;
  }
  await writeFile(MANIFEST, JSON.stringify({ styles, worn, wornColors }, null, 2) + "\n");
  console.log(
    `${styles.length}/${allStyles.length} styles have photos, ${worn.length} have a worn photo, ` +
      `${Object.keys(wornColors).length} have it in more colours (data/design-photos.json).`
  );
}

// ------------------------------------------------------------------ worn colours
//
// worn-masks: a clothing-segmentation model (Xenova/segformer_b2_clothes, runs on this PC, free)
//   finds the garment in each worn photo. The outline is then trimmed to the pixels that are the
//   garment's own colour (so a suit's shirt and tie, or an ao dai's white trousers, stay as they
//   are) and kept off skin and hair. Saved to design-assets/worn-masks/<garment>-<style>.png
//   (white = garment), committed, so this only runs again for a new or redone worn photo.
//   Needs the model's library, which isn't a project dependency:
//     npm install --no-save @huggingface/transformers@3
// worn-tint: repaints the masked pixels in every colour of the garment, keeping the photo's
//   light and shade, and saves public/designs/<garment>/<style>/worn-<color>.jpg. Free.

const wornMaskPath = ({ garment, style }) => join(SOURCE_DIR, "worn-masks", `${garment.id}-${style.id}.png`);
const wornColorPath = ({ garment, style }, color) => join(OUT_DIR, garment.id, style.id, `worn-${color.id}.jpg`);

// Which of the model's labels make up the garment; whether to also trim pixels inside the
// outline that aren't the garment's colour (a suit's shirt and tie, a shirt's buttons); and how
// much being lighter or darker than the garment counts in that. Light falling on the cloth makes
// it up to ~25 lighter, so that counts little (a white shirt is far lighter still).
const WORN_PARTS = {
  suit: { labels: ["Upper-clothes", "Pants"], colourOnly: true, lighter: 0.08, darker: 0.3 },
  shirt: { labels: ["Upper-clothes"], colourOnly: true, lighter: 0.2, darker: 0.15 },
  dress: { labels: ["Dress"], colourOnly: false, lighter: 0.3, darker: 0.3 },
  "ao-dai": { labels: ["Dress", "Upper-clothes", "Pants", "Skirt", "Left-leg", "Right-leg"], colourOnly: true, lighter: 0.3, darker: 0.3 },
};
// Per style: the ivory lotus ao dai (trousers too) has nothing else to trim out, and it is too
// close to the cream backdrop and white floor for colour to tell them apart, so it uses the
// model's outline alone.
const WORN_STYLE_PARTS = {
  // Its trousers are labelled "Pants", so "leg" is only bare feet here.
  "ao-dai/lotus": { outlineOnly: true, labels: ["Dress", "Upper-clothes", "Pants", "Skirt"] },
};
// Things in one photo that are too close to the garment's colour to tell apart by colour alone,
// kept as they are: (x, y, L, a, b) of a pixel in the worn photo → true to keep it.
const WORN_KEEP = {
  // The brown knit tie on the beige suit, and the lit side of his neck above it: only a little
  // redder than the suit.
  "suit/three-piece": (x, y, L, a) => x > 740 && x < 890 && y > 420 && y < 800 && a > 9,
  // The tuxedo's black bow tie and satin lapels (collar), the same black as the jacket: they stay
  // black on every colour, as in the "Your colour" picture.
  "suit/tuxedo": (x, y) =>
    ((x - 888) / 84) ** 2 + ((y - 576) / 46) ** 2 < 1 || TUXEDO_LAPELS.some((p) => inPolygon(x, y, p)),
};
const TUXEDO_LAPELS = [
  [[699, 578], [710, 541], [750, 526], [761, 495], [782, 535], [812, 605], [852, 690], [892, 780], [920, 870], [933, 950], [895, 907], [834, 812], [764, 692]],
  [[920, 528], [933, 568], [938, 645], [938, 730], [934, 830], [933, 950], [970, 907], [1000, 852], [1023, 746], [1045, 646], [1070, 608], [1012, 582], [950, 550]],
];
function inPolygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i], [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const SKIN = ["Face", "Hair", "Left-arm", "Right-arm", "Left-leg", "Right-leg"];
// A photo darker than this has too little light and shade to recolour.
const MIN_WORN_LIGHTNESS = 8;
// Styles kept to their one worn photo (none at the moment), e.g. if recolouring one looks wrong.
const NO_WORN_COLOURS = new Set([]);

const linear = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gamma = (c) =>
  Math.max(0, Math.min(255, Math.round((c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255)));
const labF = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
const labFInv = (t) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);

function rgbToLab(r, g, b) {
  r = linear(r); g = linear(g); b = linear(b);
  const x = labF((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = labF(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = labF((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

function labToRgb(L, a, b) {
  const fy = (L + 16) / 116;
  const x = labFInv(a / 500 + fy) * 0.95047, y = labFInv(fy), z = labFInv(fy - b / 200) * 1.08883;
  return [
    gamma(3.2406 * x - 1.5372 * y - 0.4986 * z),
    gamma(-0.9689 * x + 1.8758 * y + 0.0415 * z),
    gamma(0.0557 * x - 0.204 * y + 1.057 * z),
  ];
}

/** The photo as Lab, one Float32Array of L,a,b per pixel. */
async function photoLab(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const lab = new Float32Array(info.width * info.height * 3);
  for (let i = 0; i < info.width * info.height; i++) {
    lab.set(rgbToLab(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]), i * 3);
  }
  return { data, lab, width: info.width, height: info.height };
}

/** The garment's colour: the median L, a, b of the pixels where `weight` is 255. */
function garmentColour(lab, weight) {
  const L = [], A = [], B = [];
  for (let i = 0; i < weight.length; i++) {
    if (weight[i] === 255) { L.push(lab[i * 3]); A.push(lab[i * 3 + 1]); B.push(lab[i * 3 + 2]); }
  }
  if (!L.length) throw new Error("the mask is empty");
  const median = (v) => v.sort((p, q) => p - q)[v.length >> 1];
  return [median(L), median(A), median(B)];
}

const grey = (buf, width, height) => sharp(buf, { raw: { width, height, channels: 1 } });

/** Grows (max) or shrinks (min) a one-channel mask by `r` pixels in every direction. */
function spread(buf, W, H, r, pick = Math.max) {
  const tmp = Buffer.alloc(buf.length), out = Buffer.alloc(buf.length);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let v = buf[y * W + x];
      for (let k = Math.max(0, x - r); k <= Math.min(W - 1, x + r); k++) v = pick(v, buf[y * W + k]);
      tmp[y * W + x] = v;
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let v = tmp[y * W + x];
      for (let k = Math.max(0, y - r); k <= Math.min(H - 1, y + r); k++) v = pick(v, tmp[k * W + x]);
      out[y * W + x] = v;
    }
  }
  return out;
}
const greyRaw = (s) => s.extractChannel(0).raw().toBuffer();

async function makeWornMask(item, segment) {
  const { RawImage } = await import("@huggingface/transformers");
  const { lab, width: W, height: H } = await photoLab(wornSourcePath(item));
  const N = W * H;
  const parts = { ...WORN_PARTS[item.garment.id], ...WORN_STYLE_PARTS[key(item)] };
  const found = await segment(await RawImage.read(wornSourcePath(item)));
  const union = async (labels) => {
    const out = Buffer.alloc(N);
    for (const r of found.filter((r) => labels.includes(r.label))) {
      const m = await greyRaw(sharp(Buffer.from(r.mask.data), { raw: { width: r.mask.width, height: r.mask.height, channels: 1 } }).resize(W, H));
      for (let i = 0; i < N; i++) if (m[i] > 127) out[i] = 255;
    }
    return out;
  };
  const outline = await union(parts.labels);
  const skin = await union(SKIN.filter((l) => !parts.labels.includes(l)));
  const hair = await union(["Hair"]);
  // Skin close to the garment: the model sometimes labels cloth beside a hand as "arm", and its
  // "Face" also covers the neck and chest, right up to a neckline.
  const reach = await greyRaw(grey(outline, W, H).blur(20).threshold(5));

  const sure = await greyRaw(grey(outline, W, H).blur(6).threshold(250)); // the outline, shrunk
  const maybe = await greyRaw(grey(outline, W, H).blur(10).threshold(5)); // the outline, grown
  const nearSkin = await greyRaw(grey(skin, W, H).blur(8).threshold(5));
  const soft = await greyRaw(grey(outline, W, H).blur(4)); // the model's edge, smoothed
  const [L0, a0, b0] = garmentColour(lab, sure);
  const keep = WORN_KEEP[key(item)];
  const backdrop = garmentColour(lab, await union(["Background"]));
  const skinTone = garmentColour(lab, await greyRaw(grey(await union(["Face"]), W, H).blur(6).threshold(250)));
  // Next to skin, a garment clearly unlike skin is told apart by colour (catching its shaded
  // edges and any cloth labelled "arm"); one close to skin (blush) keeps to the model's edge.
  const unlikeSkin = Math.hypot(L0 - skinTone[0], a0 - skinTone[1], b0 - skinTone[2]) > 20;
  const hairTone = hair.some((v) => v) ? garmentColour(lab, hair) : skinTone;
  // How close a pixel is to the garment's colour: hue counts most; saturation and lightness
  // change with light and shadow on the same cloth, so they count less. Saturated colours
  // shift more in shadow, so they get more room.
  const C0 = Math.hypot(a0, b0);
  const tolerance = 8 + 0.2 * C0;
  // On a nearly grey garment hue means little, so a change in saturation (a navy tie on a
  // charcoal suit) counts fully.
  const chromaWeight = Math.max(0.5, Math.min(1, 1 - C0 / 20));
  const likeness = (i) => {
    const dL = lab[i * 3] - L0;
    const light = dL > 0 ? Math.min(dL, 25) * parts.lighter + Math.max(0, dL - 25) : -dL * parts.darker;
    const a = lab[i * 3 + 1], b = lab[i * 3 + 2], C = Math.hypot(a, b);
    const dC = C - C0;
    const dH = Math.sqrt(Math.max(0, (a - a0) ** 2 + (b - b0) ** 2 - dC * dC)); // hue difference
    // Paler and lighter is a different, whiter thing (an ao dai's white trousers), not shade.
    const d = Math.hypot(dH, dC * (dC < 0 && dL > 0 ? 1 : chromaWeight), light);
    return Math.max(0, Math.min(1, (tolerance + 4 - d) / 6));
  };
  // 1 if a pixel is clearly nearer the garment's colour than `other`'s, 0 if nearer `other`'s.
  // Against skin and hair, lightness counts half: deep shadow in the cloth is dark like skin.
  const nearerGarment = (i, other, lightness = other === backdrop ? 1 : 0.5) => {
    const px = [lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]];
    const toGarment = Math.hypot((px[0] - L0) * lightness, px[1] - a0, px[2] - b0);
    const toOther = Math.hypot((px[0] - other[0]) * lightness, px[1] - other[1], px[2] - other[2]);
    return Math.max(0, Math.min(1, (toOther - toGarment) / 6 + 0.5));
  };

  if (parts.outlineOnly) {
    const shoes = await union(["Left-shoe", "Right-shoe"]);
    for (let i = 0; i < N; i++) if (shoes[i]) skin[i] = 255;
    const notSkin = await greyRaw(grey(skin, W, H).blur(2).negate());
    // Cloth beside a hand that the model labelled "arm": its colour tells it from the hand.
    // Only patches wider than a few pixels: the hand's own edge, blended with the backdrop,
    // also looks ivory.
    const armCloth = Buffer.alloc(N);
    for (let i = 0; i < N; i++) {
      if (skin[i] && !shoes[i] && !hair[i] && reach[i]) armCloth[i] = Math.round(255 * nearerGarment(i, skinTone, 0.2)); // skin is warmer; shaded cloth is as dark
    }
    const patches = spread(spread(armCloth, W, H, 2, Math.min), W, H, 2);
    const only = Buffer.alloc(N);
    for (let i = 0; i < N; i++) only[i] = Math.max(Math.min(soft[i], notSkin[i]), Math.min(patches[i], armCloth[i]));
    await mkdir(dirname(wornMaskPath(item)), { recursive: true });
    await grey(only, W, H).png().toFile(wornMaskPath(item));
    return { lightness: L0 };
  }

  const alpha = Buffer.alloc(N);
  for (let i = 0; i < N; i++) {
    if (hair[i] && !unlikeSkin) continue;
    let a;
    if (nearSkin[i] && unlikeSkin) {
      if (!maybe[i] && !(skin[i] && reach[i])) continue;
      // The model's edge (dresses) or the garment's colour, but never skin-coloured pixels.
      const cloth = parts.colourOnly ? likeness(i) : Math.max(likeness(i), soft[i] / 255);
      a = Math.min(cloth, nearerGarment(i, skinTone));
      if (hair[i]) a = Math.min(a, nearerGarment(i, hairTone)); // hair over a shoulder strap
    } else {
      if (!maybe[i] || skin[i]) continue;
      a = parts.colourOnly || !sure[i] ? likeness(i) : 1;
      if (nearSkin[i]) a = Math.min(a, soft[i] / 255); // beside skin, keep to the model's edge
    }
    if (!outline[i]) a = Math.min(a, nearerGarment(i, backdrop)); // e.g. ivory on the cream backdrop
    if (keep && keep(i % W, (i / W) | 0, lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2])) a = 0;
    alpha[i] = Math.round(255 * a);
  }
  // Fill small holes (light catching the cloth), keeping out of skin and the backdrop; then
  // remove specks and soften the edge a touch.
  const closed = spread(spread(alpha, W, H, 3), W, H, 3, Math.min);
  for (let i = 0; i < N; i++) if (maybe[i] && !skin[i] && outline[i]) alpha[i] = Math.max(alpha[i], closed[i]);
  const clean = await greyRaw(grey(alpha, W, H).median(5).blur(1.2));
  // The soft edge starts a pixel or two inside the cloth: grow it onto edge pixels that are
  // still the garment's colour, so no rim of the old colour is left around it.
  const grown = await greyRaw(grey(spread(clean, W, H, 2), W, H).blur(0.8));
  for (let i = 0; i < N; i++) {
    if (grown[i] > clean[i] && !(hair[i] && !unlikeSkin) && !(keep && keep(i % W, (i / W) | 0, lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]))) {
      const garmentLike = Math.min(nearerGarment(i, skinTone), nearerGarment(i, backdrop), nearerGarment(i, hairTone));
      clean[i] = Math.max(clean[i], Math.round(grown[i] * garmentLike));
    }
  }
  await mkdir(dirname(wornMaskPath(item)), { recursive: true });
  await grey(clean, W, H).png().toFile(wornMaskPath(item));
  return { lightness: L0 };
}

async function wornMasks(items) {
  let transformers;
  try {
    transformers = await import("@huggingface/transformers");
  } catch {
    throw new Error("Install the segmentation library first: npm install --no-save @huggingface/transformers@3");
  }
  const segment = await transformers.pipeline("image-segmentation", "Xenova/segformer_b2_clothes");
  for (const item of items) {
    const { lightness } = await makeWornMask(item, segment);
    console.log(`  ✓ ${key(item)} mask${lightness < MIN_WORN_LIGHTNESS ? " (too dark to recolour: worn-tint skips it)" : ""}`);
  }
}

async function wornTint(items) {
  for (const item of items) {
    if (!(await exists(wornMaskPath(item)))) {
      console.log(`  - ${key(item)}: no mask yet (run worn-masks)`);
      continue;
    }
    const { data, lab, width: W, height: H } = await photoLab(wornSourcePath(item));
    const mask = await greyRaw(sharp(wornMaskPath(item)).resize(W, H));
    const solid = Buffer.from(mask.map((v) => (v === 255 ? 255 : 0)));
    const [L0, a0, b0] = garmentColour(lab, solid);
    if (L0 < MIN_WORN_LIGHTNESS || NO_WORN_COLOURS.has(key(item))) {
      console.log(`  - ${key(item)}: keeps its one worn photo (too dark to recolour well)`);
      for (const color of item.garment.colors) await rm(wornColorPath(item, color), { force: true });
      continue;
    }
    let made = 0;
    for (const color of item.garment.colors) {
      if (color.id === item.style.worn.color) continue; // that's worn.jpg itself
      const [Lt, at, bt] = rgbToLab(...toRgb(color.hex));
      // Keep the photo's light and shade, scaled to the new colour: a dark colour has smaller
      // swings in lightness than a light one.
      const contrast = Math.max(0.35, Math.min(1.6, (Lt + 10) / (L0 + 10)));
      const out = Buffer.from(data);
      for (let i = 0; i < W * H; i++) {
        // Edge pixels are part garment in the photo, so paint them more fully: blending them
        // half-and-half would leave a thin rim of the old colour.
        const A = Math.min(1, (mask[i] / 255) * 1.6);
        if (!A) continue;
        const L = Math.max(0, Math.min(100, Lt + (lab[i * 3] - L0) * contrast));
        const px = labToRgb(L, at + (lab[i * 3 + 1] - a0) * 0.5, bt + (lab[i * 3 + 2] - b0) * 0.5);
        for (let j = 0; j < 3; j++) out[i * 3 + j] = Math.round(data[i * 3 + j] * (1 - A) + px[j] * A);
      }
      await sharp(out, { raw: { width: W, height: H, channels: 3 } })
        .resize({ width: OUT_W, height: OUT_H, fit: "cover" }) // same crop as worn.jpg
        .jpeg({ quality: 84, mozjpeg: true })
        .toFile(wornColorPath(item, color));
      made++;
    }
    console.log(`  ✓ ${key(item)} → ${made} colours`);
  }
}

async function runGeneration(label, items, run, env) {
  console.log(`Generating ${items.length} ${label} with ${env.GEMINI_IMAGE_MODEL || DEFAULT_MODEL}…`);
  let failed = 0;
  for (const item of items) {
    try {
      await run(item, env);
      console.log(`  ✓ ${key(item)}`);
    } catch (err) {
      failed++;
      console.error(`  ✗ ${key(item)}: ${err.message}`);
      if (/quota|401|403/.test(err.message)) break; // the rest would fail the same way
    }
  }
  if (failed) process.exitCode = 1;
}

// ------------------------------------------------------------------ main

const [command, ...only] = process.argv.slice(2);

async function setup() {
  const env = await loadEnv();
  if (!env.GEMINI_API_KEY) throw new Error("Set GEMINI_API_KEY in .env.local first.");
  const unknown = only.filter((k) => !allStyles.some((item) => key(item) === k));
  if (unknown.length) throw new Error(`Unknown style(s): ${unknown.join(", ")}`);
  return env;
}

/** The styles named on the command line, or else every style whose `file` is missing. */
async function pick(file) {
  const todo = [];
  for (const item of allStyles) {
    if (only.length ? only.includes(key(item)) : !(await exists(file(item)))) todo.push(item);
  }
  return todo;
}

if (command === "generate") {
  const env = await setup();
  await runGeneration("photo(s)", await pick(sourcePath), generateOne, env);
  await tintAll();
} else if (command === "worn") {
  const env = await setup();
  const todo = (await pick(wornSourcePath)).filter((item) => item.style.worn);
  await runGeneration("worn photo(s)", todo, generateWorn, env);
  await writeManifest();
} else if (command === "tint") {
  await tintAll();
} else if (command === "worn-masks" || command === "worn-tint") {
  const unknown = only.filter((k) => !allStyles.some((item) => key(item) === k));
  if (unknown.length) throw new Error(`Unknown style(s): ${unknown.join(", ")}`);
  const items = [];
  for (const item of allStyles) {
    if ((only.length ? only.includes(key(item)) : true) && (await exists(wornSourcePath(item)))) items.push(item);
  }
  if (command === "worn-masks") {
    // Without names, only the styles that have no mask yet.
    const todo = [];
    for (const item of items) if (only.length || !(await exists(wornMaskPath(item)))) todo.push(item);
    console.log(`Making ${todo.length} worn mask(s)…`);
    await wornMasks(todo);
  } else {
    console.log(`Recolouring ${items.length} worn photo(s)…`);
    await wornTint(items);
  }
  await writeManifest();
} else {
  console.log(
    "Usage: node scripts/design-images.mjs generate [garment/style ...] | tint | worn [garment/style ...]" +
      " | worn-masks [garment/style ...] | worn-tint [garment/style ...]"
  );
  process.exitCode = 1;
}
