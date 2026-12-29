import { useEffect } from "react";
import Icon from "./Icon.jsx";

// Bannière visuelle (+ vibration sur téléphone) quand un son important est détecté.
export default function AlertBanner({ event, onClose }) {
  useEffect(() => {
    if (!event) return;
    const t = setTimeout(onClose, 8000);
    return () => clearTimeout(t);
  }, [event, onClose]);

  if (!event) return null;
  return (
    <div className={"alert-banner " + event.level} role="alert">
      <Icon name={event.icon} size={34} />
      <div>
        <strong>{event.name}</strong>
        <span>
          Score : {event.confidence} % (seuil {event.threshold} %)
        </span>
      </div>
      <button className="icon-btn" onClick={onClose} aria-label="Fermer l’alerte">
        <Icon name="check" size={22} />
      </button>
    </div>
  );
}
