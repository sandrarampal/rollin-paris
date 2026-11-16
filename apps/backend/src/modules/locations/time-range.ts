export interface TimeRange {
  startsAt: Date;
  endsAt: Date;
}

// Plages semi-ouvertes [startsAt, endsAt[ : une séance qui finit à 20h ne
// chevauche pas celle qui commence à 20h.
export const overlaps = (a: TimeRange, b: TimeRange) =>
  a.startsAt < b.endsAt && a.endsAt > b.startsAt;

// Même règle que `overlaps`, en filtre Prisma.
export const overlapsWhere = (range: TimeRange) => ({
  startsAt: { lt: range.endsAt },
  endsAt: { gt: range.startsAt },
});

// Vrai si les plages, triées par début, couvrent `range` sans trou : une séance
// peut ainsi s'étaler sur deux créneaux qui se suivent (14h-18h puis 18h-23h).
export function coversRange(sorted: TimeRange[], range: TimeRange): boolean {
  let coveredUntil = range.startsAt;
  for (const slot of sorted) {
    if (slot.startsAt > coveredUntil) break;
    if (slot.endsAt > coveredUntil) coveredUntil = slot.endsAt;
    if (coveredUntil >= range.endsAt) return true;
  }
  return false;
}
