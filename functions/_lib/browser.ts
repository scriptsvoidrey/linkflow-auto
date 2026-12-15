// Navegador HTTP basado en fetch: sigue redirecciones, obtiene HTML.
// HTTP fetch-based navigator: follows redirects, retrieves HTML.

import { SAFETY } from "./safety";

export interface FetchResult {
  url: string;
  status: number;
  headers: Record<string, string>;
  html: string;
  redirected: boolean;
}

export async function fetchPage(url: string, opts: { timeoutMs?: number } = {}): Promise<FetchResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), opts.timeoutMs ?? SAFETY.requestTimeoutMs);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
      },
    });
    const html = await res.text();
    const headers: Record<string, string> = {};
    res.headers.forEach((v, k) => {
      headers[k] = v;
    });
    return {
      url: res.url || url,
      status: res.status,
      headers,
      html,
      redirected: res.url !== url,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchJson(url: string, opts: { timeoutMs?: number; method?: string; body?: any } = {}): Promise<any> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), opts.timeoutMs ?? SAFETY.requestTimeoutMs);
  try {
    const res = await fetch(url, {
      method: opts.method ?? "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
        "Accept": "application/json,text/plain,*/*",
        "Content-Type": "application/json",
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { _raw: text, _status: res.status, _url: res.url };
    }
  } finally {
    clearTimeout(timeout);
  }
}
