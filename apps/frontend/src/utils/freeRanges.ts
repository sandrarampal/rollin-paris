import type { LocationAvailability } from "@/api";

export type TFreeRange = { startsAt: Date; endsAt: Date };

// Plages encore réservables d'un lieu, triées : créneaux qui se suivent fusionnés
// (le back accepte une séance à cheval sur deux créneaux contigus), moins les
// réservations, et sans la partie déjà passée.
export const freeRanges = (
  slots: LocationAvailability[],
  now: Date = new Date(),
): TFreeRange[] => {
  const toRange = (r: { startsAt: string; endsAt: string }): TFreeRange => ({
    startsAt: new Date(r.startsAt),
    endsAt: new Date(r.endsAt),
  });
  const byStart = (a: TFreeRange, b: TFreeRange) =>
    a.startsAt.getTime() - b.startsAt.getTime();

  const merged: TFreeRange[] = [];
  for (const slot of slots.map(toRange).sort(byStart)) {
    const last = merged.at(-1);
    if (last && slot.startsAt <= last.endsAt) {
      if (slot.endsAt > last.endsAt) last.endsAt = slot.endsAt;
    } else {
      merged.push(slot);
    }
  }

  const bookings = slots.flatMap((s) => s.bookings.map(toRange)).sort(byStart);

  // Arrondi à la minute supérieure : un <input type="time"> n'a pas de secondes
  const start = new Date(Math.ceil(now.getTime() / 60_000) * 60_000);
  const free: TFreeRange[] = [];
  for (const range of merged) {
    let cursor = range.startsAt < start ? start : range.startsAt;
    for (const booking of bookings) {
      if (booking.endsAt <= cursor || booking.startsAt >= range.endsAt)
        continue;
      if (booking.startsAt > cursor) {
        free.push({ startsAt: cursor, endsAt: booking.startsAt });
      }
      cursor = booking.endsAt;
    }
    if (cursor < range.endsAt)
      free.push({ startsAt: cursor, endsAt: range.endsAt });
  }
  return free;
};
