import Icon from "./Icon.jsx";
import { fmtAgo, msgTime } from "../utils.js";
import { LEVELS } from "../config.js";

export function SoundEvent({ ev, now }) {
  return (
    <li className={"event " + ev.level}>
      <div className="event-icon">
        <Icon name={ev.icon} size={30} />
      </div>
      <div className="event-body">
        <strong>{ev.name}</strong>
        <span>
          Score : {ev.confidence} % (seuil {ev.threshold} %)
        </span>
      </div>
      <div className="event-meta">
        <time>{ev.pos == null ? fmtAgo(now - ev.at) : `À ${msgTime(ev)}`}</time>
        <span className="tag">{LEVELS[ev.level].label}</span>
      </div>
      <Icon name="chevronRight" size={18} className="event-chevron" />
    </li>
  );
}

export default function SoundsCard({ events, now, active }) {
  const shown = events.slice(0, 3);
  const recent = events.filter((e) => now - e.at < 60000).length;
  return (
    <section className="card sounds" aria-labelledby="sounds-title">
      <div className="card-head">
        <div className="card-icon plain">
          <Icon name="radio" size={30} />
        </div>
        <h2 id="sounds-title">Sons détectés</h2>
        {recent > 0 && (
          <span className="badge info">
            <i className="dot" /> {recent} {recent > 1 ? "nouveaux" : "nouveau"}
          </span>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="empty">
          {active
            ? "Aucun son détecté pour le moment. Les alertes apparaîtront ici."
            : "Lancez l’écoute ou importez un audio pour repérer les sirènes, klaxons, coups à la porte et autres sons importants."}
        </p>
      ) : (
        <ul className="events" aria-live="polite">
          {shown.map((ev) => (
            <SoundEvent key={ev.id} ev={ev} now={now} />
          ))}
        </ul>
      )}
    </section>
  );
}
