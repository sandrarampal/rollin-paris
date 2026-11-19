import type { Campaign } from "@/api";
import {
  fromCampaign,
  initialValues,
  type TCampaignValues,
  toPayload,
  toUpdatePayload,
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

  it.each(["", "a", "  a  "])(
    "refuse le nom %j (moins de 2 caractères)",
    (name) => {
      expect(validate({ ...validValues, name }).name).toBeDefined();
    },
  );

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

  // 0.005 h = 0,3 min : arrondie à 0 minute, elle serait refusée par le back
  it.each(["0", "-2", "abc", "0.005"])(
    "refuse la durée %j",
    (sessionDurationHours) => {
      expect(
        validate({ ...validValues, sessionDurationHours }).sessionDurationHours,
      ).toBeDefined();
    },
  );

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

describe("fromCampaign", () => {
  const campaign: Campaign = {
    id: "c-1",
    name: "Strahd",
    description: null,
    status: "PAUSED",
    maxPlayers: 4,
    averageSessionDuration: 210,
    experienceLevel: null,
    gameMasterId: "gm-1",
    gameSystemId: "system-1",
    updatedAt: "2026-11-19T00:00:00.000Z",
  };

  it("convertit la campagne en valeurs de formulaire", () => {
    expect(fromCampaign(campaign)).toEqual({
      name: "Strahd",
      gameSystemId: "system-1",
      status: "PAUSED",
      experienceLevel: "",
      maxPlayers: "4",
      sessionDurationHours: "3.5",
      description: "",
    });
  });

  it("laisse vides les champs numériques non renseignés", () => {
    const values = fromCampaign({
      ...campaign,
      maxPlayers: null,
      averageSessionDuration: null,
    });
    expect(values.maxPlayers).toBe("");
    expect(values.sessionDurationHours).toBe("");
  });

  it.each([
    [100, "1.67"],
    [1, "0.02"],
    [59, "0.98"],
    [240, "4"],
  ])(
    "affiche %i min en heures arrondies (%s) et les renvoie à l'identique",
    (averageSessionDuration, hours) => {
      const values = fromCampaign({ ...campaign, averageSessionDuration });

      expect(values.sessionDurationHours).toBe(hours);
      expect(toPayload(values).averageSessionDuration).toBe(
        averageSessionDuration,
      );
    },
  );
});

describe("toUpdatePayload", () => {
  it("envoie null pour les champs optionnels vidés", () => {
    expect(toUpdatePayload(validValues)).toEqual({
      name: "La Malédiction de Strahd",
      gameSystemId: "system-1",
      status: "OPEN",
      description: null,
      experienceLevel: null,
      maxPlayers: null,
      averageSessionDuration: null,
    });
  });

  it("conserve les valeurs renseignées", () => {
    const payload = toUpdatePayload({
      ...validValues,
      maxPlayers: "3",
      sessionDurationHours: "2",
      description: "Desc",
      experienceLevel: "EXPERT",
    });
    expect(payload).toMatchObject({
      maxPlayers: 3,
      averageSessionDuration: 120,
      description: "Desc",
      experienceLevel: "EXPERT",
    });
  });
});
