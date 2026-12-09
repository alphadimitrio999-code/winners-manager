
import { dbPromise } from "./database";

export async function getClients() {
  const db = await dbPromise;
  return db.getAll("clients");
}

export async function getClient(id) {
  const db = await dbPromise;
  return db.get("clients", id);
}

export async function saveClient(client) {
  const db = await dbPromise;
  const now = new Date().toISOString();

  const data = {
    ...client,
    type: client.type || "particulier",
    updatedAt: now
  };

  if (client.id) {
    const existing = await db.get("clients", client.id);

    if (!existing) {
      throw new Error("Client introuvable.");
    }

    await db.put("clients", {
      ...existing,
      ...data,
      createdAt: existing.createdAt
    });

    return client.id;
  }

  const id = await db.add("clients", {
  ...data,
  createdAt: now
});

await db.put("clients", {
  ...data,
  id,
  reference: `CLI-${String(id).padStart(4, "0")}`,
  createdAt: now
});

return id;
}

export async function archiveClient(id) {
  const db = await dbPromise;
  const client = await db.get("clients", id);

  if (!client) {
    throw new Error("Client introuvable.");
  }

  await db.put("clients", {
    ...client,
    archivedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
}
