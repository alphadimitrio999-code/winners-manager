
import React, { useEffect, useState } from "react";
import { dbPromise } from "./database";
import {
  getClients,
  saveClient,
  archiveClient,
  getClientHistory
} from "./clients";
import "./styles.css";

const modules = [
  ["dashboard", "Tableau de bord", "▦"],
  ["clients", "Clients", "♙"],
  ["services", "Prestations", "▣"],
  ["projects", "Projets", "◫"],
  ["planning", "Planning", "▤"],
  ["quotes", "Devis", "▧"],
  ["invoices", "Factures", "▤"],
  ["finance", "Trésorerie", "◈"],
  ["statistics", "Statistiques", "▥"],
  ["team", "Équipe", "♧"]
];

function App() {
  const [ready, setReady] = useState(false);
  const [logged, setLogged] = useState(false);
  const [password, setPassword] = useState("");
  const [active, setActive] = useState("dashboard");
  const [data, setData] = useState({});
  const [clientView, setClientView] = useState("active");
  const [historyClient, setHistoryClient] = useState(null);
const [clientHistory, setClientHistory] = useState([]);
  const [form, setForm] = useState("");
  const [record, setRecord] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    async function init() {
      const db = await dbPromise;
      const savedPassword = await db.get("settings", "password");
      if (!savedPassword) {
        await db.put("settings", "1234", "password");
      }
      await refresh(db);
      setReady(true);
    }
    init().catch(() => setError("Impossible d'ouvrir la base locale."));
  }, []);

  async function refresh(db = null) {
    const database = db || await dbPromise;
    const result = {};
    for (const [id] of modules) {
      if (id !== "dashboard" && id !== "statistics") {
        result[id] = await database.getAll(id);
      }
    }
    setData(result);
  }

  async function login(e) {
    e.preventDefault();
    const db = await dbPromise;
    const saved = await db.get("settings", "password");
    if (password === saved) {
      setLogged(true);
      setError("");
    } else {
      setError("Mot de passe incorrect.");
    }
  }



async function save(e) {
  e.preventDefault();

  const db = await dbPromise;
  const now = new Date().toISOString();

  if (active === "clients") {
    await saveClient(record);
  } else if (active === "services") {
    const service = {
      ...record,
      name: record.name.trim(),
      category: record.category || "Autre",
      description: record.description || "",
      price: Number(record.price || 0),
      cost: Number(record.cost || 0),
      duration: Number(record.duration || 0),
      status: record.status || "actif",
      createdAt: record.createdAt || now,
      updatedAt: now
    };

    if (record.id) {
      await db.put("services", service);
    } else {
      const id = await db.add("services", service);

      await db.put("services", {
        ...service,
        id,
        reference: `PRE-${String(id).padStart(4, "0")}`
      });
    }
  } else {
    await db.add(active, {
      ...record,
      createdAt: now
    });
  }

  setRecord({});
  setForm("");
  await refresh(db);
}



  async function remove(id) {
  if (!confirm(
    active === "clients"
      ? "Archiver cette fiche client ?"
      : "Supprimer cet élément ?"
  )) return;

  const db = await dbPromise;

  if (active === "clients") {
    await archiveClient(id);
  } else {
    await db.delete(active, id);
  }

  await refresh(db);
}

  async function backup() {
    const db = await dbPromise;
    const backupData = {};
    for (const [id] of modules) {
      if (id !== "dashboard" && id !== "statistics") {
        backupData[id] = await db.getAll(id);
      }
    }
    const blob = new Blob([JSON.stringify(backupData, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "winners-manager-sauvegarde.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  const current = modules.find(m => m[0] === active);
  const items = data[active] || [];
  const visibleItems = active === "clients"
  ? items.filter(item =>
      clientView === "active"
        ? !item.archivedAt
        : Boolean(item.archivedAt)
    )
  : items;

  if (!ready) return <div className="loading">Chargement...</div>;

  if (!logged) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={login}>
          <div className="brand-mark">W</div>
          <h1>WINNERS MANAGER</h1>
          <p>Gestion professionnelle Winners FILMS</p>
          <label>Mot de passe administrateur</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Mot de passe"
            required
          />
          {error && <div className="error">{error}</div>}
          <button>Ouvrir mon espace</button>
          <small>Premier accès : 1234 — à changer ensuite</small>
        </form>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">W</div>
          <div><strong>WINNERS</strong><small>MANAGER</small></div>
        </div>
        <nav>
          {modules.map(m => (
            <button key={m[0]}
              className={active === m[0] ? "nav-item active" : "nav-item"}
              onClick={() => { setActive(m[0]); setForm(""); }}>
              <span>{m[2]}</span>{m[1]}
            </button>
          ))}
        </nav>
        <button className="logout-button" onClick={() => setLogged(false)}>
          ↪ Déconnexion
        </button>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div><small>WINNERS FILMS / GESTION</small><h2>{current[1]}</h2></div>
          <div className="user-info"><span>Administrateur</span><div className="avatar">W</div></div>
        </header>

        {active === "dashboard" ? (
          <>
            <section className="welcome">
              <div><h1>Bienvenue dans Winners Manager</h1>
              <p>Pilotez votre activité depuis un seul espace.</p></div>
            </section>
            <section className="stats-grid">
              <Stat title="Clients" value={data.clients?.length || 0} />
              <Stat title="Projets" value={data.projects?.length || 0} />
              <Stat title="Devis" value={data.quotes?.length || 0} />
              <Stat title="Factures" value={data.invoices?.length || 0} />
            </section>
            <section className="panel">
              <h3>Accès rapide</h3>
              <div className="quick-grid">
                {modules.slice(1).map(m => (
                  <button className="quick-item" key={m[0]}
                    onClick={() => setActive(m[0])}>
                    <span>{m[2]}</span>{m[1]}<b>→</b>
                  </button>
                ))}
              </div>
            </section>
          </>
        ) : active === "statistics" ? (
          <section className="panel">
            <h3>Statistiques générales</h3>
            {modules.slice(1, 9).map(m => (
              <p key={m[0]}>{m[1]} : {(data[m[0]] || []).length}</p>
            ))}
          </section>
        ) : (
          <section className="panel module-panel">
            <div className="module-heading">
              {active === "clients" && (
  <div className="client-tabs">
    <button
      className={clientView === "active" ? "active" : ""}
      onClick={() => setClientView("active")}
    >
      Clients actifs
    </button>

    <button
      className={clientView === "archived" ? "active" : ""}
      onClick={() => setClientView("archived")}
    >
      Archives
    </button>
  </div>
)}
              <h3>{current[1]}</h3>
              <button onClick={() => { setForm("new"); setRecord({}); }}>
                + Ajouter
              </button>
            </div>

            
{form === "new" && active === "clients" && (
  <form className="record-form" onSubmit={save}>
    <h3>Nouvelle fiche client</h3>

    <label>Type de client</label>
    <select
      value={record.type || "particulier"}
      onChange={e => setRecord({...record, type:e.target.value})}
    >
      <option value="particulier">Particulier</option>
      <option value="entreprise">Entreprise</option>
    </select>

    {record.type === "entreprise" ? (
      <>
        <label>Raison sociale</label>
        <input required value={record.name || ""}
          onChange={e => setRecord({...record, name:e.target.value})}
          placeholder="Nom de l'entreprise" />

        <label>Nom du contact</label>
        <input value={record.contactName || ""}
          onChange={e => setRecord({...record, contactName:e.target.value})}
          placeholder="Nom du responsable" />

        <label>Fonction du contact</label>
        <input value={record.contactRole || ""}
          onChange={e => setRecord({...record, contactRole:e.target.value})}
          placeholder="Directeur, responsable..." />
      </>
    ) : (
      <>
        <label>Nom complet</label>
        <input required value={record.name || ""}
          onChange={e => setRecord({...record, name:e.target.value})}
          placeholder="Nom et prénom" />
      </>
    )}

    <label>Téléphone</label>
    <input value={record.phone || ""}
      onChange={e => setRecord({...record, phone:e.target.value})}
      placeholder="Numéro de téléphone" />

    <label>WhatsApp</label>
    <input value={record.whatsapp || ""}
      onChange={e => setRecord({...record, whatsapp:e.target.value})}
      placeholder="Numéro WhatsApp" />

    <label>Email</label>
    <input type="email" value={record.email || ""}
      onChange={e => setRecord({...record, email:e.target.value})}
      placeholder="Adresse email" />

    <label>Adresse</label>
    <input value={record.address || ""}
      onChange={e => setRecord({...record, address:e.target.value})}
      placeholder="Ville, quartier, adresse" />

    {record.type === "entreprise" && (
      <>
        <label>Numéro d'identification fiscale</label>
        <input value={record.taxId || ""}
          onChange={e => setRecord({...record, taxId:e.target.value})}
          placeholder="Identifiant fiscal (facultatif)" />
      </>
    )}

    <label>Notes</label>
    <textarea value={record.notes || ""}
      onChange={e => setRecord({...record, notes:e.target.value})}
      placeholder="Informations complémentaires" />

    <button type="submit">Enregistrer le client</button>
    <button type="button" className="secondary-button"
      onClick={() => setForm("")}>Annuler</button>
  
  </form>
)}

{form === "new" && active === "services" && (
  <form className="record-form" onSubmit={save}>
    <h3>Nouvelle prestation</h3>

    <label>Nom de la prestation</label>
    <input
      required
      value={record.name || ""}
      onChange={e => setRecord({...record, name:e.target.value})}
      placeholder="Ex : Couverture vidéo mariage"
    />

    <label>Catégorie</label>
    <select
      value={record.category || "Photo"}
      onChange={e => setRecord({...record, category:e.target.value})}
    >
      <option value="Photo">Photographie</option>
      <option value="Vidéo">Vidéo</option>
      <option value="Photo + Vidéo">Photo et vidéo</option>
      <option value="Montage">Montage vidéo</option>
      <option value="Drone">Prise de vue drone</option>
      <option value="Autre">Autre</option>
    </select>

    <label>Description</label>
    <textarea
      value={record.description || ""}
      onChange={e => setRecord({...record, description:e.target.value})}
      placeholder="Décris la prestation"
    />

    <label>Prix de vente (FCFA)</label>
    <input
      type="number"
      min="0"
      value={record.price || ""}
      onChange={e => setRecord({...record, price:e.target.value})}
    />

    <label>Coût estimé de production (FCFA)</label>
    <input
      type="number"
      min="0"
      value={record.cost || ""}
      onChange={e => setRecord({...record, cost:e.target.value})}
    />

    <label>Durée estimée (heures)</label>
    <input
      type="number"
      min="0"
      value={record.duration || ""}
      onChange={e => setRecord({...record, duration:e.target.value})}
    />

    <label>Statut</label>
    <select
      value={record.status || "actif"}
      onChange={e => setRecord({...record, status:e.target.value})}
    >
      <option value="actif">Actif</option>
      <option value="inactif">Inactif</option>
    </select>

    <button type="submit">Enregistrer la prestation</button>
    <button
      type="button"
      className="secondary-button"
      onClick={() => {
        setForm("");
        setRecord({});
      }}
    >
      Annuler
    </button>
  </form>
)}




            {items.length === 0 ? <p>Aucune donnée enregistrée.</p> :
              visibleItems.map(item => (
                
<div className="record-row" key={item.id}>
  <div>
    <strong>{item.name}</strong>
    {item.reference && (
  <p className="client-reference">{item.reference}</p>
)}

    {active === "clients" ? (
      <>
        <p>
          {item.type === "entreprise" ? "Entreprise" : "Particulier"}
        </p>

        {item.contactName && <p>Contact : {item.contactName}</p>}
        {item.contactRole && <p>Fonction : {item.contactRole}</p>}
        {item.phone && <p>Téléphone : {item.phone}</p>}
        {item.whatsapp && <p>WhatsApp : {item.whatsapp}</p>}
        {item.email && <p>Email : {item.email}</p>}
        {item.address && <p>Adresse : {item.address}</p>}
        {item.taxId && <p>Identifiant fiscal : {item.taxId}</p>}
        {item.notes && <small>{item.notes}</small>}
      </>
    
    ) : active === "services" ? (
      <>
        <p>Catégorie : {item.category || "Autre"}</p>
        {item.description && <p>{item.description}</p>}
        <p>Prix de vente : {Number(item.price || 0).toLocaleString("fr-FR")} FCFA</p>
        <p>Coût de production : {Number(item.cost || 0).toLocaleString("fr-FR")} FCFA</p>
        <p>Durée estimée : {item.duration || 0} heure(s)</p>
        <p>Statut : {item.status === "inactif" ? "Inactif" : "Actif"}</p>
        {item.notes && <small>{item.notes}</small>}
      </>
    ) : (
      <>
        <p>
          {item.reference}
          {item.amount ? " • " + item.amount + " FCFA" : ""}
        </p>
        {item.notes && <small>{item.notes}</small>}
      </>
    )}

  </div>

{active === "services" && (
  <button
    type="button"
    className="secondary-button"
    onClick={() => {
      setRecord({...item});
      setForm("new");
    }}
  >
    Modifier
  </button>
)}
  
{active === "clients" && item.archivedAt ? (
  <button
    type="button"
    onClick={async () => {
  const db = await dbPromise;
  const now = new Date().toISOString();

  const tx = db.transaction(
    ["clients", "auditLogs"],
    "readwrite"
  );

  await tx.objectStore("clients").put({
    ...item,
    archivedAt: null,
    updatedAt: now
  });

  await tx.objectStore("auditLogs").add({
    entityType: "clients",
    entityId: item.id,
    action: "restauration",
    changes: {
      archivedAt: {
        ancienneValeur: item.archivedAt,
        nouvelleValeur: null
      }
    },
    createdAt: now
  });

  await tx.done;
  await refresh(db);
}}
  >
    Restaurer
  </button>
) : (
  <>
    {active === "clients" && (
      <button type="button" onClick={() => {
        setRecord(item);
        setForm("new");
      }}>
        Modifier
      </button>
    )}
    <button
  type="button"
  onClick={async () => {
    const history = await getClientHistory(item.id);
    setClientHistory(history);
    setHistoryClient(item);
  }}
>
  Voir l'historique
</button>

    <button type="button" onClick={() => remove(item.id)}>
      {active === "clients" ? "Archiver" : "Supprimer"}
    </button>
  </>
)}
</div>
                
              ))}
          </section>
        )}
{historyClient && (
  <section className="panel">
    <div className="module-heading">
      <h3>Historique — {historyClient.name}</h3>
      <button
        type="button"
        onClick={() => {
          setHistoryClient(null);
          setClientHistory([]);
        }}
      >
        Fermer
      </button>
    </div>

    {clientHistory.length === 0 ? (
      <p>Aucune opération enregistrée.</p>
    ) : (
      clientHistory.map(log => {
        const actions = {
          modification: "Modification du client",
          archivage: "Client archivé",
          restauration: "Client restauré",
          creation: "Création du client"
        };

        const fields = {
          name: "Nom",
          type: "Type de client",
          phone: "Téléphone",
          whatsapp: "WhatsApp",
          email: "Adresse e-mail",
          address: "Adresse",
          contactName: "Nom du contact",
          contactRole: "Fonction",
          taxId: "Identifiant fiscal",
          notes: "Notes",
          archivedAt: "Statut d'archivage"
        };

        return (
          <div className="record-row" key={log.id}>
            <div>
              <strong>
                {actions[log.action] || "Opération enregistrée"}
              </strong>

              <p>
                {new Date(log.createdAt).toLocaleString("fr-FR")}
              </p>

              {Object.entries(log.changes || {}).map(([field, change]) => (
                <p key={field}>
                  <strong>{fields[field] || field} :</strong>{" "}
                  {String(change.ancienneValeur ?? "—")}
                  {" → "}
                  {String(change.nouvelleValeur ?? "—")}
                </p>
              ))}
            </div>
          </div>
        );
      })
    )}
  </section>
)}

<section className="panel">
  <button className="secondary-button" onClick={backup}>
    Télécharger une sauvegarde
  </button>
</section>

<footer>
  WINNERS MANAGER • WINNERS FILMS • L'audiovisuel autrement
</footer>
</main>
</div>
);
}

function Stat({ title, value }) {
  return (
    <div className="stat-card">
      <p>{title}</p>
      <strong>{value}</strong>
    </div>
  );
}

export default App;
