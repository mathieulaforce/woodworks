import { describe, expect, it } from "vitest";
import { materialMapper, partMapper } from "./mappers";

describe("mappers", () => {
  it("maps rows to domain objects, dropping nulls and parsing numerics", () => {
    expect(
      partMapper.fromRow({
        id: "1",
        workspace_id: "ws",
        project_id: "p",
        name: "Leg",
        length_mm: "720",
        width_mm: 45,
        thickness_mm: 45,
        quantity: 4,
        material_id: null,
      }),
    ).toEqual({
      id: "1",
      workspaceId: "ws",
      projectId: "p",
      name: "Leg",
      length: 720,
      width: 45,
      thickness: 45,
      quantity: 4,
    });
  });

  it("maps partial objects to columns, turning explicit undefined into null", () => {
    expect(materialMapper.toRow({ name: "Birch ply", thicknessMm: 18, notes: undefined })).toEqual({
      name: "Birch ply",
      thickness_mm: 18,
      notes: null,
    });
  });
});
