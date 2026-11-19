import { toFilterSearch } from "./urlFilters";

describe("toFilterSearch", () => {
  const params = { name: "q", mine: "mine", fromDay: "from" } as const;

  it("utilise le nom de paramètre de chaque filtre", () => {
    expect(
      toFilterSearch(params, { name: "dragon", fromDay: "2026-11-19" }),
    ).toBe("q=dragon&from=2026-11-19");
  });

  it("écrit un booléen vrai « 1 » et omet les valeurs vides", () => {
    expect(toFilterSearch(params, { mine: true, name: "" })).toBe("mine=1");
    expect(toFilterSearch(params, { mine: false, name: undefined })).toBe("");
  });

  it("ignore les clés qui n'ont pas de paramètre", () => {
    const values = { name: "dragon", status: "OPEN" };
    expect(toFilterSearch(params, values)).toBe("q=dragon");
  });

  it("conserve les paramètres qui ne sont pas des filtres", () => {
    expect(toFilterSearch(params, { mine: true }, "ref=mail&q=old")).toBe(
      "ref=mail&mine=1",
    );
  });
});
