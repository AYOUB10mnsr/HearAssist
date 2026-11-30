import Icon from "./Icon.jsx";
import { LANGS } from "../config.js";

// Décor discret en haut à droite : onde sonore + oreille 
function HeaderArt() {
  return (
    <svg className="header-art" viewBox="0 0 520 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="wave-fade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#38bdf8" stopOpacity="0" />
          <stop offset="0.5" stopColor="#38bdf8" stopOpacity="0.8" />
          <stop offset="1" stopColor="#0ea5c6" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <path
        d="M0 60H40L52 50 62 72 74 34 86 84 98 22 110 94 122 40 134 74 146 52 158 66 170 58 184 62 210 60H300"
        stroke="url(#wave-fade)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g transform="translate(300 -20) scale(2.6)" stroke="#38bdf8" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 28a12 12 0 0 1 24 0c0 6-4 8-6 12s-2 8-8 8-8-4-8-8" />
        <path d="M28 28a4 4 0 0 1 8 0c0 2.4-2 3.2-3 4.8" />
        <path d="M48 18c4 4 4 12 0 16" />
        <path d="M54 12c7 7 7 21 0 28" />
      </g>
    </svg>
  );
}

const MIC_LABEL = { idle: "Microphone inactif", recording: "Microphone actif", paused: "Microphone en pause" };

export default function Header({ status, lang, setLang }) {
  return (
    <header className="header">
            <HeaderArt />
      <div className="hello">
        <h1>
          <span className="hello-1">Bonjour,</span>
          <span className="hello-2">
            Votre espace d’<em>écoute visuelle</em>
          </span>
        </h1>
        <p>Des sons du quotidien, une meilleure autonomie.</p>
      </div>

      <div className="header-tools">
        <div className="pill" role="status">
          <i className={"dot " + status} />
          <Icon name="mic" size={20} />
          <span>{MIC_LABEL[status]}</span>
        </div>

        <label className="pill select-pill">
          <Icon name="globe" size={20} />
          <span className="sr-only">Langue de transcription</span>
          <select value={lang} onChange={(e) => setLang(e.target.value)}>
            {LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
          <Icon name="chevron" size={16} />
        </label>

        <div className="avatar" aria-label="Profil">
          <Icon name="user" size={26} />
        </div>
      </div>
    </header>
  );
}
