import Icon from "./Icon.jsx";
import { fmtAgo } from "../utils.js";

const MIC = { idle: ["Inactif", "off"], recording: ["Actif", "ok"], paused: ["En pause", "warn"] };

export default function SituationCard({ status, events: allEvents, now }) {
  // Un son trouvé dans un fichier importé ne décrit pas la situation actuelle
  const events = allEvents.filter((e) => e.pos == null);
  const critical = events.find((e) => e.level === "urgence" && now - e.at < 60000);
  const last = events[0];
  const [micText, micTone] = MIC[status];
  return (
    <section className="card situation" aria-labelledby="situ-title">
      <div className="situ-head">
        <Icon name="shield" size={40} className={critical ? "shield danger" : "shield"} />
        <h2 id="situ-title">Situation actuelle</h2>
      </div>
      <div className="situ-items">
        <div className="situ-item">
          <span className={"situ-icon " + micTone}>
            <Icon name="mic" size={26} />
          </span>
          <div>
            <strong>Microphone</strong>
            <span>{micText}</span>
          </div>
        </div>
        <div className="situ-item">
          <span className={"situ-icon " + (critical ? "danger" : "info")}>
            <Icon name="bars" size={26} />
          </span>
          <div>
            <strong>{critical ? "Son critique détecté" : "Aucun son critique"}</strong>
            <span>{critical ? critical.name : "Tout est normal"}</span>
          </div>
        </div>
        <div className="situ-item">
          <span className="situ-icon plain">
            <Icon name="clock" size={26} />
          </span>
          <div>
            <strong>Dernière alerte</strong>
            <span>{last ? fmtAgo(now - last.at) : "Aucune"}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
