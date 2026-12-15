// Motor de automatizacion: detecta plataforma, ejecuta adaptador, gestiona limites.
// Automation engine: detects platform, runs adapter, manages limits.

import type { PlatformAdapter, RunContext, RunResult, Task, ProgressEvent } from "./types";
import { isSafeUrl, normalizeUrl, SAFETY } from "./safety";
import { fetchPage } from "./browser";
import { linkvertiseAdapter } from "./platforms/linkvertise";
import { workinkAdapter } from "./platforms/workink";
import { lootlabsAdapter } from "./platforms/lootlabs";
import { genericAdapter } from "./platforms/generic";

const ADAPTERS: PlatformAdapter[] = [
  linkvertiseAdapter,
  workinkAdapter,
  lootlabsAdapter,
];

function detectAdapter(url: string): PlatformAdapter {
  for (const a of ADAPTERS) {
    if (a.detect(url)) return a;
  }
  return genericAdapter;
}

export interface RunOptions {
  onEvent: (e: ProgressEvent) => void;
  signal?: AbortSignal;
}

export async function runAutomation(rawUrl: string, opts: RunOptions): Promise<RunResult> {
  const safety = isSafeUrl(rawUrl);
  if (!safety.ok) {
    const r: RunResult = {
      exito: false,
      plataforma: "Desconocida",
      tareasCompletadas: [],
      tareasPendientes: [],
      pasos: 0,
      error: safety.reason,
      historial: [],
    };
    opts.onEvent({ type: "error", mensaje: safety.reason ?? "URL no segura", timestamp: Date.now() });
    return r;
  }

  const urlInicial = normalizeUrl(rawUrl);
  const adapter = detectAdapter(urlInicial);
  const plataforma = adapter.name === "Generica" ? "Desconocida" : adapter.name;

  const ctx: RunContext = {
    urlInicial,
    urlActual: urlInicial,
    plataforma,
    tareas: [],
    historial: [],
    pasos: 0,
    redirectCount: 0,
    startedAt: Date.now(),
    aborted: false,
    emit: (e) => opts.onEvent(e),
    checkLimits: () => {
      if (Date.now() - ctx.startedAt > SAFETY.maxRuntimeMs) {
        ctx.aborted = true;
        throw new Error("Tiempo maximo de ejecucion alcanzado");
      }
      if (ctx.pasos > SAFETY.maxSteps) {
        ctx.aborted = true;
        throw new Error("Numero maximo de pasos alcanzado");
      }
      if (ctx.redirectCount > SAFETY.maxRedirects) {
        ctx.aborted = true;
        throw new Error("Demasiadas redirecciones");
      }
    },
    navigate: async (url: string) => {
      const s = isSafeUrl(url);
      if (!s.ok) throw new Error(s.reason ?? "URL no segura");
      const page = await fetchPage(url);
      ctx.historial.push({ url: page.url, status: page.status });
      ctx.redirectCount++;
      ctx.urlActual = page.url;
      return { url: page.url, status: page.status, html: page.html };
    },
    abort: (reason: string) => {
      ctx.aborted = true;
      opts.onEvent({ type: "error", mensaje: reason, timestamp: Date.now() });
    },
  };

  opts.onEvent({ type: "inicio", mensaje: `Iniciando procesamiento de ${urlInicial}`, datos: { url: urlInicial }, timestamp: Date.now() });
  opts.onEvent({ type: "plataforma", mensaje: `Plataforma detectada: ${plataforma === "Desconocida" ? "desconocida/generica" : plataforma}`, datos: { plataforma }, timestamp: Date.now() });

  let error: string | undefined;
  let lastFinal: string | undefined;

  const originalEmit = ctx.emit;
  ctx.emit = (e) => {
    if (e.type === "final" && e.datos?.url) lastFinal = e.datos.url;
    originalEmit(e);
  };

  try {
    await adapter.run(ctx);
  } catch (e: any) {
    error = e?.message ?? String(e);
    ctx.emit({ type: "error", mensaje: error ?? "Error desconocido", timestamp: Date.now() });
  }

  let urlFinal: string | undefined = lastFinal;
  if (!urlFinal && ctx.urlActual && ctx.urlActual !== urlInicial) {
    if (!error) urlFinal = ctx.urlActual;
  }

  const completadas = ctx.tareas.filter((t) => t.estado === "completada");
  const pendientes = ctx.tareas.filter((t) => t.estado !== "completada");

  if (!urlFinal) {
    pendientes.push({ id: "final", titulo: "Enlace final", estado: "pendiente", descripcion: "No se pudo obtener el enlace final con pasos publicos." });
  }

  const result: RunResult = {
    exito: !!urlFinal && !error,
    plataforma: ctx.plataforma || plataforma,
    urlFinal,
    tareasCompletadas: completadas,
    tareasPendientes: pendientes,
    pasos: ctx.pasos,
    error,
    historial: ctx.historial,
  };

  ctx.emit({
    type: urlFinal ? "final" : "error",
    mensaje: urlFinal ? `Procesamiento finalizado. Enlace: ${urlFinal}` : `No se pudo obtener el enlace final. ${error ?? ""}`,
    datos: { result },
    timestamp: Date.now(),
  });

  return result;
}
