/**
 * POINT DE BRANCHEMENT n°2 : la détection de sons (YAMNet).
 *
 * detectSound(blob, { engine, url }) reçoit un morceau d'audio et renvoie la liste
 * des évènements trouvés (vide si rien de notable) :
 *   { label, name, icon, level: "information" | "attention" | "urgence", confidence, threshold }
 *
 * Le serveur reçoit le fichier (champ "file") et répond en JSON :
 *   { "events": [{ "label": "siren", "confidence": 0.87, "threshold": 0.41, "start": 0, "end": 2.4 }] }
 */
import { readJson } from "./api.js";

// Les 8 catégories calibrées dans detection_sonore/inference/config/yamnet_settings.json
const KNOWN = {
  siren: { name: "Sirène", level: "urgence", icon: "siren" },
  glass_breaking: { name: "Bris de verre", level: "urgence", icon: "siren" },
  car_horn: { name: "Klaxon", level: "attention", icon: "siren" },
  clock_alarm: { name: "Réveil", level: "attention", icon: "clock" },
  door_wood_knock: { name: "Coups à la porte", level: "attention", icon: "bell" },
  crying_baby: { name: "Pleurs de bébé", level: "attention", icon: "bell" },
  dog: { name: "Aboiement", level: "information", icon: "speaker" },
  engine: { name: "Moteur", level: "information", icon: "speaker" },
};

export function toEvent({ label, confidence, threshold }) {
  const known = KNOWN[label] || { name: label.replace(/_/g, " "), level: "information", icon: "speaker" };
  return { ...known, label, confidence: Math.round(confidence * 100), threshold: Math.round(threshold * 100) };
}

export async function detectSound(blob, { engine, url }) {
  if (engine === "api") {
    const fd = new FormData();
    fd.append("file", blob, "chunk.webm");
    const data = await readJson(url, fd);
    return data.events.map(toEvent);
  }

  // Démonstration : un son d'exemple de temps en temps
  if (Math.random() > 0.4) return [];
  const labels = Object.keys(KNOWN);
  const label = labels[Math.floor(Math.random() * labels.length)];
  return [toEvent({ label, confidence: 0.6 + Math.random() * 0.35, threshold: 0.4 })];
}
