// Adaptador LootLabs.
// LootLabs adapter.

import type { PlatformAdapter, RunContext } from "../types";
import { genericAdapter } from "./generic";

export const lootlabsAdapter: PlatformAdapter = {
  name: "LootLabs",
  detect(url: string) {
    try {
      const h = new URL(url).hostname.toLowerCase();
      return h.includes("lootlabs") || h.includes("loot.labs") || h.includes("loot-link");
    } catch {
      return false;
    }
  },
  async run(ctx: RunContext) {
    ctx.plataforma = "LootLabs";
    ctx.emit({ type: "plataforma", mensaje: "Plataforma detectada: LootLabs", datos: { plataforma: "LootLabs" }, timestamp: Date.now() });
    await genericAdapter.run(ctx);
  },
};
