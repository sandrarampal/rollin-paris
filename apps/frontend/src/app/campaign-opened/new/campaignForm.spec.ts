import {
  initialValues,
  type TCampaignValues,
  toPayload,
  validate,
} from "./campaignForm";

const validValues: TCampaignValues = {
  ...initialValues,
  name: "La Malédiction de Strahd",
  gameSystemId: "system-1",
};

describe("validate", () => {
  it("ne renvoie aucune erreur pour des valeurs valides", () => {
    expect(validate(validValues)).toEqual({});
  });

  it("exige le nom et le système de jeu sur un formulaire vide", () => {
    const errors = validate(initialValues);

    expect(Object.keys(errors).sort()).toEqual(["gameSystemId", "name"]);
  });

  it.each(["", "a", "  a  "])("refuse le nom %j (moins de 2 caractères)", (name) => {
    expect(validate({ ...validValues, name }).name).toBeDefined();
  });

  it("accepte un nom de 2 caractères", () => {
    expect(validate({ ...validValues, name: "ab" }).name).toBeUndefined();
  });

  it.each(["0", "-1", "2.5", "abc"])(
    "refuse le nombre de joueurs %j",
    (maxPlayers) => {
      expect(validate({ ...validValues, maxPlayers }).maxPlayers).toBeDefined();
    },
  );

  it("accepte un nombre de joueurs entier positif", () => {
    expect(
      validate({ ...validValues, maxPlayers: "1" }).maxPlayers,
    ).toBeUndefined();
  });

  it.each(["0", "-2", "abc"])("refuse la durée %j", (sessionDurationHours) => {
    expect(
      validate({ ...validValues, sessionDurationHours }).sessionDurationHours,
    ).toBeDefined();
  });

  it("accepte une durée décimale positive", () => {
    expect(
      validate({ ...validValues, sessionDurationHours: "0.5" })
        .sessionDurationHours,
    ).toBeUndefined();
  });
});

describe("toPayload", () => {
  it("n'envoie que les champs obligatoires quand les optionnels sont vides", () => {
    expect(toPayload({ ...validValues, description: "   " })).toEqual({
      name: "La Malédiction de Strahd",
      gameSystemId: "system-1",
      status: "OPEN",
    });
  });

  it("supprime les espaces autour du nom et de la description", () => {
    const payload = toPayload({
      ...validValues,
      name: "  Strahd  ",
      description: "  Barovie  ",
    });

    expect(payload.name).toBe("Strahd");
    expect(payload.description).toBe("Barovie");
  });

  it("convertit les champs numériques et le niveau", () => {
    const payload = toPayload({
      ...validValues,
      status: "CLOSED",
      experienceLevel: "EXPERT",
      maxPlayers: "5",
      sessionDurationHours: "4",
    });

    expect(payload).toMatchObject({
      status: "CLOSED",
      experienceLevel: "EXPERT",
      maxPlayers: 5,
      averageSessionDuration: 240,
    });
  });

  it("arrondit la durée à la minute", () => {
    expect(
      toPayload({ ...validValues, sessionDurationHours: "1.33" })
        .averageSessionDuration,
    ).toBe(80);
  });
});
