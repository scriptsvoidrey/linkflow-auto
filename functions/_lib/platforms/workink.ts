// Adaptador Work.ink.
// Work.ink adapter.

import type { PlatformAdapter, RunContext } from "../types";
import * as html from "../html";
import { genericAdapter } from "./generic";

export const workinkAdapter: PlatformAdapter = {
  name: "Work.ink",
  detect(url: string) {
    try {
      const h = new URL(url).hostname.toLowerCase();
      return h.includes("work.ink") || h.includes("workink");
    } catch {
      return false;
    }
  },
  async run(ctx: RunContext) {
    ctx.plataforma = "Work.ink";
    ctx.emit({ type: "plataforma", mensaje: "Plataforma detectada: Work.ink", datos: { plataforma: "Work.ink" }, timestamp: Date.now() });
    await genericAdapter.run(ctx);
  },
};
