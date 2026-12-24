import { NextRequest, NextResponse } from "next/server";
import { designRequestSchema } from "@/lib/formFields";
import { shops } from "@/lib/shops";
import {
  designImagePath,
  designLabel,
  resolveDesign,
  wornPhoto,
  type ResolvedDesign,
} from "@/lib/designStudio";
import { sendDesignRequestEmails } from "@/lib/email";
import { queueDesignRequestNotification } from "@/lib/zaloQueue";

// POST /api/design-request: a Design Studio design sent to one or more shops, as a reference
// (no appointment). One confirmation email per shop (sent together: all or none), then one Zalo
// queue row per shop, so each shop's group gets its own message and the picture.
// The "See it worn" photo, for the email and Zalo, but only in the guest's colour: a worn photo
// in another colour (a style kept to its one photo) would mislead the shop.
function wornImageUrl(design: ResolvedDesign, origin: string): string | undefined {
  const worn = wornPhoto(design);
  return worn && worn.color.id === design.color.id ? `${origin}${worn.src}` : undefined;
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = designRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Trust only shops we know about: the shop decides which Zalo group is notified.
  const chosen = shops.filter((s) => data.shopIds.includes(s.id));
  if (chosen.length !== new Set(data.shopIds).size) {
    return NextResponse.json({ error: "Invalid tailor shop." }, { status: 400 });
  }

  const design = resolveDesign(data.design);
  if (!design) {
    return NextResponse.json(
      { error: "That design is no longer available. Please pick it again." },
      { status: 400 }
    );
  }

  const guest = {
    firstName: data.firstName,
    lastName: data.lastName,
    roomNumber: data.roomNumber,
    email: data.email,
    comments: data.comments,
    designLabel: designLabel(design),
    // Absolute, so it works from an inbox or Zalo (on localhost it only works on this PC).
    designImageUrl: `${request.nextUrl.origin}${designImagePath(data.design)}`,
    designWornImageUrl: wornImageUrl(design, request.nextUrl.origin),
  };

  try {
    await sendDesignRequestEmails({
      ...guest,
      shopNames: chosen.map((s) => s.name),
      tailorPageUrl: `${request.nextUrl.origin}/tailor`,
    });
  } catch (err) {
    console.error("Failed to send design request emails", err);
    return NextResponse.json(
      { error: "Could not send the confirmation email. Please try again later." },
      { status: 502 }
    );
  }

  // Each shop separately: one shop's missing zalo_kinds row mustn't stop the others.
  const results = await Promise.allSettled(
    chosen.map((shop) =>
      queueDesignRequestNotification({ ...guest, shopId: shop.id, shopName: shop.name })
    )
  );
  results.forEach((result, i) => {
    if (result.status === "rejected") {
      console.error(
        `Failed to queue design request Zalo notification for ${chosen[i].id} in Supabase`,
        result.reason
      );
    }
  });

  return NextResponse.json({ success: true });
}
