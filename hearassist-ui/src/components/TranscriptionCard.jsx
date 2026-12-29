import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";
import Waveform from "./Waveform.jsx";
import { fmtDuration, msgTime } from "../utils.js";

export default function TranscriptionCard({
  recorder,
  messages,
  interim,
  error,
  onToggle,
  onFinish,
  onClear,
  onExport,
  onImport,
  importing,
}) {
  const { status, seconds, analyserRef } = recorder;
  const listRef = useRef(null);
  const fileRef = useRef(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, interim]);

  const label = status === "idle" ? "Démarrer l’écoute" : status === "recording" ? "Mettre en pause" : "Reprendre l’écoute";
  const icon = status === "recording" ? "pause" : status === "paused" ? "play" : "mic";
  const badge = status === "recording" ? "En cours" : status === "paused" ? "En pause" : "Prêt";

  return (
    <section className={"card trans" + (expanded ? " expanded" : "")} aria-labelledby="trans-title">
      <div className="card-head">
        <div className="card-icon">
          <Icon name="bars" size={26} />
        </div>
        <h2 id="trans-title">Transcription en direct</h2>
        <span className={"badge " + status}>
          <i className="dot" /> {badge}
          {status !== "idle" && <b>{fmtDuration(seconds)}</b>}
        </span>
        <button
          className="icon-btn push-right"
          onClick={() => setExpanded((v) => !v)}
          aria-label={expanded ? "Quitter le plein écran" : "Agrandir la transcription"}
        >
          <Icon name={expanded ? "shrink" : "expand"} size={22} />
        </button>
      </div>

      <Waveform analyserRef={analyserRef} active={status === "recording"} />

      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}

      <div className="messages" ref={listRef} aria-live="polite" aria-label="Transcription">
        {messages.length === 0 && !interim && (
          <p className="empty">
            Appuyez sur <b>Démarrer l’écoute</b> : ce que vous entendez s’affichera ici, en temps réel.
            Vous pouvez aussi <b>importer un audio</b> déjà enregistré.
          </p>
        )}
        {messages.map((m) => (
          <div className="msg-row" key={m.id}>
            <span className="msg-time">{msgTime(m)}</span>
            <span className="msg-dot" />
            <p className="msg" dir="auto">
              {m.text}
            </p>
          </div>
        ))}
        {interim && (
          <div className="msg-row">
            <span className="msg-time">…</span>
            <span className="msg-dot interim" />
            <p className="msg interim" dir="auto">
              {interim}
            </p>
          </div>
        )}
      </div>

      <div className="controls">
        <button className="round-btn" onClick={onClear} disabled={!messages.length} aria-label="Effacer la transcription">
          <Icon name="trash" size={22} />
        </button>

        <div className="main-control">
          <button className={"main-btn " + status} onClick={onToggle} disabled={importing} aria-label={label}>
            <Icon name={icon} size={38} />
          </button>
          <span>{label}</span>
        </div>

        <button className="round-btn" onClick={onExport} disabled={!messages.length} aria-label="Exporter en fichier texte">
          <Icon name="download" size={22} />
        </button>

        {status === "idle" && (
          <>
            <input
              ref={fileRef}
              type="file"
              accept="audio/*,video/webm,video/mp4"
              hidden
              onChange={(e) => {
                const file = e.target.files[0];
                e.target.value = ""; // permet de réimporter le même fichier
                if (file) onImport(file);
              }}
            />
            <button className="ghost-btn finish" onClick={() => fileRef.current.click()} disabled={importing}>
              <Icon name="upload" size={18} /> {importing ? "Analyse en cours…" : "Importer un audio"}
            </button>
          </>
        )}

        {status !== "idle" && (
          <button className="ghost-btn finish" onClick={onFinish}>
            <Icon name="stop" size={18} /> Terminer et enregistrer
          </button>
        )}
      </div>
    </section>
  );
}
