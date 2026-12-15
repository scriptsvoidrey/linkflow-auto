import { useState, useRef } from "react";
import { processUrl } from "./lib/api";
import { loadHistory, addHistory, clearHistory, type HistoryEntry } from "./lib/history";
import "./App.css";

type Task = { id: string; titulo: string; estado: string; descripcion?: string };

export default function App() {
  const [url, setUrl] = useState("");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [events, setEvents] = useState<{ type: string; mensaje: string; timestamp: number }[]>([]);
  const [platform, setPlatform] = useState<string>("");

  const [completed, setCompleted] = useState<Task[]>([]);
  const [pending, setPending] = useState<Task[]>([]);
  const [finalUrl, setFinalUrl] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const abortRef = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const addEvent = (e: { type: string; mensaje: string; timestamp: number }) => {
    setEvents((prev) => [...prev, e]);
    setTimeout(() => {
      if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
    }, 0);
  };

  const handleStart = async () => {
    if (!url.trim()) {
      setError("Pega una URL primero.");
      return;
    }
    setError("");
    setRunning(true);
    setProgress(5);
    setEvents([]);
    setPlatform("");
    setCompleted([]);
    setPending([]);
    setFinalUrl("");

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      await processUrl(
        url.trim(),
        (e) => {
          addEvent({ type: e.type, mensaje: e.mensaje, timestamp: e.timestamp });
          if (e.type === "plataforma") {
            setPlatform(e.datos?.plataforma ?? e.mensaje);
          }
          if (e.type === "paso") {
            setProgress((p) => Math.min(90, p + 6));
          }
          if (e.type === "tarea") {
            const t = e.datos?.task;
            if (t) { /* tracked via completed/pending */ }
          }
          if (e.type === "temporizador") {
            addEvent({ type: "info", mensaje: `Esperando ${e.datos?.segundos ?? ""}s...`, timestamp: Date.now() });
          }
          if (e.type === "final" && e.datos?.url) {
            setFinalUrl(e.datos.url);
            setProgress(100);
          }
          if (e.type === "done") {
            const r = e.datos ?? e;
            setPlatform(r.plataforma ?? platform);
            setCompleted(r.tareasCompletadas ?? []);
            setPending(r.tareasPendientes ?? []);
            if (r.urlFinal) {
              setFinalUrl(r.urlFinal);
              setProgress(100);
            } else {
              setError(r.error ?? "No se pudo obtener el enlace final.");
            }
            const entry: HistoryEntry = {
              id: Date.now().toString(),
              url: url.trim(),
              plataforma: r.plataforma ?? "Desconocida",
              exito: !!r.urlFinal,
              urlFinal: r.urlFinal,
              fecha: new Date().toLocaleString("es-ES"),
              pasos: r.pasos ?? 0,
            };
            addHistory(entry);
            setHistory(loadHistory());
          }
          if (e.type === "error") {
            setError(e.mensaje);
          }
        },
        ctrl.signal
      );
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        setError(err?.message ?? "Error de conexion");
        addEvent({ type: "error", mensaje: err?.message ?? "Error", timestamp: Date.now() });
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setRunning(false);
    addEvent({ type: "info", mensaje: "Procesamiento detenido por el usuario.", timestamp: Date.now() });
  };

  const copyFinal = async () => {
    if (!finalUrl) return;
    try {
      await navigator.clipboard.writeText(finalUrl);
      addEvent({ type: "info", mensaje: "Enlace copiado al portapapeles.", timestamp: Date.now() });
    } catch {
      addEvent({ type: "error", mensaje: "No se pudo copiar.", timestamp: Date.now() });
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1>LINKFLOW AUTO</h1>
        <p className="subtitle">Gestor automatico de enlaces, misiones y redirecciones</p>
      </header>

      <main className="main">
        <section className="card input-card">
          <label className="label">URL del enlace</label>
          <div className="input-row">
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Pega aqui la URL..."
              disabled={running}
              className="url-input"
            />
          </div>
          <div className="btn-row">
            <button className="btn btn-start" onClick={handleStart} disabled={running}>
              INICIAR
            </button>
            <button className="btn btn-stop" onClick={handleStop} disabled={!running}>
              DETENER
            </button>
          </div>
        </section>

        <section className="card">
          <div className="row">
            <span className="label">Plataforma detectada:</span>
            <span className="value">{platform || "—"}</span>
          </div>
          <div className="progress-wrap">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <span className="progress-text">{progress}%</span>
          </div>
          <div className="row">
            <span className="label">Estado:</span>
            <span className="value">{running ? "Procesando..." : finalUrl ? "Completado" : error ? "Error" : "En espera"}</span>
          </div>
        </section>

        <section className="card">
          <h2>Consola de actividad</h2>
          <div className="console" ref={logRef}>
            {events.length === 0 && <div className="console-line muted">Sin actividad aun.</div>}
            {events.map((e, i) => (
              <div key={i} className={`console-line ${e.type}`}>
                <span className="console-time">{new Date(e.timestamp).toLocaleTimeString("es-ES")}</span>
                <span className="console-msg">{e.mensaje}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Tareas</h2>
          <div className="tasks">
            <div>
              <h3>Completadas ({completed.length})</h3>
              {completed.length === 0 && <p className="muted">Ninguna.</p>}
              <ul>{completed.map((t) => <li key={t.id} className="task done">{t.titulo}</li>)}</ul>
            </div>
            <div>
              <h3>Pendientes ({pending.length})</h3>
              {pending.length === 0 && <p className="muted">Ninguna.</p>}
              <ul>{pending.map((t) => <li key={t.id} className="task pending">{t.titulo}{t.descripcion ? ` — ${t.descripcion}` : ""}</li>)}</ul>
            </div>
          </div>
        </section>

        {finalUrl && (
          <section className="card result-card">
            <h2>Enlace final</h2>
            <div className="final-row">
              <input className="final-input" value={finalUrl} readOnly />
              <button className="btn btn-copy" onClick={copyFinal}>COPIAR</button>
            </div>
          </section>
        )}

        {error && !finalUrl && (
          <section className="card error-card">
            <h2>No se pudo procesar</h2>
            <p>{error}</p>
          </section>
        )}

        <section className="card">
          <div className="history-header">
            <h2>Historial</h2>
            <button className="btn btn-small" onClick={() => { clearHistory(); setHistory([]); }}>Limpiar</button>
          </div>
          {history.length === 0 && <p className="muted">Sin historial.</p>}
          <ul className="history-list">
            {history.map((h) => (
              <li key={h.id} className="history-item">
                <div className="history-url">{h.url}</div>
                <div className="history-meta">
                  {h.plataforma} · {h.exito ? "OK" : "Fallo"} · {h.pasos} pasos · {h.fecha}
                </div>
                {h.urlFinal && <div className="history-final">{h.urlFinal}</div>}
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="footer">
        LINKFLOW AUTO — Automatizacion de enlaces publicos y autorizados.
      </footer>
    </div>
  );
}
