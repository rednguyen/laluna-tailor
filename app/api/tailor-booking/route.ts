import { NextRequest, NextResponse } from "next/server";
import { tailorBookingSchema } from "@/lib/formFields";
import { shops } from "@/lib/shops";
import { isBookableAppointment } from "@/lib/appointment";
import { sendTailorBookingEmail } from "@/lib/email";
import { queueTailorBookingNotification } from "@/lib/zaloQueue";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = tailorBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Trust only shops we know about: the shop decides which Zalo group is notified.
  const shop = shops.find((s) => s.id === data.shopId);
  if (!shop) {
    return NextResponse.json({ error: "Invalid tailor shop." }, { status: 400 });
  }

  if (!isBookableAppointment(data.appointmentTime)) {
    return NextResponse.json(
      { error: "That appointment time is no longer available. Please choose another time." },
      { status: 400 }
    );
  }

  const booking = {
    shopId: shop.id,
    shopName: shop.name,
    firstName: data.firstName,
    lastName: data.lastName,
    roomNumber: data.roomNumber,
    email: data.email,
    phone: data.phone,
    appointmentTime: data.appointmentTime,
    comments: data.comments,
  };

  try {
    await sendTailorBookingEmail(booking);
  } catch (err) {
    console.error("Failed to send tailor booking email", err);
    return NextResponse.json(
      { error: "Could not send booking confirmation email. Please try again later." },
      { status: 502 }
    );
  }

  try {
    await queueTailorBookingNotification(booking);
  } catch (err) {
    console.error("Failed to queue tailor booking Zalo notification in Supabase", err);
  }

  return NextResponse.json({ success: true });
}
