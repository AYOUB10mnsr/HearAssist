/**
 * POINT DE BRANCHEMENT n°1 : la transcription.
 *
 * createTranscriber() renvoie un objet avec la même forme quel que soit le moteur :
 *   start()            début de la session
 *   pause() / resume() pause et reprise
 *   stop()             fin de la session
 *   handleChunk(blob)  reçoit un morceau d'audio (~4 s, format webm) envoyé par l'enregistreur
 *
 * Il rend le texte à l'interface avec deux fonctions :
 *   onInterim(texte)   texte provisoire (en cours de reconnaissance)
 *   onFinal(texte)     phrase terminée, ajoutée à la transcription
 *
 * Pour brancher le Whisper fine-tuné du groupe : choisir le moteur "api" dans les
 * Paramètres et exposer un serveur qui respecte le contrat décrit dans le README.
 */

const DEMO = {
  "ar-MA": [
    "السلام عليكم، كيف داير اليوم؟",
    "la réunion غادي تبدا فالثلاثة ونص",
    "بغيت نمشي للصيدلية دابا",
    "عافاك عاود ليا الجواب",
    "واخا، فهمت لي قلتي",
  ],
  "fr-FR": [
    "Bonjour, comment allez-vous aujourd'hui ?",
    "La réunion commencera dans cinq minutes.",
    "Pouvez-vous répéter la dernière phrase ?",
    "Merci, j'ai bien compris.",
  ],
  ar: [
    "السلام عليكم ورحمة الله",
    "سيبدأ الاجتماع بعد خمس دقائق",
    "هل يمكنك إعادة الجملة الأخيرة؟",
  ],
};

export function createTranscriber({ engine, lang, apiUrl, onInterim, onFinal, onError }) {
  if (engine === "webspeech") return webSpeech({ lang, onInterim, onFinal, onError });
  if (engine === "api") return apiEngine({ lang, apiUrl, onInterim, onFinal });
  return mock({ lang, onInterim, onFinal });
}

// ---------- Moteur de démonstration (aucun modèle) ----------
function mock({ lang, onInterim, onFinal }) {
  const lines = DEMO[lang] || DEMO["fr-FR"];
  let i = 0;
  return {
    start() {},
    pause() {},
    resume() {},
    stop() {
      onInterim("");
    },
    async handleChunk() {
      onInterim("…");
      await new Promise((r) => setTimeout(r, 700));
      onFinal(lines[i++ % lines.length]);
    },
  };
}

// ---------- Reconnaissance vocale du navigateur (Chrome / Edge) ----------
function webSpeech({ lang, onInterim, onFinal, onError }) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    throw new Error(
      "La reconnaissance vocale du navigateur n'est pas disponible ici. Utilisez Chrome ou Edge."
    );
  }
  const rec = new SR();
  rec.lang = lang;
  rec.continuous = true;
  rec.interimResults = true;
  let active = false;

  rec.onresult = (e) => {
    let interim = "";
    for (let k = e.resultIndex; k < e.results.length; k++) {
      const r = e.results[k];
      if (r.isFinal) onFinal(r[0].transcript.trim());
      else interim += r[0].transcript;
    }
    onInterim(interim);
  };
  rec.onerror = (e) => {
    if (e.error === "no-speech" || e.error === "aborted") return;
    onError?.("Reconnaissance vocale : " + e.error);
  };
  rec.onend = () => {
    if (active) {
      try {
        rec.start();
      } catch {
        /* déjà relancé */
      }
    }
  };

  const begin = () => {
    active = true;
    try {
      rec.start();
    } catch {
      /* déjà démarré */
    }
  };
  const end = () => {
    active = false;
    try {
      rec.stop();
    } catch {
      /* déjà arrêté */
    }
    onInterim("");
  };
  return { start: begin, resume: begin, pause: end, stop: end, async handleChunk() {} };
}

// ---------- Votre serveur (Whisper fine-tuné) ----------
function apiEngine({ lang, apiUrl, onInterim, onFinal }) {
  return {
    start() {},
    pause() {},
    resume() {},
    stop() {
      onInterim("");
    },
    async handleChunk(blob) {
      onInterim("…");
      const fd = new FormData();
      fd.append("file", blob, "chunk.webm");
      fd.append("language", lang);
      const res = await fetch(apiUrl, { method: "POST", body: fd });
      if (!res.ok) throw new Error(`le serveur répond ${res.status}`);
      const data = await res.json();
      onInterim("");
      if (data.text && data.text.trim()) onFinal(data.text.trim());
    },
  };
}
