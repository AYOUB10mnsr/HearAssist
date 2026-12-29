/**
 * POINT DE BRANCHEMENT n°3 : l'analyse d'un fichier audio complet.
 *
 * Renvoie { duration, segments: [{ start, text }], sounds: [évènement + start] },
 * les positions étant en secondes depuis le début du fichier.
 */
import { readJson } from "./api.js";
import { toEvent } from "./detectSound.js";

export async function analyzeFile(file, { url, lang }) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("language", lang);
  const data = await readJson(url, fd);
  return { ...data, sounds: data.sounds.map((s) => ({ ...toEvent(s), start: s.start })) };
}
