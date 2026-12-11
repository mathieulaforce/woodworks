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

function compareBy<T>(field: string) {
  return (a: T, b: T): number => {
    const av = (a as Record<string, unknown>)[field];
    const bv = (b as Record<string, unknown>)[field];
    if (typeof av === "number" && typeof bv === "number") return av - bv;
    return String(av ?? "").localeCompare(String(bv ?? ""));
  };
}

function localCollection<T extends { id: Id }>(
  storage: KeyValueStorage,
  key: string,
  onRemove?: (id: Id) => Promise<void>,
  orderBy = "name",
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
        .sort(compareBy<T>(orderBy));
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
      // Cascade (or refuse, by throwing) before the record itself goes.
      await onRemove?.(id);
      write(read().filter((i) => i.id !== id));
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
  const shopping = localCollection<ShoppingItem>(storage, key("shopping"));
  const loans = localCollection<Loan>(storage, key("loans"), undefined, "startsOn");
  const availability = localCollection<AvailabilityWindow>(
    storage,
    key("availability"),
    undefined,
    "weekday",
  );
  const materials = localCollection<Material>(storage, key("materials"), async (id) => {
    for (const p of await parts.list({ materialId: id })) {
      await parts.update(p.id, { materialId: undefined });
    }
    for (const s of await shopping.list({ materialId: id })) {
      await shopping.update(s.id, { materialId: undefined });
    }
  });
  const photos = localPhotos(storage, key);
  const tasks = localCollection<Task>(storage, key("tasks"), undefined, "position");
  const measurements = localCollection<Measurement>(
    storage,
    key("measurements"),
    undefined,
    "createdAt",
  );
  const projects = localCollection<Project>(storage, key("projects"), async (id) => {
    for (const c of [parts, tasks, measurements, shopping] as Collection<{ id: Id }>[]) {
      for (const item of await c.list({ projectId: id } as never)) await c.remove(item.id);
    }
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
    assets: localCollection<Asset>(storage, key("assets"), async (id) => {
      for (const t of await tasks.list({ assetId: id })) await tasks.update(t.id, { assetId: undefined });
      for (const w of await availability.list({ assetId: id })) await availability.remove(w.id);
      for (const l of await loans.list({ assetId: id })) await loans.update(l.id, { assetId: undefined });
    }),
    contacts: localCollection<Contact>(storage, key("contacts"), async (id) => {
      // The database refuses to delete a contact with loans (on delete restrict).
      if ((await loans.list({ contactId: id })).length > 0) {
        throw new Error("This person still has loans; remove those first");
      }
    }),
    loans,
    availability,
    tasks,
    measurements,
    shopping,
    photos: { list: photos.list, upload: photos.upload, remove: photos.remove },
  };
}
