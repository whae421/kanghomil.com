# Kanghomil

A simple link page for Kanghomil on Bandcamp and @ipumpkafka on YouTube, with a public guestbook. Cloudflare Pages serves `public/` and routes `/api/notes` to a Pages Function backed by D1. The guestbook displays the three latest notes with timestamps in the visitor’s local time.

## Cloudflare Pages setup

1. In the Cloudflare dashboard, open **Workers & Pages** and create a Pages project by connecting this Git repository. Select the production branch.
2. Set **Build command** to blank (no build step) and **Build output directory** to `public`, then save and deploy.
3. In **Workers & Pages → D1 SQL Database**, create a database, for example `kanghomil-guestbook`.
4. Open the Pages project’s **Settings → Functions → D1 database bindings**. Add a binding with variable name `DB` and select the database created above. Save the settings.
5. Apply the schema below in the D1 database’s **Console**:

   ```sql
   CREATE TABLE IF NOT EXISTS notes (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     text TEXT NOT NULL CHECK (
       length(trim(text)) BETWEEN 1 AND 500
       AND instr(text, char(0)) = 0
     ),
     created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
   );

   CREATE INDEX IF NOT EXISTS notes_recent_idx
     ON notes (created_at DESC, id DESC);
   ```

   The same SQL is kept in [`migrations/0001_create_notes.sql`](./migrations/0001_create_notes.sql). It creates an auto-incrementing `id`, a required 1–500 character `text`, and a UTC `created_at` timestamp; the index supports newest-first listing.
6. Trigger a new deployment after adding the binding and applying the schema. Test the live page by loading recent notes and posting a short note.

The deployment order is: create the Pages project, create D1 and apply the schema, add the `DB` binding, then deploy/test the function. Cloudflare Pages deploys the `functions/` directory alongside `public/`; there is no build command.

Existing notes in the old Netlify Database are not copied automatically. Export and import them separately if they need to be retained.

## Webzine

The six-page sample magazine is at [`public/webzine/index.html`](./public/webzine/index.html); its styles and page-turn script are [`public/style.css`](./public/style.css) and [`public/script.js`](./public/script.js). To preview it locally without installing packages, run `python3 -m http.server 8000 --directory public` from the repository root and open `http://localhost:8000/webzine/`.

Edit the text and page templates in `public/webzine/index.html`. Put artwork in `public/images/`, then replace an image placeholder’s `<span>` with an image such as `<img src="../images/cover.jpg" alt="Cover artwork description">`. Cloudflare Pages uses the existing `public` output directory and still needs no build command.

## Legacy Netlify files

Netlify-specific files are retained for now and are not used by Cloudflare Pages: [`netlify.toml`](./netlify.toml), [`netlify/server/index.mjs`](./netlify/server/index.mjs), and [`netlify/database/migrations/`](./netlify/database/migrations/). The old Drizzle config and schema are also only for that retired backend. After confirming the Cloudflare deployment and deciding whether old Netlify data is needed, these files and `drizzle.config.ts` / `db/schema.ts` can be removed.
