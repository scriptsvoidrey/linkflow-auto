// Endpoint SSE para procesar un enlace.
// SSE endpoint to process a link.

import { runAutomation } from "../_lib/engine";

export const onRequestPost: PagesFunction = async (context) => {
  let body: any;
  try {
    body = await context.request.json();
  } catch {
    body = {};
  }
  const url = (body?.url ?? "").toString();

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      const send = (event: string, data: any) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };
      const onEvent = (e: any) => {
        send(e.type ?? "message", e);
      };
      try {
        const result = await runAutomation(url, { onEvent });
        send("done", result);
      } catch (e: any) {
        send("error", { mensaje: e?.message ?? String(e) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
      "Access-Control-Allow-Origin": "*",
    },
  });
};

export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
};
