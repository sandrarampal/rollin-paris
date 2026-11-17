import { ApiError } from "@/api/client";
import { getParticipationErrorMessage } from "./participationError";

describe("getParticipationErrorMessage", () => {
  it.each([
    [
      new ApiError(409, "The session is full", "SESSION_FULL"),
      "Cette séance est complète.",
    ],
    [
      new ApiError(403, "Only the players…", "NOT_A_CAMPAIGN_PLAYER"),
      "Cette séance est réservée aux joueurs de la campagne et aux invités du MJ.",
    ],
    [
      new ApiError(404, "User not found", "USER_NOT_FOUND"),
      "Ce joueur n'existe plus.",
    ],
    [new ApiError(404, "Session not found"), "Cette séance n'existe plus."],
    [new Error("network"), "L'opération a échoué, veuillez réessayer."],
  ])("translates %p", (error, expected) => {
    expect(getParticipationErrorMessage(error)).toBe(expected);
  });
});
