import { desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/netlify-db";
import { notes } from "../../db/schema.ts";

export const config = { path: "/api/notes" };

const maxBodyBytes = 4096;
const maxNoteLength = 500;

function json(body, status = 200, headers = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

async function readNote(request) {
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

    const note = JSON.parse(body + decoder.decode());
    const text = typeof note?.text === "string" ? note.text.trim() : "";
    if (text && text.length <= maxNoteLength && !text.includes("\u0000")) return text;
    return json({ error: "Enter a note between 1 and 500 characters." }, 400);
  } catch {
    return json({ error: "Invalid JSON request." }, 400);
  } finally {
    reader.releaseLock();
  }
}

let db;

export default async function handleNotes(request) {
  if (request.method !== "GET" && request.method !== "POST") {
    return json({ error: "Method not allowed." }, 405, { Allow: "GET, POST" });
  }

  const text = request.method === "POST" ? await readNote(request) : null;
  if (text instanceof Response) return text;

  try {
    db ??= drizzle();

    if (request.method === "POST") {
      await db.insert(notes).values({ text });
      return json({ posted: true }, 201);
    }

    const recent = await db.select({ text: notes.text, createdAt: notes.createdAt })
      .from(notes)
      .orderBy(desc(notes.createdAt), desc(notes.id))
      .limit(3);
    return json({ notes: recent });
  } catch {
    console.error("Guestbook database operation failed.");
    return json({ error: "Notes are temporarily unavailable." }, 503);
  }
}
