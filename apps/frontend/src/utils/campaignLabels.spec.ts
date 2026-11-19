import type { Campaign, MyCampaign } from "@/api/types";
import {
  formatRemainingSeats,
  getRemainingSeats,
  splitMyCampaigns,
} from "./campaignLabels";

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

describe("splitMyCampaigns", () => {
  const mine = (
    id: string,
    status: MyCampaign["status"],
    myRole: MyCampaign["myRole"],
  ) => ({ id, status, myRole }) as MyCampaign;

  const campaigns = [
    mine("gm-open", "OPEN", "GAME_MASTER"),
    mine("gm-closed", "CLOSED", "GAME_MASTER"),
    mine("player-open", "OPEN", "PLAYER"),
    mine("player-paused", "PAUSED", "PLAYER"),
    mine("player-done", "COMPLETED", "PLAYER"),
  ];

  const ids = (list: MyCampaign[]) => list.map((c) => c.id);

  it("sépare les campagnes ouvertes des autres", () => {
    const { opened, closed } = splitMyCampaigns(campaigns);
    expect(ids(opened)).toEqual(["gm-open", "player-open"]);
    expect(ids(closed)).toEqual(["gm-closed", "player-paused", "player-done"]);
  });

  it("ne garde que les campagnes du rôle demandé", () => {
    const { opened, closed } = splitMyCampaigns(campaigns, "PLAYER");
    expect(ids(opened)).toEqual(["player-open"]);
    expect(ids(closed)).toEqual(["player-paused", "player-done"]);
  });
});
