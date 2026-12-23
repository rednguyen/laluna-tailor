import { NextRequest } from "next/server";
import { ImageResponse } from "next/og";
import { designLabel, designPhotoPath, resolveDesign } from "@/lib/designStudio";
import { garmentSvg } from "@/lib/garmentSvg";

// GET /api/design-image?garment=suit&style=tuxedo&color=navy → PNG of that design.
// Nothing is stored: the picture is redrawn from the ids, so this link is the design's
// permanent image (used in booking emails and the Zalo queue row).

const WIDTH = 600;
const HEIGHT = 800;

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const design = resolveDesign({
    garment: params.get("garment") ?? "",
    style: params.get("style") ?? "",
    color: params.get("color") ?? "",
  });

  if (!design) {
    return new Response("Unknown design", { status: 404 });
  }

  // The style's photo (fetched from our own public/ folder), or its drawing if it has none.
  const photo = designPhotoPath(design);
  const src = photo
    ? `${request.nextUrl.origin}${photo}`
    : `data:image/svg+xml;base64,${Buffer.from(garmentSvg(design)).toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "#fdf8f0",
          padding: "36px 40px 40px",
        }}
      >
        <div style={{ display: "flex", fontSize: 20, letterSpacing: 4, color: "#8a5a1f" }}>
          LALUNA HOI AN · DESIGN STUDIO
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to PNG, not a page */}
        <img src={src} width={375} height={600} alt="" />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              textAlign: "center",
              maxWidth: 520,
              fontSize: 32,
              fontWeight: 700,
              color: "#3a2412",
            }}
          >
            {designLabel(design)}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              marginTop: 10,
              fontSize: 20,
              color: "#6b7280",
            }}
          >
            <div
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                marginRight: 10,
                backgroundColor: design.color.hex,
                border: "2px solid #d6cbb8",
              }}
            />
            Colour: {design.color.name} ({design.color.hex})
          </div>
        </div>
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      headers: {
        // Same ids always give the same picture, so browsers and Vercel's CDN can keep it.
        "Cache-Control": "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400",
      },
    }
  );
}
