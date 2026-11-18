import type { Character } from "@/api";
import {
  fromCharacter,
  initialValues,
  type TCharacterValues,
  toPayload,
  toUpdatePayload,
  validate,
} from "./characterForm";

const validValues: TCharacterValues = { ...initialValues, name: "Onyx" };

const makeCharacter = (overrides: Partial<Character> = {}): Character => ({
  id: "char-1",
  name: "Onyx",
  class: null,
  race: null,
  level: null,
  bio: null,
  stats: null,
  campaignId: "c-1",
  playerId: "p-1",
  player: { id: "p-1", pseudo: "Joueur" },
  ...overrides,
});

describe("validate", () => {
  it("n'exige que le nom", () => {
    expect(validate(validValues)).toEqual({});
    expect(Object.keys(validate(initialValues))).toEqual(["name"]);
  });

  it.each(["0", "1.5", "abc"])("refuse le niveau %j", (level) => {
    expect(validate({ ...validValues, level }).level).toBeDefined();
  });

  it.each([
    [[{ name: "", value: "3" }]],
    [[{ name: "force", value: "" }]],
    [[{ name: "force", value: "abc" }]],
    [
      [
        { name: "Force", value: "1" },
        { name: " force ", value: "2" },
      ],
    ],
  ])("refuse les caractéristiques %j", (stats) => {
    expect(validate({ ...validValues, stats }).stats).toBeDefined();
  });
});

describe("toPayload", () => {
  it("n'envoie pas les champs vides", () => {
    expect(toPayload({ ...validValues, level: "" }, "c-1")).toEqual({
      name: "Onyx",
      campaignId: "c-1",
    });
  });

  it("convertit niveau et caractéristiques en nombres", () => {
    const payload = toPayload(
      { ...validValues, level: "3", stats: [{ name: " force ", value: "-1" }] },
      "c-1",
    );
    expect(payload).toMatchObject({ level: 3, stats: { force: -1 } });
  });
});

describe("toUpdatePayload", () => {
  it("efface les champs vidés et n'envoie pas la campagne", () => {
    expect(toUpdatePayload({ ...validValues, level: "" })).toEqual({
      name: "Onyx",
      class: null,
      race: null,
      level: null,
      bio: null,
      stats: {},
    });
  });

  it("renvoie à l'identique un personnage non modifié", () => {
    const character = makeCharacter({
      class: "Mage",
      level: 2,
      stats: { force: 8 },
    });

    expect(toUpdatePayload(fromCharacter(character))).toEqual({
      name: "Onyx",
      class: "Mage",
      race: null,
      level: 2,
      bio: null,
      stats: { force: 8 },
    });
  });
});
