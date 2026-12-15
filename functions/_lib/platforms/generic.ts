// Adaptador generico: sigue redirecciones, detecta tareas publicas y temporizadores.
// Generic adapter: follows redirects, detects public tasks and timers.

import type { PlatformAdapter, RunContext } from "../types";
import { fetchPage } from "../browser";
import * as html from "../html";

export const genericAdapter: PlatformAdapter = {
  name: "Generica",
  detect(_url: string) {
    return true;
  },
  async run(ctx: RunContext) {
    ctx.emit({ type: "plataforma", mensaje: "Plataforma generica detectada. Siguiendo redirecciones publicas.", timestamp: Date.now() });

    let current = ctx.urlActual;
    const visited = new Set<string>();

    while (!ctx.aborted && ctx.pasos < 120) {
      ctx.checkLimits();
      if (visited.has(current)) {
        ctx.emit({ type: "info", mensaje: "Bucle detectado. Deteniendo.", timestamp: Date.now() });
        break;
      }
      visited.add(current);

      let page;
      try {
        page = await ctx.navigate(current);
      } catch (e: any) {
        ctx.emit({ type: "error", mensaje: `No se pudo cargar la pagina: ${e?.message ?? e}`, timestamp: Date.now() });
        break;
      }

      const detected = html.detectPlatformFromHtml(page.html);
      if (detected && ctx.plataforma === "Desconocida") {
        ctx.plataforma = detected;
        ctx.emit({ type: "plataforma", mensaje: `Plataforma detectada: ${detected}`, datos: { plataforma: detected }, timestamp: Date.now() });
      }

      const final = html.extractFinalLink(page.html, page.url);
      if (final && final !== page.url) {
        ctx.emit({ type: "redireccion", mensaje: `Enlace final candidato: ${final}`, datos: { url: final }, timestamp: Date.now() });
      }

      const timer = html.findTimerSeconds(page.html);
      if (timer) {
        ctx.emit({ type: "temporizador", mensaje: `Temporizador detectado: ${timer}s. Esperando...`, datos: { segundos: timer }, timestamp: Date.now() });
        await sleep(Math.min(timer, 30) * 1000);
      }

      const continues = html.findContinueLinks(page.html, page.url);
      if (continues.length > 0) {
        const next = continues[0].href;
        ctx.pasos++;
        ctx.emit({ type: "paso", mensaje: `Paso ${ctx.pasos}: ${continues[0].text || "continuar"}`, datos: { url: next }, timestamp: Date.now() });
        const task: any = { id: `paso-${ctx.pasos}`, titulo: continues[0].text || "Paso publico", estado: "completada" };
        ctx.tareas.push(task);
        ctx.emit({ type: "tarea", mensaje: `Tarea completada: ${task.titulo}`, datos: { task }, timestamp: Date.now() });
        current = next;
        continue;
      }

      const mr = html.findMetaRefresh(page.html);
      const jr = html.findJsRedirect(page.html);
      const redirectTarget = mr || jr;
      if (redirectTarget) {
        const next = html.absoluteUrl(page.url, redirectTarget);
        ctx.pasos++;
        ctx.emit({ type: "redireccion", mensaje: `Redireccion automatica a ${next}`, datos: { url: next }, timestamp: Date.now() });
        current = next;
        continue;
      }

      if (final) {
        ctx.urlActual = final;
        ctx.emit({ type: "final", mensaje: `Enlace final obtenido: ${final}`, datos: { url: final }, timestamp: Date.now() });
        return;
      }

      ctx.emit({ type: "info", mensaje: "No se encontraron mas pasos publicos en esta pagina.", timestamp: Date.now() });
      break;
    }
  },
};

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
