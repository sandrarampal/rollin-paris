import { ApiError } from "@/api/client";
import {
  getQuestionErrorMessage,
  isOutdatedQuestionError,
} from "./questionError";

describe("isOutdatedQuestionError", () => {
  it.each([
    [new ApiError(403, "Forbidden"), true],
    [new ApiError(404, "Not found"), true],
    [new ApiError(500, "Server"), false],
    [new Error("network"), false],
  ] as const)("returns %s for %p", (error, expected) => {
    expect(isOutdatedQuestionError(error)).toBe(expected);
  });
});

describe("getQuestionErrorMessage", () => {
  it.each([
    [
      new ApiError(403, "Forbidden"),
      "ask",
      "Vous ne pouvez pas poser de question sur cette campagne.",
    ],
    [
      new ApiError(403, "Forbidden"),
      "edit",
      "Vous ne pouvez plus modifier cette question.",
    ],
    [
      new ApiError(403, "Forbidden"),
      "answer",
      "Seul le MJ peut répondre à cette question.",
    ],
    [
      new ApiError(403, "Forbidden"),
      "delete",
      "Vous ne pouvez pas supprimer cette question.",
    ],
    [new ApiError(404, "Not found"), "ask", "Cette campagne n'existe plus."],
    [new ApiError(404, "Not found"), "edit", "Cette question n'existe plus."],
    [
      new ApiError(500, "Server"),
      "answer",
      "La réponse n'a pas pu être enregistrée.",
    ],
    [new Error("network"), "delete", "La question n'a pas pu être supprimée."],
  ] as const)("maps %p for %s", (error, action, expected) => {
    expect(getQuestionErrorMessage(error, action)).toBe(expected);
  });
});
