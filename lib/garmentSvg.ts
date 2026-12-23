// Draws a design as a flat front-view sketch (an SVG string). The same function feeds the
// live preview in the Design Studio and the PNG made by /api/design-image, so what the guest
// sees is exactly what the shop receives.
//
// Coordinates are in a 200 × 320 box, garment centred on x = 100.

import type { ResolvedDesign } from "./designStudio";

export const GARMENT_SVG_WIDTH = 200;
export const GARMENT_SVG_HEIGHT = 320;

const SHIRT_WHITE = "#f8f7f3";
const SHIRT_LINE = "#cfc9bd";

function toRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Blends `hex` toward `target` by `t` (0 = unchanged, 1 = target). */
function mix(hex: string, target: string, t: number): string {
  const a = toRgb(hex);
  const b = toRgb(target);
  return `#${a
    .map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** Perceived brightness, 0 (black) to 1 (white). */
function brightness(hex: string): number {
  const [r, g, b] = toRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

type Palette = { base: string; shade: string; light: string; line: string };

function paletteFor(hex: string): Palette {
  const dark = brightness(hex) < 0.3;
  return {
    base: hex,
    shade: mix(hex, "#000000", 0.16),
    light: mix(hex, "#ffffff", dark ? 0.12 : 0.18),
    // Seams and outlines: lighter than the cloth on dark colours, darker on light ones.
    line: dark ? mix(hex, "#ffffff", 0.4) : mix(hex, "#000000", 0.42),
  };
}

function shape(d: string, fill: string, stroke: string): string {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>`;
}

function seam(d: string, stroke: string, width = 1.4): string {
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function dot(cx: number, cy: number, r: number, fill: string): string {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
}

// ---------------------------------------------------------------- Suit

function drawSuit(style: string, c: Palette): string {
  const tuxedo = style === "tuxedo";
  const double = style === "double-breasted";
  const threePiece = style === "three-piece";
  const closureY = double ? 128 : 124;
  const tieColor = brightness(c.base) > 0.5 ? "#1f2a44" : "#8a2433";

  let svg = "";
  // Trousers, then sleeves, then the jacket body over them.
  svg += shape("M70,180 L130,180 L127,304 L104,304 L100,214 L96,304 L73,304 Z", c.shade, c.line);
  svg += seam("M100,186 L100,212", c.line);
  svg += shape("M58,52 L44,60 L36,172 L52,174 L58,104 Z", c.shade, c.line);
  svg += shape("M142,52 L156,60 L164,172 L148,174 L142,104 Z", c.shade, c.line);
  svg += shape("M88,40 L58,52 L56,104 L62,198 L100,203 L138,198 L144,104 L142,52 L112,40 Z", c.base, c.line);

  // What shows in the V of the jacket: shirt, maybe a waistcoat, and a tie or bow tie.
  const vBottom = double ? 104 : closureY;
  if (threePiece) {
    svg += shape(`M88,40 L112,40 L100,${vBottom} Z`, c.shade, c.line);
    svg += shape("M90,40 L110,40 L100,80 Z", SHIRT_WHITE, SHIRT_LINE);
    for (const y of [92, 104, 116]) svg += dot(100, y, 1.8, c.line);
  } else {
    svg += shape(`M88,40 L112,40 L100,${vBottom} Z`, SHIRT_WHITE, SHIRT_LINE);
  }

  if (tuxedo) {
    svg += shape("M100,48 L88,42 L88,55 Z", "#141414", "#141414");
    svg += shape("M100,48 L112,42 L112,55 Z", "#141414", "#141414");
    svg += dot(100, 48.5, 3, "#141414");
    for (const y of [70, 86, 102]) svg += dot(100, y, 1.6, "#3a3a3a");
  } else {
    const tieEnd = threePiece ? 80 : 100;
    svg += shape(
      `M97,45 L103,45 L104.5,52 L102.5,${tieEnd - 6} L100,${tieEnd} L97.5,${tieEnd - 6} L95.5,52 Z`,
      tieColor,
      mix(tieColor, "#000000", 0.3)
    );
  }

  // Lapels.
  if (tuxedo) {
    const satin = brightness(c.base) < 0.2 ? "#2e2e33" : mix(c.base, "#000000", 0.45);
    svg += shape(`M88,40 C74,56 80,96 100,${closureY} Z`, satin, c.line);
    svg += shape(`M112,40 C126,56 120,96 100,${closureY} Z`, satin, c.line);
  } else if (double) {
    // The wearer's right lapel sits under the left one, which crosses the centre.
    svg += shape("M112,40 L121,45 L124,64 L132,58 L118,74 L104,100 L100,104 Z", c.light, c.line);
    svg += shape("M88,40 L79,45 L76,64 L68,58 L82,74 L110,128 L100,104 Z", c.light, c.line);
  } else {
    svg += shape(`M88,40 L79,45 L75,68 L84,69 L100,${closureY} Z`, c.light, c.line);
    svg += shape(`M112,40 L121,45 L125,68 L116,69 L100,${closureY} Z`, c.light, c.line);
  }

  // Front opening and buttons.
  if (double) {
    svg += seam("M110,128 L112,202", c.line);
    for (const [x, y] of [[92, 140], [120, 140], [92, 164], [120, 164]]) svg += dot(x, y, 2.6, c.line);
  } else {
    svg += seam(`M100,${closureY} L100,176 Q99,192 90,201`, c.line);
    const buttons = tuxedo ? [closureY + 14] : [closureY + 14, closureY + 38];
    for (const y of buttons) svg += dot(102, y, 2.6, c.line);
  }

  // Pockets.
  svg += seam("M66,160 L88,162", c.line, 1.8);
  svg += seam("M112,162 L134,160", c.line, 1.8);
  if (!double) svg += seam("M114,90 L131,88", c.line, 1.8);
  return svg;
}

// ---------------------------------------------------------------- Dress

function drawDress(style: string, c: Palette): string {
  let svg = "";
  switch (style) {
    case "sheath":
      svg += shape(
        "M84,40 Q100,56 116,40 L130,47 L134,64 L122,67 L120,108 L125,160 L121,244 Q100,248 79,244 L75,160 L80,108 L78,67 L66,64 L70,47 Z",
        c.base,
        c.line
      );
      svg += shape("M80,104 L120,104 L120.5,114 L79.5,114 Z", c.shade, c.line);
      svg += seam("M90,120 L88,152", c.line);
      svg += seam("M110,120 L112,152", c.line);
      svg += seam("M100,226 L100,246", c.line);
      break;

    case "wrap":
      svg += shape("M80,44 L66,52 L52,140 L66,144 L80,92 Z", c.shade, c.line);
      svg += shape("M120,44 L134,52 L148,140 L134,144 L120,92 Z", c.shade, c.line);
      svg += shape(
        "M86,40 L80,44 L80,92 L82,110 L56,262 Q100,278 144,262 L118,110 L120,92 L120,44 L114,40 Q104,70 100,86 Q96,70 86,40 Z",
        c.base,
        c.line
      );
      svg += seam("M86,40 Q98,82 118,110", c.line);
      svg += seam("M82,110 L118,110", c.line);
      svg += seam("M118,110 Q110,190 126,270", c.line);
      // Tie at the waist.
      svg += shape("M119,110 L132,103 L133,117 Z", c.shade, c.line);
      svg += shape("M119,111 L124,142 L118,143 Z", c.shade, c.line);
      svg += shape("M121,111 L133,137 L128,141 Z", c.shade, c.line);
      break;

    case "evening-gown":
      svg += shape(
        "M80,64 Q90,54 100,64 Q110,54 120,64 L119,110 L125,150 L160,300 Q100,314 40,300 L75,150 L81,110 Z",
        c.base,
        c.line
      );
      svg += seam("M81,110 Q100,114 119,110", c.line);
      svg += seam("M90,160 L70,300", c.line);
      svg += seam("M100,162 L100,308", c.line);
      svg += seam("M110,160 L130,300", c.line);
      break;

    default: // a-line
      svg += shape(
        "M84,40 L92,40 Q100,62 108,40 L116,40 L124,64 L120,110 L152,286 Q100,298 48,286 L80,110 L76,64 Z",
        c.base,
        c.line
      );
      svg += seam("M80,110 Q100,114 120,110", c.line);
      svg += seam("M92,124 L78,284", c.line);
      svg += seam("M100,126 L100,292", c.line);
      svg += seam("M108,124 L122,284", c.line);
  }
  return svg;
}

// ---------------------------------------------------------------- Áo dài

function lotus(cx: number, cy: number, petal: string, heart: string): string {
  let svg = "";
  for (let i = 0; i < 5; i++) {
    svg += `<ellipse cx="${cx}" cy="${cy - 4.5}" rx="2.6" ry="4.8" fill="${petal}" transform="rotate(${i * 72} ${cx} ${cy})"/>`;
  }
  return svg + dot(cx, cy, 1.8, heart);
}

function drawAoDai(style: string, c: Palette): string {
  const boatNeck = style === "boat-neck";
  let svg = "";
  // Silk trousers, then long fitted sleeves, then the tunic with its long front panel.
  svg += shape("M80,140 L120,140 L128,304 L104,304 L100,190 L96,304 L72,304 Z", SHIRT_WHITE, SHIRT_LINE);
  svg += shape("M80,50 L68,56 L56,200 L68,202 L80,96 Z", c.shade, c.line);
  svg += shape("M120,50 L132,56 L144,200 L132,202 L120,96 Z", c.shade, c.line);

  const top = boatNeck ? "M83,47 Q100,56 117,47 L120,50" : "M93,42 L107,42 L120,50";
  const body = `${top} L117,96 L121,128 L114,134 L119,290 Q100,296 81,290 L86,134 L79,128 L83,96 L80,50 ${
    boatNeck ? "Z" : "L93,42 Z"
  }`;
  svg += shape(body, c.base, c.line);
  svg += seam("M80,128 L86,134", c.line);
  svg += seam("M120,128 L114,134", c.line);

  if (!boatNeck) {
    svg += shape("M92,31 L108,31 L108,43 L92,43 Z", c.base, c.line);
    svg += seam("M100,43 Q111,49 120,62", c.line);
    for (const [x, y] of [[105, 46], [111, 51], [116, 57]]) svg += dot(x, y, 1.5, c.line);
  }

  if (style === "lotus") {
    const petal = brightness(c.base) > 0.6 ? "#c0392b" : "#f4d27a";
    const heart = brightness(c.base) > 0.6 ? "#8a1f1a" : "#fff6dc";
    svg += seam("M100,270 Q96,230 102,200 Q106,176 98,154", petal, 1.2);
    svg += lotus(98, 150, petal, heart);
    svg += lotus(104, 200, petal, heart);
    svg += lotus(96, 244, petal, heart);
    svg += lotus(110, 76, petal, heart);
  }
  return svg;
}

// ---------------------------------------------------------------- Shirt

function drawShirt(style: string, c: Palette): string {
  let svg = "";
  if (style === "short-sleeve") {
    svg += shape("M60,52 L44,62 L36,112 L58,116 Z", c.shade, c.line);
    svg += shape("M140,52 L156,62 L164,112 L142,116 Z", c.shade, c.line);
  } else {
    svg += shape("M60,52 L46,60 L36,222 L52,224 L58,110 Z", c.shade, c.line);
    svg += shape("M140,52 L154,60 L164,222 L148,224 L142,110 Z", c.shade, c.line);
    svg += seam("M37.5,208 L53,210", c.line);
    svg += seam("M162.5,208 L147,210", c.line);
  }
  svg += shape(
    "M86,40 L60,52 L58,112 L62,252 Q100,266 138,252 L142,112 L140,52 L114,40 Q100,50 86,40 Z",
    c.base,
    c.line
  );
  svg += seam("M100,48 L100,258", c.line);
  for (const y of [64, 90, 116, 142, 168, 194, 220]) svg += dot(100, y, 1.9, c.line);
  svg += shape("M108,84 L126,84 L126,104 L117,108 L108,104 Z", c.base, c.line);

  if (style === "mandarin-collar") {
    svg += shape("M86,34 Q100,40 114,34 L114,44 Q100,50 86,44 Z", c.light, c.line);
    svg += seam("M100,40 L100,48", c.line);
  } else {
    svg += shape("M86,36 Q100,44 114,36 L114,42 Q100,50 86,42 Z", c.shade, c.line);
    svg += shape("M86,40 L100,58 L92,64 L80,46 Z", c.light, c.line);
    svg += shape("M114,40 L100,58 L108,64 L120,46 Z", c.light, c.line);
  }
  return svg;
}

// ----------------------------------------------------------------

// Where each garment ends, so the soft ground shadow sits just under it.
const HEM_Y: Record<string, number> = {
  suit: 304,
  "ao-dai": 304,
  shirt: 262,
  "dress/a-line": 292,
  "dress/sheath": 248,
  "dress/wrap": 274,
  "dress/evening-gown": 309,
};

export function garmentSvg({ garment, style, color }: ResolvedDesign): string {
  const c = paletteFor(color.hex);
  const draw = { suit: drawSuit, dress: drawDress, "ao-dai": drawAoDai, shirt: drawShirt }[garment.id];
  const hem = HEM_Y[`${garment.id}/${style.id}`] ?? HEM_Y[garment.id] ?? 304;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GARMENT_SVG_WIDTH} ${GARMENT_SVG_HEIGHT}" width="${GARMENT_SVG_WIDTH}" height="${GARMENT_SVG_HEIGHT}">` +
    `<ellipse cx="100" cy="${Math.min(hem + 6, 312)}" rx="58" ry="6" fill="#000000" fill-opacity="0.08"/>` +
    draw(style.id, c) +
    `</svg>`
  );
}
