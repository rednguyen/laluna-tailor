// The Design Studio catalog on /tailor: garments, their styles and their colours.
//
// A design is just three ids ({ garment, style, color }). Its picture is a pre-made photo
// (AI-generated once per style, tinted to each colour by scripts/design-images.mjs) or, for a
// style without photos yet, a drawing (lib/garmentSvg.ts). Nothing is uploaded per guest:
// /api/design-image turns the ids into a PNG whenever an email or a Zalo message needs one.
//
// Ids end up in image links that were already emailed, so don't rename an id once it's
// live: change the name shown instead. Removing one only breaks old links to it.

import catalog from "@/data/design-catalog.json";
import photoManifest from "@/data/design-photos.json";

export type DesignColor = { id: string; name: string; hex: string };
export type DesignStyle = {
  id: string;
  name: string;
  /** What the AI image generator is asked to draw (scripts/design-images.mjs). */
  prompt?: string;
  /** The style name already says what it is ("Evening Gown"), so don't add the garment's. */
  standalone?: boolean;
  /** "See it worn" photo: worn by a model in this one colour (scripts/design-images.mjs). */
  worn?: { color: string; model: string; outfit: string };
};

export type GarmentId = "suit" | "dress" | "ao-dai" | "shirt";

export type Garment = {
  id: GarmentId;
  name: string;
  styles: DesignStyle[];
  colors: DesignColor[];
  /** The colour picked when the guest opens this garment. */
  defaultColor?: string;
};

export type Design = { garment: string; style: string; color: string };

export type ResolvedDesign = {
  garment: Garment;
  style: DesignStyle;
  color: DesignColor;
};

/** Swatch order: near-greys from light to dark first, then colours around the colour wheel. */
function swatchOrder(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const chroma = max - min;
  if (chroma < 0.09) return (max + min) / -2; // neutral: -1 (white) … 0 (black)
  const hue =
    max === r ? ((g - b) / chroma + 6) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
  // Start just before red, so reds, pinks and wines sit together at the front.
  return 1 + (((hue * 60 + 20) % 360) / 360);
}

// The catalog itself is data/design-catalog.json (also read by scripts/design-images.mjs,
// which uses each style's `prompt` to generate its photo).
export const garments = (catalog.garments as Garment[]).map((g) => ({
  ...g,
  colors: [...g.colors].sort((a, b) => swatchOrder(a.hex) - swatchOrder(b.hex)),
}));

/** Garment/style pairs that have photos in public/designs/ (written by the script). */
const photoKeys = new Set<string>(photoManifest.styles);
const wornKeys = new Set<string>(photoManifest.worn);

/**
 * The design's photo (public/designs/<garment>/<style>/<color>.jpg), or null if that style
 * has no photos yet, in which case it's drawn by lib/garmentSvg.ts.
 */
export function designPhotoPath({ garment, style, color }: ResolvedDesign): string | null {
  return photoKeys.has(`${garment.id}/${style.id}`)
    ? `/designs/${garment.id}/${style.id}/${color.id}.jpg`
    : null;
}

/** The style's "See it worn" photo and the colour it's shown in, or null if it has none. */
export function wornPhoto({ garment, style, color: picked }: ResolvedDesign): { src: string; color: DesignColor } | null {
  // Recoloured worn photos (public/designs/<garment>/<style>/worn-<color>.jpg), if this colour has one.
  const recoloured: string[] = (photoManifest as { wornColors?: Record<string, string[]> }).wornColors?.[`${garment.id}/${style.id}`] ?? [];
  if (recoloured.includes(picked.id)) {
    return { src: `/designs/${garment.id}/${style.id}/worn-${picked.id}.jpg`, color: picked };
  }
  const color = garment.colors.find((c) => c.id === style.worn?.color);
  return color && wornKeys.has(`${garment.id}/${style.id}`)
    ? { src: `/designs/${garment.id}/${style.id}/worn.jpg`, color }
    : null;
}

export function defaultDesign(garment: Garment = garments[0]): Design {
  const color = garment.colors.find((c) => c.id === garment.defaultColor) ?? garment.colors[0];
  return { garment: garment.id, style: garment.styles[0].id, color: color.id };
}

/** Looks the ids up in the catalog; null if any of them isn't (or is no longer) in it. */
export function resolveDesign(design: Design): ResolvedDesign | null {
  const garment = garments.find((g) => g.id === design.garment);
  const style = garment?.styles.find((s) => s.id === design.style);
  const color = garment?.colors.find((c) => c.id === design.color);
  return garment && style && color ? { garment, style, color } : null;
}

/** e.g. "Navy Double-Breasted Suit". */
export function designLabel({ garment, style, color }: ResolvedDesign): string {
  return style.standalone ? `${color.name} ${style.name}` : `${color.name} ${style.name} ${garment.name}`;
}

/** Site-relative link to the design's PNG (see app/api/design-image/route.ts). */
export function designImagePath(design: Design): string {
  const params = new URLSearchParams({
    garment: design.garment,
    style: design.style,
    color: design.color,
  });
  return `/api/design-image?${params}`;
}
