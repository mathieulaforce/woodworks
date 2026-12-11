import type { Id, Material, Part } from "./domain";

/** Parts that share a material and thickness, so they come from the same stock. */
export interface CutListGroup {
  materialId?: Id;
  materialName: string;
  /** Millimetres. */
  thickness: number;
  parts: Part[];
  /** Total number of pieces (sum of quantities). */
  pieces: number;
  /** Total face area of all pieces, in mm². */
  areaMm2: number;
  /** Total volume of all pieces, in mm³. */
  volumeMm3: number;
}

export interface CutList {
  groups: CutListGroup[];
  pieces: number;
  areaMm2: number;
  volumeMm3: number;
}

const UNASSIGNED = "No material";

/**
 * Group a project's parts by material and thickness, largest pieces first, with
 * the area and volume you need to buy. Waste and kerf are not included.
 */
export function buildCutList(parts: readonly Part[], materials: readonly Material[]): CutList {
  const names = new Map(materials.map((m) => [m.id, m.name]));
  const byKey = new Map<string, CutListGroup>();

  for (const part of parts) {
    const key = `${part.materialId ?? ""}|${part.thickness}`;
    let group = byKey.get(key);
    if (!group) {
      group = {
        materialId: part.materialId,
        materialName: (part.materialId && names.get(part.materialId)) || UNASSIGNED,
        thickness: part.thickness,
        parts: [],
        pieces: 0,
        areaMm2: 0,
        volumeMm3: 0,
      };
      byKey.set(key, group);
    }
    const area = part.length * part.width * part.quantity;
    group.parts.push(part);
    group.pieces += part.quantity;
    group.areaMm2 += area;
    group.volumeMm3 += area * part.thickness;
  }

  const groups = [...byKey.values()]
    .map((g) => ({
      ...g,
      parts: [...g.parts].sort((a, b) => b.length * b.width - a.length * a.width),
    }))
    .sort(
      (a, b) => a.materialName.localeCompare(b.materialName) || b.thickness - a.thickness,
    );

  return {
    groups,
    pieces: groups.reduce((n, g) => n + g.pieces, 0),
    areaMm2: groups.reduce((n, g) => n + g.areaMm2, 0),
    volumeMm3: groups.reduce((n, g) => n + g.volumeMm3, 0),
  };
}

/** mm² to m². */
export function squareMetres(areaMm2: number): number {
  return areaMm2 / 1_000_000;
}

/** mm³ to board feet (144 cubic inches). */
export function boardFeet(volumeMm3: number): number {
  return volumeMm3 / (144 * 25.4 ** 3);
}

export interface ShoppingSuggestion {
  materialId?: Id;
  name: string;
  /** Square metres to buy, waste included, rounded up to 0.05 m². */
  quantity: number;
  unit: "m²";
}

/**
 * Turn a cut list into a shopping list: one line per material and thickness,
 * with `waste` (0.2 = 20%) added for offcuts and defects.
 */
export function shoppingFromCutList(list: CutList, waste = 0.2): ShoppingSuggestion[] {
  return list.groups.map((g) => ({
    materialId: g.materialId,
    name: `${g.materialName}, ${Number(g.thickness.toFixed(1))} mm`,
    quantity: Math.ceil(squareMetres(g.areaMm2) * (1 + waste) * 20 - 1e-9) / 20,
    unit: "m²",
  }));
}
