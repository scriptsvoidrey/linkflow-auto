// Seguridad de URLs y limites de ejecucion.
// URL safety and execution limits.

export const SAFETY = {
  maxUrlLength: 2048,
  maxRedirects: 60,
  maxSteps: 120,
  maxRuntimeMs: 55000,
  requestTimeoutMs: 15000,
};

const BLOCKED_HOSTS = [
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "::1",
  "metadata.google.internal",
  "169.254.169.254",
];

const BLOCKED_SCHEMES = ["javascript:", "data:", "file:", "vbscript:", "about:"];

export function isSafeUrl(raw: string): { ok: boolean; reason?: string } {
  if (typeof raw !== "string") return { ok: false, reason: "URL invalida" };
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > SAFETY.maxUrlLength) {
    return { ok: false, reason: "URL vacia o demasiado larga" };
  }
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { ok: false, reason: "URL con formato invalido" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, reason: "Solo se permiten enlaces http/https" };
  }
  const lower = trimmed.toLowerCase();
  for (const s of BLOCKED_SCHEMES) {
    if (lower.startsWith(s)) return { ok: false, reason: "Esquema no permitido" };
  }
  const host = url.hostname.toLowerCase();
  if (BLOCKED_HOSTS.includes(host)) return { ok: false, reason: "Host bloqueado" };
  if (isPrivateIp(host)) return { ok: false, reason: "IP privada o reservada" };
  if (url.port && !["80", "443", ""].includes(url.port)) {
    return { ok: false, reason: "Puerto no permitido" };
  }
  return { ok: true };
}

function isPrivateIp(host: string): boolean {
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (host === "::1" || host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd")) {
    return true;
  }
  return false;
}

export function normalizeUrl(raw: string): string {
  const u = new URL(raw.trim());
  return u.toString();
}
