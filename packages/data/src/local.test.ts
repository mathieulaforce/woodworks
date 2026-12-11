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

describe("local photos", () => {
  it("stores the image as a data URL and cleans up with the project", async () => {
    const { store, ws } = await setup();
    const project = await store.projects.create({ workspaceId: ws.id, name: "Box", status: "building" });
    const file = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" });

    const photo = await store.photos.upload({ workspaceId: ws.id, projectId: project.id, file, caption: "Glue-up" });
    const [listed] = await store.photos.list(project.id);
    expect(listed).toMatchObject({ id: photo.id, caption: "Glue-up", url: "data:image/jpeg;base64,/9j/" });

    await store.projects.remove(project.id);
    expect(await store.photos.list(project.id)).toEqual([]);
  });
});

describe("shop lists", () => {
  it("keeps tasks in position order and measurements oldest first", async () => {
    const { store, ws } = await setup();
    const projectId = (await store.projects.create({ workspaceId: ws.id, name: "Stool", status: "building" })).id;
    const base = { workspaceId: ws.id, projectId, done: false };
    await store.tasks.create({ ...base, title: "Sand", position: 2 });
    await store.tasks.create({ ...base, title: "Cut legs", position: 0 });
    await store.tasks.create({ ...base, title: "Glue up", position: 1 });
    expect((await store.tasks.list({ projectId })).map((t) => t.title)).toEqual(["Cut legs", "Glue up", "Sand"]);

    await store.measurements.create({ workspaceId: ws.id, projectId, label: "B", value: 2, createdAt: "2026-12-11T10:00:00Z" });
    await store.measurements.create({ workspaceId: ws.id, projectId, label: "A", value: 1, createdAt: "2026-12-11T09:00:00Z" });
    expect((await store.measurements.list({ projectId })).map((m) => m.label)).toEqual(["A", "B"]);

    await store.projects.remove(projectId);
    expect(await store.tasks.list({ projectId })).toEqual([]);
    expect(await store.measurements.list({ projectId })).toEqual([]);
  });
});

describe("lending and availability", () => {
  it("refuses to delete a contact with loans, and cleans up after a machine", async () => {
    const { store, ws } = await setup();
    const saw = await store.assets.create({ workspaceId: ws.id, kind: "power_tool", name: "Track saw", condition: "good" });
    const jan = await store.contacts.create({ workspaceId: ws.id, name: "Jan" });
    const loan = await store.loans.create({
      workspaceId: ws.id,
      assetId: saw.id,
      assetName: saw.name,
      contactId: jan.id,
      direction: "lent_out",
      status: "active",
      startsOn: "2026-12-01",
    });
    await store.availability.create({ workspaceId: ws.id, assetId: saw.id, weekday: 2, startTime: "18:00", endTime: "21:00" });

    await expect(store.contacts.remove(jan.id)).rejects.toThrow(/loans/);
    expect(await store.contacts.get(jan.id)).toBeDefined();

    await store.assets.remove(saw.id);
    expect(await store.availability.list({ assetId: saw.id })).toEqual([]);
    expect(await store.loans.get(loan.id)).toMatchObject({ assetName: "Track saw" });
    expect((await store.loans.get(loan.id))?.assetId).toBeUndefined();
  });
});
