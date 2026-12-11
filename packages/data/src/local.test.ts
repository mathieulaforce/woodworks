import { describe, expect, it } from "vitest";
import { createLocalStore, memoryStorage } from "./local";

async function setup() {
  const store = createLocalStore(memoryStorage());
  const ws = await store.createWorkspace("Shop");
  return { store, ws };
}

describe("local store", () => {
  it("creates, lists, updates and removes records", async () => {
    const { store, ws } = await setup();
    const table = await store.projects.create({ workspaceId: ws.id, name: "Table", status: "idea" });
    await store.projects.create({ workspaceId: ws.id, name: "Bench", status: "building" });
    await store.projects.create({ workspaceId: "other", name: "Not mine", status: "idea" });

    expect((await store.projects.list({ workspaceId: ws.id })).map((p) => p.name)).toEqual([
      "Bench",
      "Table",
    ]);

    const updated = await store.projects.update(table.id, { status: "designing", description: "Oak" });
    expect(updated).toMatchObject({ id: table.id, status: "designing", description: "Oak" });

    const cleared = await store.projects.update(table.id, { description: undefined });
    expect(cleared).not.toHaveProperty("description");

    await store.projects.remove(table.id);
    expect(await store.projects.get(table.id)).toBeUndefined();
  });

  it("cascades like the database", async () => {
    const { store, ws } = await setup();
    const project = await store.projects.create({ workspaceId: ws.id, name: "Shelf", status: "idea" });
    const pine = await store.materials.create({
      workspaceId: ws.id,
      kind: "board",
      name: "Pine",
      quantity: 2,
      unit: "pcs",
    });
    const part = await store.parts.create({
      workspaceId: ws.id,
      projectId: project.id,
      name: "Side",
      length: 800,
      width: 200,
      thickness: 18,
      quantity: 2,
      materialId: pine.id,
    });

    await store.materials.remove(pine.id);
    expect((await store.parts.get(part.id))?.materialId).toBeUndefined();

    await store.projects.remove(project.id);
    expect(await store.parts.list({ projectId: project.id })).toEqual([]);
  });

  it("persists through the storage it was given", async () => {
    const storage = memoryStorage();
    const ws = await createLocalStore(storage).createWorkspace("Garage");
    expect(await createLocalStore(storage).listWorkspaces()).toEqual([ws]);
  });
});
