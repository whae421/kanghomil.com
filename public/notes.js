const form = document.querySelector("#note-form");
const input = document.querySelector("#note-text");
const button = form.querySelector("button");
const feedback = document.querySelector("#note-feedback");
const state = document.querySelector("#notes-state");
const list = document.querySelector("#note-list");
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

async function loadNotes() {
  try {
    const response = await fetch(form.action);
    if (!response.ok) throw new Error("Could not load notes.");
    const { notes } = await response.json();

    list.replaceChildren(...notes.map(({ text, createdAt }) => {
      const item = document.createElement("li");
      const message = document.createElement("p");
      const time = document.createElement("time");
      message.textContent = text;
      time.dateTime = createdAt;
      time.textContent = dateFormat.format(new Date(createdAt));
      item.append(message, time);
      return item;
    }));
    state.textContent = notes.length ? "" : "No notes yet.";
  } catch {
    state.textContent = "Couldn’t load recent notes. Refresh the page to try again.";
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (button.disabled) return;

  const text = input.value.trim();
  if (!text) {
    feedback.textContent = "Write a note before posting.";
    input.focus();
    return;
  }

  button.disabled = true;
  input.readOnly = true;
  feedback.textContent = "Posting your note…";

  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!response.ok) throw new Error("Could not post note.");

    form.reset();
    feedback.textContent = "Your note was posted.";
    await loadNotes();
  } catch {
    feedback.textContent = "Couldn’t post your note. Please try again.";
  } finally {
    input.readOnly = false;
    button.disabled = false;
  }
});

state.textContent = "Loading notes…";
await loadNotes();
button.disabled = false;
