// Utilidades de parseo HTML.
// HTML parsing helpers.

import { parse } from "node-html-parser";

export function parseHtml(html: string) {
  return parse(html);
}

export function extractTitle(html: string): string {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? m[1].trim() : "";
}

export function findMetaRefresh(html: string): string | null {
  const m = html.match(/<meta[^>]*http-equiv=["']?refresh["']?[^>]*content=["']?[^"']*url=([^"'>\s]+)[^>]*>/i);
  if (m) return m[1];
  const m2 = html.match(/<meta[^>]*content=["']?[^"']*url=([^"'>\s]+)[^>]*http-equiv=["']?refresh["']?/i);
  if (m2) return m2[1];
  return null;
}

export function findJsRedirect(html: string): string | null {
  const patterns = [
    /window\.location(?:\.href)?\s*=\s*["']([^"']+)["']/i,
    /window\.location\.replace\(\s*["']([^"']+)["']\s*\)/i,
    /location\.href\s*=\s*["']([^"']+)["']/i,
    /top\.location\.href\s*=\s*["']([^"']+)["']/i,
  ];
  for (const p of patterns) {
    const m = html.match(p);
    if (m && m[1]) return m[1];
  }
  return null;
}

export function absoluteUrl(base: string, href: string): string {
  try {
    return new URL(href, base).toString();
  } catch {
    return href;
  }
}

export function findContinueLinks(html: string, base: string): { text: string; href: string }[] {
  const root = parse(html);
  const out: { text: string; href: string }[] = [];
  const anchors = root.querySelectorAll("a");
  for (const a of anchors) {
    const href = a.getAttribute("href");
    if (!href) continue;
    const text = (a.textContent || "").trim().toLowerCase();
    if (
      /continuar|continue|siguiente|next|proceed|skip|saltar|verificar|verify|get link|obtener enlace/i.test(text) ||
      /continue|proceed|verify/i.test(href)
    ) {
      out.push({ text, href: absoluteUrl(base, href) });
    }
  }
  const buttons = root.querySelectorAll("button");
  for (const b of buttons) {
    const text = (b.textContent || "").trim().toLowerCase();
    if (/continuar|continue|siguiente|next|proceed|skip|saltar/i.test(text)) {
      const dh = b.getAttribute("data-href") || b.getAttribute("data-url") || b.getAttribute("data-link");
      if (dh) out.push({ text, href: absoluteUrl(base, dh) });
    }
  }
  return out;
}

export function findTimerSeconds(html: string): number | null {
  const patterns = [
    /data-timer(?:-seconds)?=["'](\d+)["']/i,
    /data-countdown=["'](\d+)["']/i,
    /(\d+)\s*(?:seconds|segundos|s)\b/i,
  ];
  for (const p of patterns) {
    const m = html.match(p);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > 0 && n <= 120) return n;
    }
  }
  return null;
}

export function extractFinalLink(html: string, base: string): string | null {
  const mr = findMetaRefresh(html);
  if (mr) return absoluteUrl(base, mr);
  const jr = findJsRedirect(html);
  if (jr) return absoluteUrl(base, jr);
  const root = parse(html);
  const selectors = [
    "a.get-link",
    "a.final-link",
    "a#final-link",
    "a.download-link",
    ".final-url a",
    "a[href*='destination']",
  ];
  for (const sel of selectors) {
    try {
      const el = root.querySelector(sel);
      const href = el?.getAttribute("href");
      if (href && !href.includes("javascript")) return absoluteUrl(base, href);
    } catch {}
  }
  const anchors = root.querySelectorAll("a");
  for (const a of anchors) {
    const text = (a.textContent || "").trim().toLowerCase();
    const href = a.getAttribute("href");
    if (href && /descargar|download|ir al enlace|go to link|final|destination|destino/i.test(text)) {
      return absoluteUrl(base, href);
    }
  }
  return null;
}

export function detectPlatformFromHtml(html: string): string | null {
  const lower = html.toLowerCase();
  if (lower.includes("linkvertise")) return "Linkvertise";
  if (lower.includes("work.ink") || lower.includes("workink")) return "Work.ink";
  if (lower.includes("lootlabs") || lower.includes("loot.labs")) return "LootLabs";
  return null;
}
