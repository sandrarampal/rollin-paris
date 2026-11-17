import type { SessionSummary } from "@/api/types";
import {
  formatDayLabel,
  formatSessionSeats,
  formatTimeRange,
  getParticipationLabel,
  groupSessionsByDay,
  parseDateKey,
  toTimeKey,
  toSessionRange,
} from "./sessionLabels";

// Dates construites en heure locale : les tests ne dépendent pas du fuseau
const at = (day: number, hours: number, minutes = 0) =>
  new Date(2026, 10, day, hours, minutes);

const session = (id: string, start: Date): SessionSummary =>
  ({ id, startsAt: start.toISOString() }) as SessionSummary;

describe("parseDateKey", () => {
  it("lit une date valide à minuit heure locale", () => {
    expect(parseDateKey("2026-11-21")).toEqual(new Date(2026, 10, 21));
  });

  it.each(["", "2026-11", "21/11/2026", "2026-02-31"])("rejette %p", (key) => {
    expect(parseDateKey(key)).toBeNull();
  });
});

describe("groupSessionsByDay", () => {
  it("regroupe les séances consécutives d'un même jour", () => {
    const days = groupSessionsByDay([
      session("a", at(21, 14)),
      session("b", at(21, 20)),
      session("c", at(22, 0, 30)),
    ]);

    expect(days.map((day) => [day.key, day.items.map((s) => s.id)])).toEqual(
      [
        ["2026-11-21", ["a", "b"]],
        ["2026-11-22", ["c"]],
      ],
    );
  });

  it("renvoie une liste vide sans séance", () => {
    expect(groupSessionsByDay([])).toEqual([]);
  });
});

describe("formatDayLabel", () => {
  const now = at(17, 10);

  it("nomme aujourd'hui et demain", () => {
    expect(formatDayLabel(at(17, 22), now)).toBe("Aujourd’hui");
    expect(formatDayLabel(at(18, 1), now)).toBe("Demain");
  });

  it("affiche le jour sans l'année en cours", () => {
    expect(formatDayLabel(at(21, 20), now)).toBe("Samedi 21 novembre");
  });

  it("ajoute l'année si elle diffère", () => {
    expect(formatDayLabel(new Date(2027, 0, 9), now)).toBe(
      "Samedi 9 janvier 2027",
    );
  });
});

describe("formatTimeRange", () => {
  it("affiche les heures d'une séance sur une journée", () => {
    expect(
      formatTimeRange(at(21, 20).toISOString(), at(21, 23, 30).toISOString()),
    ).toBe("20:00 – 23:30");
  });

  it("précise la date de fin d'une séance qui passe minuit", () => {
    expect(
      formatTimeRange(at(21, 20).toISOString(), at(22, 2).toISOString()),
    ).toBe("20:00 – 22 nov. 02:00");
  });
});

describe("formatSessionSeats", () => {
  it.each([
    [
      { max: 5, confirmed: 3, pending: 1, remaining: 2 },
      "2 places restantes sur 5",
    ],
    [{ max: 4, confirmed: 4, pending: 0, remaining: 0 }, "Complet (4 joueurs)"],
    [
      { max: null, confirmed: 1, pending: 0, remaining: null },
      "1 joueur confirmé",
    ],
    [
      { max: null, confirmed: 3, pending: 0, remaining: null },
      "3 joueurs confirmés",
    ],
  ])("%p → %p", (seats, expected) => {
    expect(formatSessionSeats(seats)).toBe(expected);
  });
});

describe("getParticipationLabel", () => {
  it("met en avant le rôle de MJ quel que soit le statut", () => {
    expect(
      getParticipationLabel({ role: "GAME_MASTER", status: "CONFIRMED" }),
    ).toBe("Vous êtes MJ");
  });

  it("affiche le statut d'un joueur", () => {
    expect(getParticipationLabel({ role: "PLAYER", status: "PENDING" })).toBe(
      "Participation en attente",
    );
  });
});

describe("toSessionRange", () => {
  const now = at(17, 10);

  it("laisse le back appliquer « maintenant » sans filtre", () => {
    expect(toSessionRange(undefined, undefined, now)).toEqual({
      startsFrom: undefined,
      to: undefined,
    });
  });

  it("ignore un début passé ou du jour", () => {
    expect(toSessionRange("2026-11-17", undefined, now)?.startsFrom).toBeUndefined();
    expect(toSessionRange("2026-11-01", undefined, now)?.startsFrom).toBeUndefined();
  });

  it("part de minuit pour un début futur", () => {
    expect(toSessionRange("2026-11-21", undefined, now)?.startsFrom).toBe(
      new Date(2026, 10, 21).toISOString(),
    );
  });

  it("inclut tout le dernier jour", () => {
    expect(toSessionRange(undefined, "2026-11-21", now)?.to).toBe(
      new Date(2026, 10, 22).toISOString(),
    );
  });

  it("renvoie null pour une plage vide", () => {
    expect(toSessionRange("2026-11-22", "2026-11-21", now)).toBeNull();
    expect(toSessionRange(undefined, "2026-11-16", now)).toBeNull();
  });
});

describe("toTimeKey", () => {
  it("formate l'heure locale sur deux chiffres", () => {
    expect(toTimeKey(new Date(2026, 10, 21, 9, 5))).toBe("09:05");
  });
});
