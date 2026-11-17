import { ApiError } from "@/api/client";
import {
  initialValues,
  type TSessionValues,
  toPayload,
  toSubmitErrors,
  validate,
} from "./sessionForm";

const now = new Date("2026-11-17T12:00:00");

const validValues: TSessionValues = {
  ...initialValues,
  title: "Le château de Ravenloft",
  gameSystemId: "system-1",
  locationId: "location-1",
  date: "2026-11-21",
  startTime: "18:00",
  endTime: "22:00",
};

describe("validate", () => {
  it("ne renvoie aucune erreur pour des valeurs valides", () => {
    expect(validate(validValues, now)).toEqual({});
  });

  it("exige les champs obligatoires sur un formulaire vide", () => {
    expect(Object.keys(validate(initialValues, now)).sort()).toEqual([
      "date",
      "endTime",
      "gameSystemId",
      "locationId",
      "startTime",
      "title",
    ]);
  });

  it("n'exige pas de système de jeu pour une séance de campagne", () => {
    const values = { ...validValues, gameSystemId: "", campaignId: "c-1" };

    expect(validate(values, now)).toEqual({});
  });

  it.each(["22:00", "17:00"])(
    "refuse une fin à %s pour un début à 22:00",
    (endTime) => {
      const values = { ...validValues, startTime: "22:00", endTime };

      expect(validate(values, now).endTime).toBeDefined();
    },
  );

  it("refuse une séance qui commence dans le passé", () => {
    const values = { ...validValues, date: "2026-11-17", startTime: "11:00" };

    expect(validate(values, now).startTime).toBeDefined();
  });

  it.each(["0", "2.5", "-1"])("refuse %j joueurs max", (maxPlayers) => {
    expect(
      validate({ ...validValues, maxPlayers }, now).maxPlayers,
    ).toBeDefined();
  });
});

describe("toPayload", () => {
  it("envoie un one-shot avec son système de jeu, sans champs vides", () => {
    expect(toPayload({ ...validValues, theme: "  " })).toEqual({
      title: "Le château de Ravenloft",
      startsAt: new Date("2026-11-21T18:00").toISOString(),
      endsAt: new Date("2026-11-21T22:00").toISOString(),
      status: "DRAFT",
      locationId: "location-1",
      gameSystemId: "system-1",
    });
  });

  it("envoie une séance de campagne sans système de jeu", () => {
    const payload = toPayload({
      ...validValues,
      campaignId: "c-1",
      maxPlayers: "4",
      locationNote: " Table du fond ",
    });

    expect(payload).toMatchObject({
      campaignId: "c-1",
      maxPlayers: 4,
      locationNote: "Table du fond",
    });
    expect(payload).not.toHaveProperty("gameSystemId");
  });
});

describe("toSubmitErrors", () => {
  it("rattache une erreur métier au champ concerné", () => {
    const error = new ApiError(409, "booked", "LOCATION_ALREADY_BOOKED");

    expect(toSubmitErrors(error, false)).toEqual({
      fields: { locationId: "Ce lieu est déjà réservé sur ce créneau." },
      form: null,
    });
  });

  it("rattache un 403 au champ campagne pour une séance de campagne", () => {
    expect(
      toSubmitErrors(new ApiError(403, "forbidden"), true).fields,
    ).toHaveProperty("campaignId");
  });

  it("affiche un 403 au niveau du formulaire pour un one-shot", () => {
    expect(toSubmitErrors(new ApiError(403, "forbidden"), false)).toEqual({
      fields: {},
      form: "Vous n'avez pas le droit de créer cette séance.",
    });
  });

  it("affiche le message du back pour un 400", () => {
    expect(toSubmitErrors(new ApiError(400, "title too short"), false)).toEqual(
      {
        fields: {},
        form: "Données invalides : title too short",
      },
    );
  });

  it.each([new ApiError(500, "boom"), new TypeError("Failed to fetch")])(
    "renvoie un message générique pour %p",
    (error) => {
      expect(toSubmitErrors(error, false)).toEqual({
        fields: {},
        form: "La création de la séance a échoué.",
      });
    },
  );
});
