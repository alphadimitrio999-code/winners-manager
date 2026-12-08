
import React, { useEffect, useState } from "react";
import { dbPromise } from "./database";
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

const dbPromise = openDB("winners-manager", 1, {
  upgrade(db) {
    ["clients", "services", "projects", "planning", "quotes",
     "invoices", "finance", "team"].forEach(name => {
      if (!db.objectStoreNames.contains(name)) {
        db.createObjectStore(name, { keyPath: "id", autoIncrement: true });
      }
    });
    if (!db.objectStoreNames.contains("settings")) {
      db.createObjectStore("settings");
    }
  }
});

function App() {
  const [ready, setReady] = useState(false);
  const [logged, setLogged] = useState(false);
  const [password, setPassword] = useState("");
  const [active, setActive] = useState("dashboard");
  const [data, setData] = useState({});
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
    await db.add(active, {
      ...record,
      createdAt: new Date().toISOString()
    });
    setRecord({});
    setForm("");
    await refresh(db);
  }

  async function remove(id) {
    if (!confirm("Supprimer cet élément ?")) return;
    const db = await dbPromise;
    await db.delete(active, id);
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
              <h3>{current[1]}</h3>
              <button onClick={() => { setForm("new"); setRecord({}); }}>
                + Ajouter
              </button>
            </div>

            {form === "new" && (
              <form className="record-form" onSubmit={save}>
                <label>Nom ou désignation</label>
                <input required value={record.name || ""}
                  onChange={e => setRecord({...record, name:e.target.value})}
                  placeholder="Nom ou désignation" />
                <label>Téléphone / Référence</label>
                <input value={record.reference || ""}
                  onChange={e => setRecord({...record, reference:e.target.value})}
                  placeholder="Téléphone ou référence" />
                <label>Montant (FCFA)</label>
                <input type="number" min="0" value={record.amount || ""}
                  onChange={e => setRecord({...record, amount:e.target.value})}
                  placeholder="Montant" />
                <label>Notes</label>
                <textarea value={record.notes || ""}
                  onChange={e => setRecord({...record, notes:e.target.value})}
                  placeholder="Informations complémentaires" />
                <button type="submit">Enregistrer</button>
                <button type="button" className="secondary-button"
                  onClick={() => setForm("")}>Annuler</button>
              </form>
            )}

            {items.length === 0 ? <p>Aucune donnée enregistrée.</p> :
              items.map(item => (
                <div className="record-row" key={item.id}>
                  <div><strong>{item.name}</strong>
                    <p>{item.reference} {item.amount ? " • " + item.amount + " FCFA" : ""}</p>
                    {item.notes && <small>{item.notes}</small>}
                  </div>
                  <button onClick={() => remove(item.id)}>Supprimer</button>
                </div>
              ))}
          </section>
        )}

        <section className="panel">
          <button className="secondary-button" onClick={backup}>
            Télécharger une sauvegarde
          </button>
        </section>
        <footer>WINNERS MANAGER • WINNERS FILMS • L'audiovisuel autrement</footer>
      </main>
    </div>
  );
}

function Stat({ title, value }) {
  return <div className="stat-card"><p>{title}</p><strong>{value}</strong></div>;
}

export default App;
      
