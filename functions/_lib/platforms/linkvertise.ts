// Adaptador Linkvertise.
// Linkvertise adapter.

import type { PlatformAdapter, RunContext } from "../types";
import { fetchPage } from "../browser";
import * as html from "../html";
import { genericAdapter } from "./generic";

export const linkvertiseAdapter: PlatformAdapter = {
  name: "Linkvertise",
  detect(url: string) {
    try {
      const h = new URL(url).hostname.toLowerCase();
      return h.includes("linkvertise.com") || h.includes("link-to.net") || h.includes("direct-link.net") || h.includes("linkvertise.net");
    } catch {
      return false;
    }
  },
  async run(ctx: RunContext) {
    ctx.plataforma = "Linkvertise";
    ctx.emit({ type: "plataforma", mensaje: "Plataforma detectada: Linkvertise", datos: { plataforma: "Linkvertise" }, timestamp: Date.now() });
    try {
      const m = ctx.urlActual.match(/linkvertise\.com\/(\d+)/);
      if (m) {
        ctx.emit({ type: "info", mensaje: "Buscando ruta publica de redireccion...", timestamp: Date.now() });
      }
    } catch {}
    await genericAdapter.run(ctx);
  },
};
