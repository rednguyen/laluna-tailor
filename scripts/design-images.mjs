// Makes the Design Studio photos. Run it on your PC; the site never calls Gemini.
//
//   node scripts/design-images.mjs generate            AI photo for every style that has none yet, then tint
//   node scripts/design-images.mjs generate suit/tuxedo   (re)generate just these styles, then tint
//   node scripts/design-images.mjs tint                re-tint all colours from the saved photos (free)
//   node scripts/design-images.mjs worn                "See it worn" photo for every style that has none yet
//   node scripts/design-images.mjs worn dress/wrap      (re)make just these
//
// 1. generate: Gemini draws each style ONCE, in white fabric on a green screen, from the
//    style's `prompt` in data/design-catalog.json. Saved to design-assets/<garment>-<style>.jpg
//    (committed, so re-tinting never needs the API again).
// 2. tint: removes the green, then for every colour of the garment multiplies the white fabric
//    by the colour (keeping folds and shading) and saves public/designs/<garment>/<style>/<color>.jpg.
//    Lists the styles that have photos in data/design-photos.json (the site reads it).
// 3. worn: Gemini photographs a model wearing the style, in one colour, as described by the
//    style's `worn` entry (colour, model, outfit). Not tinted: a person can't be recoloured.
//    Saved to design-assets/worn/<garment>-<style>.jpg and public/designs/<garment>/<style>/worn.jpg.
//
// Needs GEMINI_API_KEY in .env.local. Optional GEMINI_IMAGE_MODEL (default below).

import { readFile, writeFile, mkdir, access } from "node:fs/promises";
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

/** data/design-photos.json: which styles have tinted photos, and which have a worn photo. */
async function writeManifest() {
  const styles = [];
  const worn = [];
  for (const item of allStyles) {
    if (await exists(join(OUT_DIR, item.garment.id, item.style.id, `${item.garment.colors[0].id}.jpg`))) {
      styles.push(key(item));
    }
    if (await exists(wornOutPath(item))) worn.push(key(item));
  }
  await writeFile(MANIFEST, JSON.stringify({ styles, worn }, null, 2) + "\n");
  console.log(
    `${styles.length}/${allStyles.length} styles have photos, ${worn.length} have a worn photo (data/design-photos.json).`
  );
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
} else {
  console.log("Usage: node scripts/design-images.mjs generate [garment/style ...] | tint | worn [garment/style ...]");
  process.exitCode = 1;
}
