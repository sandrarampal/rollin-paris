import type { Campaign } from "@/api/types";
import { formatRemainingSeats, getRemainingSeats } from "./campaignLabels";

const campaign = (maxPlayers: number | null, players?: number): Campaign =>
  ({
    maxPlayers,
    _count: players === undefined ? undefined : { memberships: players },
  }) as Campaign;

describe("getRemainingSeats", () => {
  it.each([
    [campaign(5, 3), 2],
    [campaign(5, 5), 0],
    [campaign(5, 7), 0],
    [campaign(null, 3), null],
    [campaign(0, 3), null],
    [campaign(5), null],
  ])("%p → %p", (input, expected) => {
    expect(getRemainingSeats(input)).toBe(expected);
  });
});

describe("formatRemainingSeats", () => {
  it.each([
    [2, 5, "2 places restantes sur 5"],
    [1, 5, "1 place restante sur 5"],
    [0, 5, "Complet (5 joueurs)"],
  ])("%p sur %p", (remaining, max, expected) => {
    expect(formatRemainingSeats(remaining, max)).toBe(expected);
  });
});
