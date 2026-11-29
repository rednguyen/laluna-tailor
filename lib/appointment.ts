// Bookable appointment slots, shared by the booking forms (what guests can pick) and the API
// routes (what the server accepts). All times are hotel local time (Vietnam), whatever time
// zone the guest's phone or the server is set to.
//
// An appointment is stored as "YYYY-MM-DDTHH:mm", e.g. "2026-11-30T10:30".

export const APPOINTMENT_TIMEZONE = "Asia/Ho_Chi_Minh";
export const FIRST_SLOT = "08:00"; // earliest bookable time each day
export const LAST_SLOT = "20:30"; // latest bookable time each day
export const SLOT_MINUTES = 30; // gap between slots
export const LEAD_MINUTES = 60; // slots sooner than this from now are not offered
export const MAX_DAYS_AHEAD = 60; // how far ahead guests can book

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const APPOINTMENT_RE = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/;

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function toTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Today's date and the current minute of the day, in hotel time. */
function hotelNow(now: Date = new Date()): { date: string; minutes: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: APPOINTMENT_TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value])
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

/** "YYYY-MM-DD" plus a number of days. */
function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** All slots of a day, ignoring the current time: ["08:00", "08:30", ...]. */
function allSlots(): string[] {
  const slots: string[] = [];
  for (let t = toMinutes(FIRST_SLOT); t <= toMinutes(LAST_SLOT); t += SLOT_MINUTES) {
    slots.push(toTime(t));
  }
  return slots;
}

/**
 * Slots a guest can still book on `date` ("YYYY-MM-DD"). Past days get none; today only
 * gets slots at least `leadMinutes` from now.
 */
export function slotsForDate(
  date: string,
  { now = new Date(), leadMinutes = LEAD_MINUTES }: { now?: Date; leadMinutes?: number } = {}
): string[] {
  if (!DATE_RE.test(date)) return [];
  const today = hotelNow(now);
  if (date < today.date || date > addDays(today.date, MAX_DAYS_AHEAD)) return [];
  if (date > today.date) return allSlots();
  return allSlots().filter((slot) => toMinutes(slot) >= today.minutes + leadMinutes);
}

/** First and last date shown in the date picker. Skips today once its last slot has gone. */
export function bookableDateRange(now: Date = new Date()): { min: string; max: string } {
  const today = hotelNow(now).date;
  const min = slotsForDate(today, { now }).length ? today : addDays(today, 1);
  return { min, max: addDays(today, MAX_DAYS_AHEAD) };
}

export function joinAppointment(date: string, time: string): string {
  return date && time ? `${date}T${time}` : "";
}

export function splitAppointment(value: string): { date: string; time: string } {
  const match = APPOINTMENT_RE.exec(value);
  return match ? { date: match[1], time: match[2] } : { date: "", time: "" };
}

/**
 * Server-side check: a real slot, within opening hours, not in the past. No lead time here,
 * so a guest who picked a slot just before it dropped off the list isn't rejected.
 */
export function isBookableAppointment(value: string, now: Date = new Date()): boolean {
  const { date, time } = splitAppointment(value);
  if (!date) return false;
  return slotsForDate(date, { now, leadMinutes: 0 }).includes(time);
}
