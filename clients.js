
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

    const changes = {};

for (const key of Object.keys(data)) {
  if (["id", "createdAt", "updatedAt", "reference", "archivedAt"].includes(key)) {
    continue;
  }

  if (JSON.stringify(existing[key] ?? null) !== JSON.stringify(data[key] ?? null)) {
    changes[key] = {
      ancienneValeur: existing[key] ?? null,
      nouvelleValeur: data[key] ?? null
    };
  }
}

const tx = db.transaction(["clients", "auditLogs"], "readwrite");

await tx.objectStore("clients").put({
  ...existing,
  ...data,
  createdAt: existing.createdAt
});

if (Object.keys(changes).length > 0) {
  await tx.objectStore("auditLogs").add({
    entityType: "clients",
    entityId: client.id,
    action: "modification",
    changes,
    createdAt: now
  });
}

await tx.done;

return client.id;
  }

  const tx = db.transaction(
  ["clients", "auditLogs"],
  "readwrite"
);

const id = await tx.objectStore("clients").add({
  ...data,
  createdAt: now
});

const reference = `CLI-${String(id).padStart(4, "0")}`;

await tx.objectStore("clients").put({
  ...data,
  id,
  reference,
  createdAt: now
});

const creationChanges = {};

for (const [key, value] of Object.entries(data)) {
  if (
    !["updatedAt"].includes(key) &&
    value !== undefined &&
    value !== ""
  ) {
    creationChanges[key] = {
      ancienneValeur: null,
      nouvelleValeur: value
    };
  }
}

await tx.objectStore("auditLogs").add({
  entityType: "clients",
  entityId: id,
  action: "creation",
  changes: creationChanges,
  createdAt: now
});

await tx.done;

return id;
}

export async function archiveClient(id) {
  const db = await dbPromise;
  const client = await db.get("clients", id);

  if (!client) {
    throw new Error("Client introuvable.");
  }

  const now = new Date().toISOString();

  const tx = db.transaction(
    ["clients", "auditLogs"],
    "readwrite"
  );

  await tx.objectStore("clients").put({
    ...client,
    archivedAt: now,
    updatedAt: now
  });

  await tx.objectStore("auditLogs").add({
    entityType: "clients",
    entityId: id,
    action: "archivage",
    changes: {
      archivedAt: {
        ancienneValeur: null,
        nouvelleValeur: now
      }
    },
    createdAt: now
  });

  await tx.done;
}
export async function getClientHistory(clientId) {
  const db = await dbPromise;

  const logs = await db.getAllFromIndex(
    "auditLogs",
    "entityId",
    clientId
  );

  return logs
    .filter(log => log.entityType === "clients")
    .sort((a, b) =>
      new Date(b.createdAt) - new Date(a.createdAt)
    );
}
