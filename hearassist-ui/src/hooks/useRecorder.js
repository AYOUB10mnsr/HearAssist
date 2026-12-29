import { useCallback, useEffect, useRef, useState } from "react";

function pickMime() {
  const types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  return types.find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || "";
}

/**
 * Enregistre le micro et découpe l'audio en morceaux autonomes de `chunkSeconds`
 * secondes (chacun est un fichier complet, lisible par un modèle).
 *
 *  status : "idle" | "recording" | "paused"
 *  analyserRef : AnalyserNode utilisé pour dessiner l'onde sonore
 */
export function useRecorder({ chunkSeconds, onChunk }) {
  const [status, setStatus] = useState("idle");
  const [seconds, setSeconds] = useState(0);

  const streamRef = useRef(null);
  const ctxRef = useRef(null);
  const analyserRef = useRef(null);
  const recRef = useRef(null);
  const cycleRef = useRef(null);
  const tickRef = useRef(null);
  const runningRef = useRef(false);
  const onChunkRef = useRef(onChunk);
  onChunkRef.current = onChunk;
  const chunkMsRef = useRef(chunkSeconds * 1000);
  chunkMsRef.current = chunkSeconds * 1000;

  const startCycle = useCallback(() => {
    const stream = streamRef.current;
    if (!stream) return;
    const mime = pickMime();
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const parts = [];
    recRef.current = rec;
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size) parts.push(e.data);
    };
    rec.onstop = () => {
      if (parts.length) onChunkRef.current?.(new Blob(parts, { type: rec.mimeType }));
      if (runningRef.current) startCycle();
    };
    rec.start();
    cycleRef.current = setTimeout(() => {
      if (rec.state === "recording") rec.stop();
    }, chunkMsRef.current);
  }, []);

  const startTick = () => {
    clearInterval(tickRef.current);
    tickRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
  };

  const halt = useCallback(() => {
    runningRef.current = false;
    clearTimeout(cycleRef.current);
    clearInterval(tickRef.current);
    const rec = recRef.current;
    if (rec && rec.state === "recording") rec.stop(); // envoie le dernier morceau
  }, []);

  const start = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      // Pas de réduction de bruit : elle effacerait les sons que YAMNet doit détecter.
      audio: { echoCancellation: true, noiseSuppression: false },
    });
    streamRef.current = stream;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.7;
    ctx.createMediaStreamSource(stream).connect(analyser);
    ctxRef.current = ctx;
    analyserRef.current = analyser;

    setSeconds(0);
    runningRef.current = true;
    startCycle();
    startTick();
    setStatus("recording");
  }, [startCycle]);

  const pause = useCallback(() => {
    halt();
    setStatus("paused");
  }, [halt]);

  const resume = useCallback(() => {
    if (!streamRef.current) return;
    runningRef.current = true;
    startCycle();
    startTick();
    setStatus("recording");
  }, [startCycle]);

  const stop = useCallback(() => {
    halt();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    ctxRef.current?.close().catch(() => {});
    ctxRef.current = null;
    analyserRef.current = null;
    setStatus("idle");
  }, [halt]);

  useEffect(() => stop, [stop]);

  return { status, seconds, analyserRef, start, pause, resume, stop };
}
