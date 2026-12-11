import type { Asset, Id, Material, Part, Project, Workspace } from "@woodworks/core";
import type { Collection, WoodworksStore } from "./store";

/** The subset of `localStorage` the local store needs; React Native can pass an adapter. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function memoryStorage(): KeyValueStorage {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

/** UUID v4; falls back to Math.random where `crypto.randomUUID` is missing (older React Native). */
function newId(): Id {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function byName<T>(a: T, b: T): number {
  const an = (a as { name?: string }).name ?? "";
  const bn = (b as { name?: string }).name ?? "";
  return an.localeCompare(bn);
}

function localCollection<T extends { id: Id }>(
  storage: KeyValueStorage,
  key: string,
  onRemove?: (id: Id) => Promise<void>,
): Collection<T> {
  const read = (): T[] => JSON.parse(storage.getItem(key) ?? "[]") as T[];
  const write = (items: T[]) => storage.setItem(key, JSON.stringify(items));
  // JSON drops undefined, which is how an optional field is cleared.
  const clean = (item: T): T => JSON.parse(JSON.stringify(item)) as T;

  return {
    async list(where) {
      const filters = Object.entries(where);
      return read()
        .filter((item) =>
          filters.every(([k, v]) => (item as Record<string, unknown>)[k] === v),
        )
        .sort(byName);
    },
    async get(id) {
      return read().find((i) => i.id === id);
    },
    async create(input) {
      const item = clean({ ...input, id: newId() } as T);
      write([...read(), item]);
      return item;
    },
    async update(id, patch) {
      const items = read();
      const index = items.findIndex((i) => i.id === id);
      if (index < 0) throw new Error(`Not found: ${id}`);
      const item = clean({ ...items[index]!, ...patch, id });
      items[index] = item;
      write(items);
      return item;
    },
    async remove(id) {
      write(read().filter((i) => i.id !== id));
      await onRemove?.(id);
    },
  };
}

/**
 * Store that keeps everything on this device. Used for the demo mode when no
 * Supabase project is configured, and in tests. Mirrors the database's cascades.
 */
export function createLocalStore(storage: KeyValueStorage, prefix = "woodworks"): WoodworksStore {
  const key = (name: string) => `${prefix}:${name}`;
  const parts = localCollection<Part>(storage, key("parts"));
  const materials = localCollection<Material>(storage, key("materials"), async (id) => {
    for (const p of await parts.list({ materialId: id })) {
      await parts.update(p.id, { materialId: undefined });
    }
  });
  const projects = localCollection<Project>(storage, key("projects"), async (id) => {
    for (const p of await parts.list({ projectId: id })) await parts.remove(p.id);
  });
  const workspaces = localCollection<Workspace>(storage, key("workspaces"));

  return {
    kind: "local",
    listWorkspaces: () => workspaces.list({}),
    createWorkspace: (name) => workspaces.create({ name }),
    projects,
    parts,
    materials,
    assets: localCollection<Asset>(storage, key("assets")),
  };
}
