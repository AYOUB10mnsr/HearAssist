import { useCallback, useEffect, useRef, useState } from "react";
import Sidebar from "./components/Sidebar.jsx";
import Header from "./components/Header.jsx";
import TranscriptionCard from "./components/TranscriptionCard.jsx";
import SoundsCard from "./components/SoundsCard.jsx";
import SituationCard from "./components/SituationCard.jsx";
import LegendCard from "./components/LegendCard.jsx";
import AlertBanner from "./components/AlertBanner.jsx";
import { HistoryPage, SoundsPage, SettingsPage } from "./components/Pages.jsx";
import { useRecorder } from "./hooks/useRecorder.js";
import { useLocalStorage } from "./hooks/useLocalStorage.js";
import { createTranscriber } from "./services/transcriber.js";
import { analyzeFile } from "./services/analyzeFile.js";
import { detectSound } from "./services/detectSound.js";
import { DEFAULTS, TECH } from "./config.js";
import { downloadText, messagesToText, uid } from "./utils.js";

function friendlyError(e) {
  if (e?.name === "NotAllowedError") return "Accès au microphone refusé. Autorisez-le dans la barre d’adresse du navigateur.";
  if (e?.name === "NotFoundError") return "Aucun microphone détecté sur cet appareil.";
  return e?.message || "Une erreur est survenue.";
}

export default function App() {
  const [page, setPage] = useState("home");
  const [stored, setSettings] = useLocalStorage("hearassist.settings", DEFAULTS);
  const settings = { ...DEFAULTS, ...stored, ...TECH };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const [history, setHistory] = useLocalStorage("hearassist.history", []);
  
  // Applique l'apparence choisie (thème, taille du texte, heure) à toute la page
  useEffect(() => {
    const r = document.documentElement;
    r.dataset.theme = settings.theme;
    r.dataset.size = settings.textSize;
    r.dataset.showtime = String(settings.showTime);
  }, [settings.theme, settings.textSize, settings.showTime]);

  const [messages, setMessages] = useState([]);
  const [interim, setInterim] = useState("");
  const [events, setEvents] = useState([]);
  const [alertEvent, setAlertEvent] = useState(null);
  const [error, setError] = useState(null);
  const [importing, setImporting] = useState(false);
  const [now, setNow] = useState(Date.now());

  const transcriberRef = useRef(null);
  const startedAtRef = useRef(null);
  const messagesRef = useRef([]);
  messagesRef.current = messages;

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const addMessage = useCallback((text) => {
    if (!text) return;
    setInterim("");
    setMessages((m) => [...m, { id: uid(), at: Date.now(), text }]);
  }, []);

  const addEvent = useCallback((ev) => {
    const e = { id: uid(), at: Date.now(), ...ev };
    // Un son qui continue d'un morceau à l'autre met à jour la même ligne
    setEvents((list) => {
      const rest = list.filter((x) => !(x.pos == null && x.label === e.label && e.at - x.at < 10000));
      return [e, ...rest].slice(0, 50);
    });
    if (e.level !== "information") {
      setAlertEvent(e);
      navigator.vibrate?.([200, 100, 200]);
    }
  }, []);

  // Chaque morceau d'audio part vers la transcription ET vers la détection de sons.
  const onChunk = useCallback(
    (blob) => {
      const s = settingsRef.current;
      Promise.resolve(transcriberRef.current?.handleChunk(blob)).catch((e) =>
        setError("Transcription : " + e.message)
      );
      detectSound(blob, { engine: s.soundEngine, url: s.soundUrl })
        .then((list) => list.forEach(addEvent))
        .catch((e) => setError("Détection sonore : " + e.message));
    },
    [addEvent]
  );

  const recorder = useRecorder({ chunkSeconds: settings.chunkSeconds, onChunk });

  const start = async () => {
    setError(null);
    setMessages([]);
    try {
      transcriberRef.current = createTranscriber({
        engine: settings.engine,
        lang: settings.lang,
        apiUrl: settings.transcribeUrl,
        onInterim: setInterim,
        onFinal: addMessage,
        onError: setError,
      });
      await recorder.start();
      startedAtRef.current = Date.now();
      transcriberRef.current.start();
    } catch (e) {
      setError(friendlyError(e));
    }
  };

  const toggle = () => {
    if (recorder.status === "idle") start();
    else if (recorder.status === "recording") {
      recorder.pause();
      transcriberRef.current?.pause();
    } else {
      recorder.resume();
      transcriberRef.current?.resume();
    }
  };

  const finish = () => {
    const duration = recorder.seconds;
    recorder.stop();
    transcriberRef.current?.stop();
    const list = messagesRef.current;
    if (list.length) {
      setHistory((h) => [
        { id: uid(), startedAt: startedAtRef.current || Date.now(), duration, messages: list },
        ...h,
      ]);
    }
  };

  const importFile = async (file) => {
    setError(null);
    setMessages([]);
    setInterim("Analyse de l’audio en cours…");
    setImporting(true);
    try {
      const { duration, segments, sounds } = await analyzeFile(file, {
        url: settings.analyzeUrl,
        lang: settings.lang,
      });
      const at = Date.now();
      const list = segments.map((s) => ({ id: uid(), at, pos: s.start, text: s.text }));
      setMessages(list);
      setEvents((old) =>
        [...sounds.map(({ start, ...ev }) => ({ id: uid(), at, pos: start, ...ev })), ...old].slice(0, 50)
      );
      if (list.length) {
        setHistory((h) => [
          { id: uid(), startedAt: at, duration: Math.round(duration), fileName: file.name, messages: list },
          ...h,
        ]);
      } else setError("Aucune parole reconnue dans cet audio.");
    } catch (e) {
      setError("Import : " + friendlyError(e));
    } finally {
      setInterim("");
      setImporting(false);
    }
  };

  const exportTxt = () => downloadText("transcription-hearassist.txt", messagesToText(messages));

  const closeAlert = useCallback(() => setAlertEvent(null), []);

  return (
    <div className="app">
      <Sidebar page={page} setPage={setPage} />
      <main className="main">
        <Header
          status={recorder.status}
          lang={settings.lang}
          setLang={(lang) => setSettings({ ...settings, lang })}
        />
        <AlertBanner event={alertEvent} onClose={closeAlert} />

        {page === "home" && (
          <div className="grid">
            <TranscriptionCard
              recorder={recorder}
              messages={messages}
              interim={interim}
              error={error}
              onToggle={toggle}
              onFinish={finish}
              onClear={() => setMessages([])}
              onExport={exportTxt}
              onImport={importFile}
              importing={importing}
            />
            <SoundsCard events={events} now={now} active={recorder.status === "recording"} />
            <SituationCard status={recorder.status} events={events} now={now} />
            <LegendCard />
          </div>
        )}
        {page === "history" && <HistoryPage history={history} setHistory={setHistory} />}
        {page === "sounds" && <SoundsPage events={events} now={now} />}
        {page === "settings" && <SettingsPage settings={settings} setSettings={setSettings} />}
      </main>
    </div>
  );
}
