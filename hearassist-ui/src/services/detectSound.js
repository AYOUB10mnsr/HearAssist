/**
 * POINT DE BRANCHEMENT n°2 : la détection de sons.
 *
 * detectSound(blob, { engine, url }) reçoit un morceau d'audio et renvoie soit
 * null (rien de notable), soit un évènement :
 *   { name, confidence (0 à 1), level: "information" | "attention" | "urgence" }
 *
 * Moteur "api" : le serveur reçoit le fichier (champ "file") et répond en JSON
 *   { "label": "sonnette", "confidence": 0.87 }   ou   { "label": null }
 */

const KNOWN = {
  sonnette: { name: "Sonnette détectée", level: "attention", icon: "bell" },
  alarme: { name: "Alarme détectée", level: "urgence", icon: "siren" },
  klaxon: { name: "Klaxon détecté", level: "attention", icon: "siren" },
  bruit_ambiant: { name: "Bruit ambiant", level: "information", icon: "speaker" },
};

function toEvent(label, confidence) {
  const k = KNOWN[label] || {
    name: label.replace(/_/g, " "),
    level: "information",
    icon: "speaker",
  };
  return { ...k, confidence: Math.round(confidence * 100) };
}

export async function detectSound(blob, { engine, url }) {
  if (engine === "api") {
    const fd = new FormData();
    fd.append("file", blob, "chunk.webm");
    const res = await fetch(url, { method: "POST", body: fd });
    if (!res.ok) throw new Error(`le serveur répond ${res.status}`);
    const data = await res.json();
    return data.label ? toEvent(data.label, data.confidence ?? 0) : null;
  }

  // Démonstration : un son d'exemple de temps en temps
  if (Math.random() > 0.4) return null;
  const labels = ["sonnette", "alarme", "bruit_ambiant"];
  const label = labels[Math.floor(Math.random() * labels.length)];
  return toEvent(label, 0.6 + Math.random() * 0.35);
}
