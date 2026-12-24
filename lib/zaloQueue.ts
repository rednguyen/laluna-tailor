// Queues staff notifications in the LalunaZaloChatBot Supabase project (table `zalo_queue`).
// The bot on the VPS picks up pending rows and sends them to the Zalo group configured for the
// row's `kind` in `zalo_kinds` — the group is never chosen here.
//
// Uses the Supabase secret key, which bypasses Row Level Security: server-side only, never
// expose it to the browser (no NEXT_PUBLIC_ prefix).

export const ZALO_KIND_COMBO_BOOKING = "combo-booking";

// Each tailor shop has its own kind (and so its own Zalo group in zalo_kinds):
// "tailor-" + the shop's id from lib/shops.ts without its "-tailor" ending,
// e.g. "bebe-tailor" -> "tailor-bebe".
export function tailorBookingKind(shopId: string): string {
  return `tailor-${shopId.replace(/-tailor$/, "")}`;
}

type QueueTailorBookingArgs = {
  shopId: string;
  shopName: string;
  firstName: string;
  lastName: string;
  roomNumber: string;
  email: string;
  appointmentTime: string;
  comments?: string;
};

type QueueComboBookingArgs = {
  comboName: string;
  mainDish: string;
  spaTreatment: string;
  appetizer: string;
  dessert: string;
  secondo?: string;
  totalCost: number;
  firstName: string;
  lastName: string;
  roomNumber: string;
  email: string;
  phone?: string;
  appointmentTime: string;
  comments?: string;
};

async function insertQueueRow(kind: string, data: Record<string, unknown>) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error("Missing Supabase configuration: SUPABASE_URL and SUPABASE_SECRET_KEY must be set.");
  }

  const headers: Record<string, string> = {
    apikey: key,
    "Content-Type": "application/json",
    Prefer: "return=minimal",
  };
  // Legacy service_role keys are JWTs and must also go in Authorization; new sb_secret_ keys must not.
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;

  const res = await fetch(`${url.replace(/\/+$/, "")}/rest/v1/zalo_queue`, {
    method: "POST",
    headers,
    body: JSON.stringify({ kind, data }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Supabase insert into zalo_queue returned ${res.status}: ${text.slice(0, 300)}`);
  }
}

export async function queueTailorBookingNotification(args: QueueTailorBookingArgs) {
  await insertQueueRow(tailorBookingKind(args.shopId), { ...args });
}

type QueueDesignRequestArgs = {
  shopId: string;
  shopName: string;
  firstName: string;
  lastName: string;
  roomNumber: string;
  email: string;
  comments?: string;
  designLabel: string;
  designImageUrl: string;
  /** The model photo in the same colour ("See it worn"), if the style has one in that colour. */
  designWornImageUrl?: string;
};

/**
 * A Design Studio design sent to one shop (no appointment). Same kind as that shop's bookings,
 * so it reaches the same Zalo group; `type: "design"` tells the bot to use its design message.
 */
export async function queueDesignRequestNotification(args: QueueDesignRequestArgs) {
  await insertQueueRow(tailorBookingKind(args.shopId), { type: "design", ...args });
}

export async function queueComboBookingNotification(args: QueueComboBookingArgs) {
  await insertQueueRow(ZALO_KIND_COMBO_BOOKING, { ...args });
}
