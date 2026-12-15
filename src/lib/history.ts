export interface HistoryEntry {
  id: string;
  url: string;
  plataforma: string;
  exito: boolean;
  urlFinal?: string;
  fecha: string;
  pasos: number;
}

const KEY = "linkflow_auto_history";

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries.slice(0, 50)));
  } catch {}
}

export function addHistory(entry: HistoryEntry) {
  const list = loadHistory();
  list.unshift(entry);
  saveHistory(list);
}

export function clearHistory() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
