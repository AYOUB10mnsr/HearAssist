import Icon, { Logo } from "./Icon.jsx";

const ITEMS = [
  { id: "home", label: "Accueil", icon: "home" },
  { id: "history", label: "Historique", icon: "clock" },
  { id: "sounds", label: "Sons importants", icon: "bell" },
  { id: "settings", label: "Paramètres", icon: "gear" },
];

export default function Sidebar({ page, setPage }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <Logo size={72} />
        <div className="brand-name">
          Hear<span>Assist</span>
        </div>
        <div className="brand-tag">Écouter · Comprendre · Protéger</div>
      </div>

      <nav className="nav" aria-label="Navigation principale">
        {ITEMS.map((it) => (
          <button
            key={it.id}
            className={"nav-item" + (page === it.id ? " active" : "")}
            aria-current={page === it.id ? "page" : undefined}
            onClick={() => setPage(it.id)}
          >
            <Icon name={it.icon} size={24} />
            <span>{it.label}</span>
          </button>
        ))}
      </nav>

      <div className="side-bottom">
        <div className="side-wave" aria-hidden="true" />
        <div className="side-note">
          <Icon name="heart" size={30} />
          <span>
            Pour une
            <br />
            accessibilité meilleure
          </span>
        </div>
      </div>
    </aside>
  );
}
