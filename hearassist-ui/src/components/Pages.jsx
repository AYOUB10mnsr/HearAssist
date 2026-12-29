import { useState } from "react";
import Icon from "./Icon.jsx";
import { SoundEvent } from "./SoundsCard.jsx";
import { DEFAULTS } from "../config.js";
import { downloadText, fmtClock, fmtDuration, messagesToText, msgTime } from "../utils.js";

export function HistoryPage({ history, setHistory }) {
  const [openId, setOpenId] = useState(null);
  if (!history.length)
    return (
      <section className="card page-card">
        <h2>Historique</h2>
        <p className="empty">
          Aucune session enregistrée. Appuyez sur « Terminer et enregistrer » après une écoute pour la retrouver ici.
        </p>
      </section>
    );
  return (
    <section className="card page-card">
      <h2>Historique</h2>
      <ul className="history">
        {history.map((s) => {
          const open = openId === s.id;
          const date = new Date(s.startedAt);
          return (
            <li key={s.id} className="history-item">
              <button className="history-head" onClick={() => setOpenId(open ? null : s.id)} aria-expanded={open}>
                <strong>
                  {date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} à{" "}
                  {fmtClock(s.startedAt)}
                </strong>
                <span>
                  {s.fileName && `${s.fileName} · `}
                  {s.messages.length} phrases · {fmtDuration(s.duration)}
                </span>
                <Icon name={open ? "shrink" : "expand"} size={18} />
              </button>
              {open && (
                <div className="history-body">
                  {s.messages.map((m) => (
                    <div className="msg-row" key={m.id}>
                      <span className="msg-time">{msgTime(m)}</span>
                      <span className="msg-dot" />
                      <p className="msg" dir="auto">
                        {m.text}
                      </p>
                    </div>
                  ))}
                  <div className="row-actions">
                    <button
                      className="ghost-btn"
                      onClick={() => downloadText(`hearassist-${s.startedAt}.txt`, messagesToText(s.messages))}
                    >
                      <Icon name="download" size={18} /> Exporter .txt
                    </button>
                    <button className="ghost-btn danger" onClick={() => setHistory(history.filter((h) => h.id !== s.id))}>
                      <Icon name="trash" size={18} /> Supprimer
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function SoundsPage({ events, now }) {
  return (
    <section className="card page-card">
      <h2>Sons importants</h2>
      {events.length === 0 ? (
        <p className="empty">Aucun son détecté depuis l’ouverture de l’application.</p>
      ) : (
        <ul className="events">
          {events.map((ev) => (
            <SoundEvent key={ev.id} ev={ev} now={now} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Choice({ label, value, onChange, options }) {
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div className="seg">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            className={"seg-btn" + (value === o.value ? " on" : "")}
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function SettingsPage({ settings, setSettings }) {
  const set = (k) => (v) => setSettings({ ...settings, [k]: v });
  return (
    <section className="card page-card settings">
      <h2>Paramètres</h2>
      <p className="hint">Les changements s’appliquent tout de suite et sont gardés sur cet appareil.</p>

      <h3>Lecture du texte</h3>
      <Choice
        label="Taille du texte"
        value={settings.textSize}
        onChange={set("textSize")}
        options={[
          { value: "small", label: "Petit" },
          { value: "medium", label: "Moyen" },
          { value: "large", label: "Grand" },
          { value: "xlarge", label: "Très grand" },
        ]}
      />
      <Choice
        label="Affichage"
        value={settings.theme}
        onChange={set("theme")}
        options={[
          { value: "light", label: "Clair" },
          { value: "dark", label: "Mode sombre" },
          { value: "contrast", label: "Contraste élevé" },
        ]}
      />
      <Choice
        label="Afficher l’heure devant chaque phrase"
        value={settings.showTime}
        onChange={set("showTime")}
        options={[
          { value: true, label: "Oui" },
          { value: false, label: "Non" },
        ]}
      />

      <h3>Aperçu</h3>
      <div className="msg-row">
        <span className="msg-time">10:24</span>
        <span className="msg-dot" />
        <p className="msg" dir="auto">
          la réunion غادي تبدا فالثلاثة ونص
        </p>
      </div>

      <div className="row-actions">
        <button className="ghost-btn" onClick={() => setSettings({ ...settings, ...DEFAULTS })}>
          Rétablir les valeurs par défaut
        </button>
      </div>
    </section>
  );
}