import type {
  Asset,
  AvailabilityWindow,
  Contact,
  Loan,
  Id,
  Material,
  Measurement,
  Part,
  Project,
  ProjectPhoto,
  ShoppingItem,
  Task,
  Workspace,
} from "@woodworks/core";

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

export type PhotoWithUrl = ProjectPhoto & {
  /** Short-lived URL to show the image. */
  url: string;
};

export interface NewPhoto {
  workspaceId: Id;
  projectId: Id;
  /** Already resized/compressed by the app; JPEG, PNG or WebP. */
  file: Blob;
  caption?: string;
}

/** Progress photos: the image goes to file storage, the metadata to a table. */
export interface PhotoStore {
  /** Newest first. */
  list(projectId: Id): Promise<PhotoWithUrl[]>;
  upload(input: NewPhoto): Promise<ProjectPhoto>;
  remove(photo: ProjectPhoto): Promise<void>;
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
  /** Sorted by position. */
  tasks: Collection<Task>;
  /** Sorted oldest first. */
  measurements: Collection<Measurement>;
  shopping: Collection<ShoppingItem>;
  /** People you lend to or borrow from. */
  contacts: Collection<Contact>;
  /** Sorted by start date. */
  loans: Collection<Loan>;
  /** Weekly windows when a machine can be used. Sorted by weekday. */
  availability: Collection<AvailabilityWindow>;
  photos: PhotoStore;
}
