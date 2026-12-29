// Envoi d'un formulaire au serveur HearAssist (dossier backend/), avec des erreurs lisibles.
export async function readJson(url, formData) {
  let res;
  try {
    res = await fetch(url, { method: "POST", body: formData });
  } catch {
    throw new Error("le serveur ne répond pas. Vérifiez qu’il est démarré.");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(typeof body?.detail === "string" ? body.detail : `le serveur répond ${res.status}`);
  }
  return res.json();
}
