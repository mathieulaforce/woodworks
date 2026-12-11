import { describe, expect, it } from "vitest";
import { boardFeet, buildCutList, squareMetres } from "./cutlist";
import type { Material, Part } from "./domain";

const oak: Material = {
  id: "oak",
  workspaceId: "ws",
  kind: "board",
  name: "Oak",
  quantity: 3,
  unit: "pcs",
  thicknessMm: 20,
};

let seq = 0;
function part(over: Partial<Part>): Part {
  return {
    id: `part-${++seq}`,
    workspaceId: "ws",
    projectId: "p",
    name: "part",
    length: 100,
    width: 100,
    thickness: 20,
    quantity: 1,
    ...over,
  };
}

describe("buildCutList", () => {
  it("groups by material and thickness and sums area and volume", () => {
    const list = buildCutList(
      [
        part({ name: "leg", length: 700, width: 45, thickness: 45, quantity: 4, materialId: "oak" }),
        part({ name: "top", length: 1200, width: 600, materialId: "oak" }),
        part({ name: "apron", length: 1000, width: 80, quantity: 2, materialId: "oak" }),
        part({ name: "back", length: 500, width: 300, thickness: 6 }),
      ],
      [oak],
    );

    expect(list.groups.map((g) => [g.materialName, g.thickness, g.pieces])).toEqual([
      ["No material", 6, 1],
      ["Oak", 45, 4],
      ["Oak", 20, 3],
    ]);
    const oak20 = list.groups[2]!;
    expect(oak20.parts.map((p) => p.name)).toEqual(["top", "apron"]);
    expect(oak20.areaMm2).toBe(1200 * 600 + 2 * 1000 * 80);
    expect(oak20.volumeMm3).toBe(oak20.areaMm2 * 20);
    expect(list.pieces).toBe(8);
  });

  it("returns an empty list for no parts", () => {
    expect(buildCutList([], [])).toEqual({ groups: [], pieces: 0, areaMm2: 0, volumeMm3: 0 });
  });
});

describe("conversions", () => {
  it("converts to m² and board feet", () => {
    expect(squareMetres(1_000_000)).toBe(1);
    // 1 board foot = 12" x 12" x 1".
    expect(boardFeet(304.8 * 304.8 * 25.4)).toBeCloseTo(1, 10);
  });
});
