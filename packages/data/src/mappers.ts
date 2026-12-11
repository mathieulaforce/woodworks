import type {
  Asset,
  AvailabilityWindow,
  Contact,
  Loan,
  Material,
  Measurement,
  Part,
  Project,
  ProjectPhoto,
  ShoppingItem,
  Task,
} from "@woodworks/core";

/**
 * Translates between domain objects (camelCase, optional fields) and database
 * rows (snake_case, nulls). One mapper per table keeps the column names in one place.
 */
export interface Mapper<T> {
  table: string;
  /** Column that lists are sorted by, ascending. */
  orderColumn: string;
  fromRow(row: Record<string, unknown>): T;
  /** Converts a full or partial domain object to columns; undefined fields are skipped. */
  toRow(value: Partial<T>): Record<string, unknown>;
}

type Columns<T> = { [K in keyof T]-?: string };

function opt<V>(v: unknown): V | undefined {
  return v === null || v === undefined ? undefined : (v as V);
}

function makeMapper<T>(
  table: string,
  columns: Columns<T>,
  numeric: readonly (keyof T)[] = [],
  orderBy = "name" as keyof T & string,
  parse: Partial<Record<keyof T, (value: unknown) => unknown>> = {},
): Mapper<T> {
  const entries = Object.entries(columns) as [keyof T & string, string][];
  return {
    table,
    orderColumn: columns[orderBy],
    fromRow(row) {
      const out: Record<string, unknown> = {};
      for (const [field, column] of entries) {
        let value = opt(row[column]);
        // Postgres numeric comes back as a string from some drivers.
        if (value !== undefined && numeric.includes(field)) value = Number(value);
        if (value !== undefined && parse[field]) value = parse[field](value);
        if (value !== undefined) out[field] = value;
      }
      return out as T;
    },
    toRow(value) {
      const out: Record<string, unknown> = {};
      for (const [field, column] of entries) {
        if (field in value) {
          const v = (value as Record<string, unknown>)[field];
          // Explicit undefined clears an optional column.
          out[column] = v === undefined ? null : v;
        }
      }
      return out;
    },
  };
}

export const projectMapper = makeMapper<Project>("projects", {
  id: "id",
  workspaceId: "workspace_id",
  name: "name",
  status: "status",
  description: "description",
});

export const partMapper = makeMapper<Part>(
  "parts",
  {
    id: "id",
    workspaceId: "workspace_id",
    projectId: "project_id",
    name: "name",
    length: "length_mm",
    width: "width_mm",
    thickness: "thickness_mm",
    quantity: "quantity",
    materialId: "material_id",
  },
  ["length", "width", "thickness", "quantity"],
);

export const materialMapper = makeMapper<Material>(
  "materials",
  {
    id: "id",
    workspaceId: "workspace_id",
    kind: "kind",
    name: "name",
    quantity: "quantity",
    unit: "unit",
    thicknessMm: "thickness_mm",
    unitCost: "unit_cost",
    location: "location",
    notes: "notes",
  },
  ["quantity", "thicknessMm", "unitCost"],
);

export const assetMapper = makeMapper<Asset>("assets", {
  id: "id",
  workspaceId: "workspace_id",
  kind: "kind",
  name: "name",
  brand: "brand",
  model: "model",
  condition: "condition",
  location: "location",
  notes: "notes",
});

export const photoMapper = makeMapper<ProjectPhoto>(
  "project_photos",
  {
    id: "id",
    workspaceId: "workspace_id",
    projectId: "project_id",
    storagePath: "storage_path",
    caption: "caption",
    takenAt: "taken_at",
  },
  [],
  "takenAt",
);

export const taskMapper = makeMapper<Task>(
  "tasks",
  {
    id: "id",
    workspaceId: "workspace_id",
    projectId: "project_id",
    title: "title",
    done: "done",
    position: "position",
    assetId: "asset_id",
  },
  [],
  "position",
);

export const measurementMapper = makeMapper<Measurement>(
  "measurements",
  {
    id: "id",
    workspaceId: "workspace_id",
    projectId: "project_id",
    label: "label",
    value: "value_mm",
    createdAt: "created_at",
  },
  ["value"],
  "createdAt",
);

export const shoppingItemMapper = makeMapper<ShoppingItem>(
  "shopping_items",
  {
    id: "id",
    workspaceId: "workspace_id",
    projectId: "project_id",
    materialId: "material_id",
    name: "name",
    quantity: "quantity",
    unit: "unit",
    bought: "bought",
  },
  ["quantity"],
);

export const contactMapper = makeMapper<Contact>("contacts", {
  id: "id",
  workspaceId: "workspace_id",
  name: "name",
  userId: "user_id",
});

export const loanMapper = makeMapper<Loan>(
  "loans",
  {
    id: "id",
    workspaceId: "workspace_id",
    assetName: "asset_name",
    assetId: "asset_id",
    contactId: "contact_id",
    direction: "direction",
    status: "status",
    startsOn: "starts_on",
    dueOn: "due_on",
  },
  [],
  "startsOn",
);

// Postgres `time` comes back as "18:00:00"; the app uses "18:00".
const hhmm = (v: unknown) => String(v).slice(0, 5);

export const availabilityMapper = makeMapper<AvailabilityWindow>(
  "availability_windows",
  {
    id: "id",
    workspaceId: "workspace_id",
    assetId: "asset_id",
    weekday: "weekday",
    startTime: "start_time",
    endTime: "end_time",
    location: "location",
  },
  ["weekday"],
  "weekday",
  { startTime: hhmm, endTime: hhmm },
);
