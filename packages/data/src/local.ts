import type { Asset, Id, Material, Part, Project, ProjectPhoto, Workspace } from "@woodworks/core";
import type { Collection, PhotoStore, WoodworksStore } from "./store";

/** The subset of `localStorage` the local store needs; React Native can pass an adapter. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export function memoryStorage(): KeyValueStorage {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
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

const BASE64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function toBase64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const [a = 0, b = 0, c = 0] = [bytes[i], bytes[i + 1], bytes[i + 2]];
    const n = (a << 16) | (b << 8) | c;
    out += BASE64[(n >> 18) & 63]! + BASE64[(n >> 12) & 63]!;
    out += i + 1 < bytes.length ? BASE64[(n >> 6) & 63]! : "=";
    out += i + 2 < bytes.length ? BASE64[n & 63]! : "=";
  }
  return out;
}

async function toDataUrl(file: Blob): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return `data:${file.type || "application/octet-stream"};base64,${toBase64(bytes)}`;
}

/** Photos as data URLs in the same storage; fine for a demo, too big for real use. */
function localPhotos(storage: KeyValueStorage, key: (name: string) => string): PhotoStore & {
  removeForProject(projectId: Id): Promise<void>;
} {
  const meta = localCollection<ProjectPhoto>(storage, key("photos"));
  const blobKey = (path: string) => key(`photo:${path}`);
  const remove = async (photo: ProjectPhoto) => {
    await meta.remove(photo.id);
    storage.removeItem?.(blobKey(photo.storagePath));
  };
  return {
    async list(projectId) {
      const photos = await meta.list({ projectId });
      return photos
        .sort((a, b) => b.takenAt.localeCompare(a.takenAt))
        .map((p) => ({ ...p, url: storage.getItem(blobKey(p.storagePath)) ?? "" }));
    },
    async upload({ workspaceId, projectId, file, caption }) {
      const storagePath = `${workspaceId}/${projectId}/${newId()}`;
      // Store the image first: if storage is full, no orphan metadata is left.
      storage.setItem(blobKey(storagePath), await toDataUrl(file));
      return meta.create({
        workspaceId,
        projectId,
        storagePath,
        caption,
        takenAt: new Date().toISOString(),
      });
    },
    remove,
    async removeForProject(projectId) {
      for (const p of await meta.list({ projectId })) await remove(p);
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
  const photos = localPhotos(storage, key);
  const projects = localCollection<Project>(storage, key("projects"), async (id) => {
    for (const p of await parts.list({ projectId: id })) await parts.remove(p.id);
    await photos.removeForProject(id);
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
    photos: { list: photos.list, upload: photos.upload, remove: photos.remove },
  };
}
