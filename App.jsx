
import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import "./styles.css";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);

const modules = [
  { id: "dashboard", label: "Tableau de bord", icon: "▦" },
  { id: "clients", label: "Clients", icon: "♙" },
  { id: "services", label: "Prestations", icon: "▣" },
  { id: "projects", label: "Projets", icon: "◫" },
  { id: "planning", label: "Planning", icon: "▤" },
  { id: "quotes", label: "Devis", icon: "▧" },
  { id: "invoices", label: "Factures", icon: "▤" },
  { id: "finance", label: "Trésorerie", icon: "◈" },
  { id: "statistics", label: "Statistiques", icon: "▥" },
  { id: "team", label: "Équipe", icon: "♧" }
];

function App() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [active, setActive] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [stats, setStats] = useState({
    clients: 0,
    projects: 0,
    invoices: 0
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
      }
    );

    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadStats();
  }, [session]);

  async function loadStats() {
    const tables = ["clients", "projects", "invoices"];
    const results = await Promise.all(
      tables.map((table) =>
        supabase.from(table).select("*", { count: "exact", head: true })
      )
    );

    setStats({
      clients: results[0].count || 0,
      projects: results[1].count || 0,
      invoices: results[2].count || 0
    });
  }

  async function login(e) {
    e.preventDefault();
    setBusy(true);
    setError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) setError(error.message);
    setBusy(false);
  }

  async function logout() {
    await supabase.auth.signOut();
    setActive("dashboard");
  }

  if (loading) {
    return <div className="loading">Chargement de Winners Manager...</div>;
  }

  if (!session) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={login}>
          <div className="brand-mark">W</div>
          <h1>WINNERS MANAGER</h1>
          <p>Votre espace de gestion professionnelle</p>

          <label>Adresse e-mail</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Votre adresse e-mail"
            required
          />

          <label>Mot de passe</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Votre mot de passe"
            required
          />

          {error && <div className="error">{error}</div>}

          <button disabled={busy}>
            {busy ? "Connexion..." : "Se connecter"}
          </button>

          <small>WINNERS FILMS • Gestion interne</small>
        </form>
      </div>
    );
  }

  const current = modules.find((m) => m.id === active);

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">W</div>
          <div>
            <strong>WINNERS</strong>
            <small>MANAGER</small>
          </div>
        </div>

        <nav>
          {modules.map((item) => (
            <button
              key={item.id}
              className={active === item.id ? "nav-item active" : "nav-item"}
              onClick={() => setActive(item.id)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <button className="logout-button" onClick={logout}>
          ↪ Déconnexion
        </button>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <small>WINNERS FILMS / GESTION</small>
            <h2>{current?.label}</h2>
          </div>
          <div className="user-info">
            <span>Administrateur</span>
            <div className="avatar">
              {(session.user.email || "W")[0].toUpperCase()}
            </div>
          </div>
        </header>

        {active === "dashboard" ? (
          <>
            <section className="welcome">
              <div>
                <h1>Bienvenue dans Winners Manager</h1>
                <p>Pilotez votre activité depuis un seul espace.</p>
              </div>
            </section>

            <section className="stats-grid">
              <StatCard title="Clients" value={stats.clients} icon="♙" />
              <StatCard title="Projets" value={stats.projects} icon="◫" />
              <StatCard title="Factures" value={stats.invoices} icon="▤" />
              <StatCard title="Statut" value="Actif" icon="✓" />
            </section>

            <section className="panel">
              <h3>Accès rapide</h3>
              <div className="quick-grid">
                {modules.slice(1).map((item) => (
                  <button
                    key={item.id}
                    className="quick-item"
                    onClick={() => setActive(item.id)}
                  >
                    <span>{item.icon}</span>
                    {item.label}
                    <b>→</b>
                  </button>
                ))}
              </div>
            </section>
          </>
        ) : (
          <section className="panel module-panel">
            <div className="module-icon">{current?.icon}</div>
            <h2>{current?.label}</h2>
            <p>
              Ce module sera configuré et connecté à votre base de données
              dans les prochaines étapes.
            </p>
            <button className="secondary-button" onClick={() => setActive("dashboard")}>
              Retour au tableau de bord
            </button>
          </section>
        )}

        <footer>
          WINNERS MANAGER • WINNERS FILMS • L'audiovisuel autrement
        </footer>
      </main>
    </div>
  );
}

function StatCard({ title, value, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <p>{title}</p>
      <strong>{value}</strong>
    </div>
  );
}

export default App;
  
