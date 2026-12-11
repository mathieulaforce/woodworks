import type { Asset, Id, Material, Part, Project, Workspace } from "@woodworks/core";

/** Fields the store fills in itself. */
export type NewRecord<T extends { id: Id }> = Omit<T, "id">;
export type RecordPatch<T extends { id: Id }> = Partial<Omit<T, "id" | "workspaceId">>;

/** CRUD over one kind of record. `list` filters on exact field matches. */
export interface Collection<T extends { id: Id }> {
  list(where: Partial<T>): Promise<T[]>;
  get(id: Id): Promise<T | undefined>;
  create(input: NewRecord<T>): Promise<T>;
  update(id: Id, patch: RecordPatch<T>): Promise<T>;
  remove(id: Id): Promise<void>;
}

/**
 * Everything the apps read and write. Backed by Supabase in production and by
 * local storage in demo mode, so web and mobile never talk to Supabase directly.
 */
export interface WoodworksStore {
  /** "supabase" when signed in to the backend, "local" for the on-device demo. */
  readonly kind: "supabase" | "local";
  listWorkspaces(): Promise<Workspace[]>;
  createWorkspace(name: string): Promise<Workspace>;
  projects: Collection<Project>;
  parts: Collection<Part>;
  materials: Collection<Material>;
  assets: Collection<Asset>;
}
