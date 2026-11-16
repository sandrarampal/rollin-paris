import { ApiError } from "@/api/client";
import { getDecisionErrorMessage } from "./decisionError";

describe("getDecisionErrorMessage", () => {
  it.each([
    [
      new ApiError(409, "This campaign is already full", "CAMPAIGN_FULL"),
      "La campagne est complète : impossible d'accepter un joueur de plus.",
    ],
    [
      new ApiError(409, "The applicant is already a member", "ALREADY_MEMBER"),
      "Ce joueur est déjà membre de la campagne.",
    ],
    [
      new ApiError(
        409,
        "This application has already been decided",
        "ALREADY_DECIDED",
      ),
      "Cette candidature a déjà été traitée. Rechargez la page.",
    ],
    [
      new ApiError(403, "Forbidden"),
      "Seul le MJ peut traiter cette candidature.",
    ],
    [new ApiError(404, "Not found"), "Cette candidature n'existe plus."],
    [new ApiError(409, "Conflict"), "La décision n'a pas pu être enregistrée."],
    [new Error("network"), "La décision n'a pas pu être enregistrée."],
  ])("maps %p", (error, expected) => {
    expect(getDecisionErrorMessage(error)).toBe(expected);
  });
});
