import type { SupabaseClient } from "@supabase/supabase-js";
import type { Id, Workspace } from "@woodworks/core";
import {
  assetMapper,
  availabilityMapper,
  contactMapper,
  loanMapper,
  materialMapper,
  measurementMapper,
  partMapper,
  photoMapper,
  projectMapper,
  shoppingItemMapper,
  taskMapper,
  type Mapper,
} from "./mappers";
import type { Collection, PhotoStore, WoodworksStore } from "./store";

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

function supabaseCollection<T extends { id: Id }>(
  client: SupabaseClient,
  mapper: Mapper<T>,
): Collection<T> {
  const table = () => client.from(mapper.table);
  return {
    async list(where) {
      let query = table().select("*");
      for (const [column, value] of Object.entries(mapper.toRow(where))) {
        query = value === null ? query.is(column, null) : query.eq(column, value);
      }
      const rows = check(await query.order(mapper.orderColumn));
      return (rows ?? []).map((r) => mapper.fromRow(r));
    },
    async get(id) {
      const row = check(await table().select("*").eq("id", id).maybeSingle());
      return row ? mapper.fromRow(row) : undefined;
    },
    async create(input) {
      const row = check(
        await table()
          .insert(mapper.toRow(input as Partial<T>))
          .select()
          .single(),
      );
      return mapper.fromRow(row);
    },
    async update(id, patch) {
      const row = check(
        await table()
          .update(mapper.toRow(patch as Partial<T>))
          .eq("id", id)
          .select()
          .single(),
      );
      return mapper.fromRow(row);
    },
    async remove(id) {
      check(await table().delete().eq("id", id));
    },
  };
}

const BUCKET = "photos";
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function supabasePhotos(client: SupabaseClient): PhotoStore {
  const bucket = () => client.storage.from(BUCKET);
  return {
    async list(projectId) {
      const rows = check(
        await client
          .from(photoMapper.table)
          .select("*")
          .eq("project_id", projectId)
          .order("taken_at", { ascending: false }),
      );
      const photos = (rows ?? []).map((r) => photoMapper.fromRow(r));
      if (photos.length === 0) return [];
      const signed = check(
        await bucket().createSignedUrls(
          photos.map((p) => p.storagePath),
          60 * 60,
        ),
      );
      const urls = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
      return photos.map((p) => ({ ...p, url: urls.get(p.storagePath) ?? "" }));
    },
    async upload({ workspaceId, projectId, file, caption }) {
      const ext = EXTENSIONS[file.type];
      if (!ext) throw new Error("Photos must be JPEG, PNG or WebP");
      // The first folder must be the workspace id: storage policies check it.
      const path = `${workspaceId}/${projectId}/${globalThis.crypto.randomUUID()}.${ext}`;
      check(await bucket().upload(path, file, { contentType: file.type }));
      const result = await client
        .from(photoMapper.table)
        .insert(photoMapper.toRow({ workspaceId, projectId, storagePath: path, caption }))
        .select()
        .single();
      if (result.error) {
        await bucket().remove([path]);
        throw new Error(result.error.message);
      }
      return photoMapper.fromRow(result.data);
    },
    async remove(photo) {
      check(await client.from(photoMapper.table).delete().eq("id", photo.id));
      check(await bucket().remove([photo.storagePath]));
    },
  };
}

/** Store backed by Supabase; Row Level Security limits it to the signed-in user's workspaces. */
export function createSupabaseStore(client: SupabaseClient): WoodworksStore {
  return {
    kind: "supabase",
    async listWorkspaces() {
      const rows = check(await client.from("workspaces").select("id, name").order("created_at"));
      return rows as Workspace[];
    },
    async createWorkspace(name) {
      const id = check(await client.rpc("create_workspace", { ws_name: name })) as Id;
      return { id, name };
    },
    projects: supabaseCollection(client, projectMapper),
    parts: supabaseCollection(client, partMapper),
    materials: supabaseCollection(client, materialMapper),
    assets: supabaseCollection(client, assetMapper),
    tasks: supabaseCollection(client, taskMapper),
    measurements: supabaseCollection(client, measurementMapper),
    shopping: supabaseCollection(client, shoppingItemMapper),
    contacts: supabaseCollection(client, contactMapper),
    loans: supabaseCollection(client, loanMapper),
    availability: supabaseCollection(client, availabilityMapper),
    photos: supabasePhotos(client),
  };
}
