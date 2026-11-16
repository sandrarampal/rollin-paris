import { ApiError } from "@/api/client";
import { getApplicationErrorMessage } from "./applicationError";

describe("getApplicationErrorMessage", () => {
  it.each([
    [
      new ApiError(
        409,
        "You have already applied to this campaign",
        "ALREADY_APPLIED",
      ),
      "Vous avez déjà candidaté à cette campagne.",
    ],
    [
      new ApiError(
        409,
        "You are already a member of this campaign",
        "ALREADY_MEMBER",
      ),
      "Vous êtes déjà membre de cette campagne.",
    ],
    [
      new ApiError(403, "Applications are only accepted on open campaigns"),
      "Cette campagne n'accepte pas de candidatures.",
    ],
    [new ApiError(404, "Campaign not found"), "Cette campagne n'existe plus."],
    [
      new ApiError(400, "message must be shorter"),
      "Données invalides : message must be shorter",
    ],
    [
      new ApiError(409, "This campaign is already full", "CAMPAIGN_FULL"),
      "Cette campagne est complète.",
    ],
    [new ApiError(409, "Conflict"), "L'envoi de la candidature a échoué."],
    [new Error("network"), "L'envoi de la candidature a échoué."],
  ])("maps %p", (error, expected) => {
    expect(getApplicationErrorMessage(error)).toBe(expected);
  });
});
