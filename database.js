
import { openDB } from "idb";

const DB_NAME = "winners-manager";
const DB_VERSION = 2;

const legacyStores = [
  "clients",
  "services",
  "projects",
  "planning",
  "quotes",
  "invoices",
  "finance",
  "team"
];

const newStores = {
  quoteItems: ["quoteId", "serviceId"],
  invoiceItems: ["invoiceId", "serviceId"],
  payments: ["invoiceId", "clientId"],
  expenses: ["projectId", "date"],
  auditLogs: ["entityType", "entityId", "createdAt"],
  quoteVersions: ["quoteId", "createdAt"],
  invoiceVersions: ["invoiceId", "createdAt"]
};

export const dbPromise = openDB(DB_NAME, DB_VERSION, {
  upgrade(db) {
    // Créer les anciennes tables uniquement si elles n'existent pas.
    for (const name of legacyStores) {
      if (!db.objectStoreNames.contains(name)) {
        db.createObjectStore(name, {
          keyPath: "id",
          autoIncrement: true
        });
      }
    }

    // Conserver la structure historique des paramètres.
    if (!db.objectStoreNames.contains("settings")) {
      db.createObjectStore("settings");
    }

    // Ajouter les nouvelles tables sans effacer les anciennes.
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
