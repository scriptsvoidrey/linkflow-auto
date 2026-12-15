export interface SseEvent {
  type: string;
  mensaje: string;
  datos?: any;
  timestamp: number;
}

export async function processUrl(
  url: string,
  onEvent: (e: SseEvent) => void,
  signal?: AbortSignal
): Promise<any> {
  const res = await fetch("/api/process", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
    signal,
  });
  if (!res.ok || !res.body) {
    throw new Error(`Error HTTP ${res.status}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";
    for (const part of parts) {
      const lines = part.split("\n");
      let event = "message";
      let data = "";
      for (const line of lines) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data += line.slice(5).trim();
      }
      if (data) {
        try {
          const parsed = JSON.parse(data);
          onEvent({ type: event, ...parsed });
          if (event === "done") return parsed;
        } catch {
          onEvent({ type: event, mensaje: data, timestamp: Date.now() });
        }
      }
    }
  }
  return null;
}
