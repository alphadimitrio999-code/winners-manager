
import { openDB } from "idb";

const DB_NAME = "winners-manager";
const DB_VERSION = 2;

export const dbPromise = openDB(DB_NAME, DB_VERSION, {
  upgrade(db) {
    // Conserver toutes les tables déjà existantes.
    const newStores = {
      quoteItems: ["quoteId", "serviceId"],
      invoiceItems: ["invoiceId", "serviceId"],
      payments: ["invoiceId", "clientId"],
      expenses: ["projectId", "date"],
      auditLogs: ["entityType", "entityId", "createdAt"],
      quoteVersions: ["quoteId", "createdAt"],
      invoiceVersions: ["invoiceId", "createdAt"]
    };

    for (const [name, indexes] of Object.entries(newStores)) {
      if (!db.objectStoreNames.contains(name)) {
        const store = db.createObjectStore(name, {
          keyPath: "id",
          autoIncrement: true
        });

        for (const index of indexes) {
          store.createIndex(index, index, { unique: false });
        }
      }
    }
  }
});
