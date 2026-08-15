// Hourly slots, 9:00 AM through 9:00 PM.
export const timeSlots: string[] = Array.from({ length: 13 }, (_, i) => {
  const hour = i + 9;
  return `${String(hour).padStart(2, "0")}:00`;
});

export function formatTimeLabel(slot: string): string {
  const hour = Number(slot.split(":")[0]);
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:00 ${period}`;
}

export function getMinDate(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
