import type { SupabaseClient } from "@supabase/supabase-js";
import type { Id, Workspace } from "@woodworks/core";
import {
  assetMapper,
  materialMapper,
  partMapper,
  projectMapper,
  type Mapper,
} from "./mappers";
import type { Collection, WoodworksStore } from "./store";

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
      const rows = check(await query.order("name"));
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
  };
}
