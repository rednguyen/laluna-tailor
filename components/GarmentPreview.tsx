import Image from "next/image";
import { designLabel, designPhotoPath, type ResolvedDesign } from "@/lib/designStudio";
import { garmentSvg } from "@/lib/garmentSvg";

type GarmentPreviewProps = {
  design: ResolvedDesign;
  /** How wide it shows on screen, for next/image (e.g. "224px"). */
  sizes?: string;
};

/**
 * The design's photo (public/designs/, made by scripts/design-images.mjs), or a drawing for
 * a style that has no photos yet. Scales to the width of its container.
 */
export default function GarmentPreview({ design, sizes = "224px" }: GarmentPreviewProps) {
  const photo = designPhotoPath(design);

  if (photo) {
    return (
      <Image
        src={photo}
        alt={designLabel(design)}
        width={750}
        height={1200}
        sizes={sizes}
        // Already small JPEGs (~35 KB). Served as-is, so the Design Studio can preload the
        // exact files it will show (resized copies would have different URLs).
        unoptimized
        className="h-auto w-full"
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={designLabel(design)}
      className="[&>svg]:h-auto [&>svg]:w-full"
      // The SVG is built from our own catalog (lib/designStudio.ts), never from guest input.
      dangerouslySetInnerHTML={{ __html: garmentSvg(design) }}
    />
  );
}
