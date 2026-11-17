import type { LocationAvailability } from "@/api";
import { freeRanges } from "./freeRanges";

const now = new Date("2026-11-17T11:59:30Z");

const slot = (
  startsAt: string,
  endsAt: string,
  bookings: [string, string][] = [],
): LocationAvailability => ({
  id: startsAt,
  startsAt,
  endsAt,
  bookings: bookings.map(([s, e]) => ({ startsAt: s, endsAt: e })),
});

const iso = (ranges: { startsAt: Date; endsAt: Date }[]) =>
  ranges.map((r) => [r.startsAt.toISOString(), r.endsAt.toISOString()]);

describe("freeRanges", () => {
  it("renvoie un créneau libre tel quel", () => {
    expect(
      iso(
        freeRanges([slot("2026-11-21T14:00:00Z", "2026-11-21T18:00:00Z")], now),
      ),
    ).toEqual([["2026-11-21T14:00:00.000Z", "2026-11-21T18:00:00.000Z"]]);
  });

  it("fusionne deux créneaux qui se suivent, même dans le désordre", () => {
    const slots = [
      slot("2026-11-21T18:00:00Z", "2026-11-21T23:00:00Z"),
      slot("2026-11-21T14:00:00Z", "2026-11-21T18:00:00Z"),
    ];

    expect(iso(freeRanges(slots, now))).toEqual([
      ["2026-11-21T14:00:00.000Z", "2026-11-21T23:00:00.000Z"],
    ]);
  });

  it("retire les réservations, y compris à cheval sur le début", () => {
    const slots = [
      slot("2026-11-21T14:00:00Z", "2026-11-21T23:00:00Z", [
        ["2026-11-21T13:00:00Z", "2026-11-21T15:00:00Z"],
        ["2026-11-21T18:00:00Z", "2026-11-21T20:00:00Z"],
      ]),
    ];

    expect(iso(freeRanges(slots, now))).toEqual([
      ["2026-11-21T15:00:00.000Z", "2026-11-21T18:00:00.000Z"],
      ["2026-11-21T20:00:00.000Z", "2026-11-21T23:00:00.000Z"],
    ]);
  });

  it("supprime un créneau entièrement réservé", () => {
    const slots = [
      slot("2026-11-21T14:00:00Z", "2026-11-21T18:00:00Z", [
        ["2026-11-21T14:00:00Z", "2026-11-21T18:00:00Z"],
      ]),
    ];

    expect(freeRanges(slots, now)).toEqual([]);
  });

  it("coupe la partie déjà passée et ignore les créneaux terminés", () => {
    const slots = [
      slot("2026-11-17T08:00:00Z", "2026-11-17T10:00:00Z"),
      slot("2026-11-17T10:00:00Z", "2026-11-17T16:00:00Z"),
    ];

    expect(iso(freeRanges(slots, now))).toEqual([
      ["2026-11-17T12:00:00.000Z", "2026-11-17T16:00:00.000Z"],
    ]);
  });
});
