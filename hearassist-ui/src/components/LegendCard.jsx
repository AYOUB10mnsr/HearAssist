import { LEVELS } from "../config.js";

export default function LegendCard() {
  return (
    <section className="card legend" aria-labelledby="legend-title">
      <h2 id="legend-title">Légende des alertes</h2>
      <div className="legend-items">
        {Object.entries(LEVELS).map(([key, l]) => (
          <div className="legend-item" key={key}>
            <i className={"lg " + key} />
            <div>
              <strong>{l.label}</strong>
              <span>{l.hint}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
