// Réglages par défaut. L'utilisateur peut les changer dans la page « Paramètres »
// (ils sont gardés dans le navigateur, localStorage).
export const DEFAULTS = {
  lang: "ar-MA",        // langue de transcription
  chunkSeconds: 4,      // durée d'un morceau d'audio envoyé au modèle
  textSize: "medium",   // "small" | "medium" | "large" | "xlarge"
  theme: "light",       // "light" | "dark" | "contrast"
  showTime: true,       // afficher l'heure devant chaque phrase
};

export const LANGS = [
  { code: "ar-MA", label: "Darija (ar-MA)" },
  { code: "fr-FR", label: "Français" },
  { code: "ar", label: "العربية" },
];

// Réglages TECHNIQUES (développeurs) : définis dans le fichier .env, pas dans l'interface.
// Par défaut, les vrais modèles (dossier backend/). VITE_ENGINE=mock et VITE_SOUND_ENGINE=mock : démonstration sans modèle.
export const TECH = {
  engine: import.meta.env.VITE_ENGINE || "api",
  transcribeUrl: import.meta.env.VITE_TRANSCRIBE_URL || "http://localhost:8000/transcribe",
  analyzeUrl: import.meta.env.VITE_ANALYZE_URL || "http://localhost:8000/analyze",
  soundEngine: import.meta.env.VITE_SOUND_ENGINE || "api",
  soundUrl: import.meta.env.VITE_SOUND_URL || "http://localhost:8000/detect-sound",
};

// Niveaux d'alerte affichés dans l'interface
export const LEVELS = {
  information: { label: "Information", hint: "Son courant" },
  attention: { label: "Attention", hint: "À surveiller" },
  urgence: { label: "Urgence", hint: "Risque immédiat" },
};
