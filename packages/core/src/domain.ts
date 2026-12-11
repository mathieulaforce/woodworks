/**
 * Domain types shared by web, mobile and the database layer. They mirror the
 * tables in supabase/migrations; keep both in sync.
 */
export type Id = string;
export type IsoDate = string;

export interface Workspace {
  id: Id;
  name: string;
}

export type ProjectStatus = "idea" | "designing" | "building" | "finishing" | "done" | "on_hold";

export interface Project {
  id: Id;
  workspaceId: Id;
  name: string;
  status: ProjectStatus;
  description?: string;
}

export interface Part {
  id: Id;
  workspaceId: Id;
  projectId: Id;
  name: string;
  /** Millimetres. */
  length: number;
  width: number;
  thickness: number;
  quantity: number;
  materialId?: Id;
}

/** A build step on the project's todo list. */
export interface Task {
  id: Id;
  workspaceId: Id;
  projectId: Id;
  title: string;
  done: boolean;
  /** Sort order, lowest first. */
  position: number;
  /** The machine this step needs. */
  assetId?: Id;
}

/** A quick measurement taken in the shop, e.g. "Opening width". */
export interface Measurement {
  id: Id;
  workspaceId: Id;
  projectId: Id;
  label: string;
  /** Millimetres. */
  value: number;
  createdAt: string;
}

export interface ShoppingItem {
  id: Id;
  workspaceId: Id;
  /** Unset for general shop supplies. */
  projectId?: Id;
  materialId?: Id;
  name: string;
  quantity: number;
  unit: string;
  bought: boolean;
}

/** A progress photo. The image itself lives in file storage at `storagePath`. */
export interface ProjectPhoto {
  id: Id;
  workspaceId: Id;
  projectId: Id;
  storagePath: string;
  caption?: string;
  takenAt: string;
}

export type MaterialKind = "board" | "sheet" | "hardware" | "finish" | "other";

/** Stock on hand: lumber, sheet goods, hardware, finishes. */
export interface Material {
  id: Id;
  workspaceId: Id;
  kind: MaterialKind;
  name: string;
  /** Quantity on hand, counted in `unit` (pcs, m, m2, l...). */
  quantity: number;
  unit: string;
  /** Millimetres, for boards and sheets. */
  thicknessMm?: number;
  /** Cost per `unit`, in the workspace currency. */
  unitCost?: number;
  location?: string;
  notes?: string;
}

export type AssetKind = "machine" | "hand_tool" | "power_tool" | "jig";
export type AssetCondition = "good" | "needs_maintenance" | "broken";

/** A machine, tool or jig the workspace owns. */
export interface Asset {
  id: Id;
  workspaceId: Id;
  kind: AssetKind;
  name: string;
  brand?: string;
  model?: string;
  condition: AssetCondition;
  location?: string;
  notes?: string;
}

/**
 * Someone you lend to or borrow from. Either a registered user (`userId`) or a
 * person without the app whose name you typed in yourself.
 */
export interface Contact {
  id: Id;
  workspaceId: Id;
  name: string;
  userId?: Id;
}

export type LoanDirection = "lent_out" | "borrowed";
export type LoanStatus = "requested" | "active" | "returned" | "cancelled";

export interface Loan {
  id: Id;
  workspaceId: Id;
  assetName: string;
  assetId?: Id;
  contactId: Id;
  direction: LoanDirection;
  status: LoanStatus;
  startsOn: IsoDate;
  dueOn?: IsoDate;
}

/** When a machine can be used, e.g. the school CNC on Tuesdays 18:00 to 21:00. */
export interface AvailabilityWindow {
  id: Id;
  workspaceId: Id;
  assetId: Id;
  /** 0 = Sunday ... 6 = Saturday. */
  weekday: number;
  /** Local time, "HH:MM". */
  startTime: string;
  endTime: string;
  location?: string;
}
