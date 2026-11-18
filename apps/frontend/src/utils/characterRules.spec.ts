import { ApiError } from "@/api";
import { getCharacterActionError, isCampaignLocked } from "./characterRules";

describe("isCampaignLocked", () => {
  it("ne fige que les campagnes terminées", () => {
    expect(isCampaignLocked({ status: "COMPLETED" })).toBe(true);
    expect(isCampaignLocked({ status: "OPEN" })).toBe(false);
    expect(isCampaignLocked({ status: "PAUSED" })).toBe(false);
  });
});

describe("getCharacterActionError", () => {
  it("privilégie le code métier au statut HTTP", () => {
    const error = new ApiError(409, "", "CAMPAIGN_COMPLETED");
    expect(getCharacterActionError(error, "delete")).toMatch(/supprimé/);
  });

  it("adapte le message 403 à l'action", () => {
    const error = new ApiError(403, "");
    expect(getCharacterActionError(error, "create")).toMatch(/joueurs/);
    expect(getCharacterActionError(error, "update")).toMatch(/modifier/);
  });

  it("reprend le détail des erreurs de validation", () => {
    const error = new ApiError(400, "name must be longer");
    expect(getCharacterActionError(error, "create")).toBe(
      "Données invalides : name must be longer",
    );
  });

  it("retombe sur un message générique hors ApiError", () => {
    expect(getCharacterActionError(new Error("réseau"), "update")).toBe(
      "La modification du personnage a échoué.",
    );
  });
});
