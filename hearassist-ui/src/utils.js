export const pad = (n) => String(n).padStart(2, "0");

export const fmtClock = (ts) => {
  const d = new Date(ts);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const fmtDuration = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

// Heure d'une phrase : position dans le fichier importé (pos, en secondes) ou heure du micro
export const msgTime = (m) => (m.pos == null ? fmtClock(m.at) : fmtDuration(Math.floor(m.pos)));

export const fmtAgo = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `Il y a ${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `Il y a ${m} min`;
  return `Il y a ${Math.floor(m / 60)} h`;
};

export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function downloadText(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const messagesToText = (messages) =>
  messages.map((m) => `[${msgTime(m)}] ${m.text}`).join("\n");
