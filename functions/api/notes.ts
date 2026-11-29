interface Note {
  text: string;
  createdAt: string;
}

interface D1Result<T> {
  results: T[];
}

interface D1Statement {
  bind(...values: (string | number)[]): D1Statement;
  all<T>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
}

interface Env {
  DB: {
    prepare(query: string): D1Statement;
  };
}

const maxBodyBytes = 4096;
const maxNoteLength = 500;

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

async function readNote(request: Request): Promise<string | Response> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return json({ error: "Send a JSON request." }, 415);
  }

  const reader = request.body?.getReader();
  if (!reader) return json({ error: "A note is required." }, 400);

  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let body = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBodyBytes) {
        await reader.cancel();
        return json({ error: "Request is too large." }, 413);
      }
      body += decoder.decode(value, { stream: true });
    }

    const note: unknown = JSON.parse(body + decoder.decode());
    const text = typeof note === "object" && note !== null && "text" in note && typeof note.text === "string"
      ? note.text.trim()
      : "";
    if (text && text.length <= maxNoteLength && !text.includes("\u0000")) return text;
    return json({ error: "Enter a note between 1 and 500 characters." }, 400);
  } catch {
    return json({ error: "Invalid JSON request." }, 400);
  } finally {
    reader.releaseLock();
  }
}

export async function onRequest(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;
  if (request.method !== "GET" && request.method !== "POST") {
    return json({ error: "Method not allowed." }, 405, { Allow: "GET, POST" });
  }

  try {
    if (request.method === "POST") {
      const text = await readNote(request);
      if (text instanceof Response) return text;

      await env.DB.prepare("INSERT INTO notes (text) VALUES (?)").bind(text).run();
      return json({ posted: true }, 201);
    }

    const { results } = await env.DB.prepare(
      "SELECT text, created_at AS createdAt FROM notes ORDER BY created_at DESC, id DESC LIMIT 3",
    ).all<Note>();
    return json({ notes: results });
  } catch (error) {
    console.error(
      "Guestbook database operation failed:",
      error instanceof Error ? error.message : error,
    );
    return json({ error: "Notes are temporarily unavailable." }, 503);
  }
}
