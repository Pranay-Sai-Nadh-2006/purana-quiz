# Purana Quiz

## Run the full web app

Use Python 3.11+ with openpyxl 3.1 and defusedxml installed. From this folder, run `python server.py` and visit http://localhost:3000. The app uses a SQLite database and a random admin key in a sibling folder named .purana-data. Keep the folder private and back it up. Do not serve the parent folder. The port can be changed with the PORT environment variable.

For the standalone edition, open Purana-Quiz.html. Guest history and preferences stay in the current browser when storage is available. The web version also caches its app files through a service worker on HTTPS or localhost. Speech needs a device TTS engine and an installed English voice.

## Play

Select a topic or Mixed quiz. Choose difficulty, chapter, question count and Timed or Practice mode. Each timed question starts at 15 seconds. Use the 50:50, hint and extra time buttons once each per round. All rounds award five coins per right answer. Practice does not count for shared rankings. My scores shows badges, streaks, progress, and missed-question retries. The dashboard uses the last 500 completed rounds. Daily challenge uses the UTC date. Streaks use the player's local calendar.

Learn opens 36 short readings with notes and linked quizzes. The three Gita lessons group chapters 1–6, 7–12 and 13–18. All 12 topics have quizzes in Telugu, Hindi, Kannada and Tamil. Select a language from the home screen. Some controls, and study materials are in English. The optional music is a synthesized instrumental loop.

## Shared features

Use the avatar for settings, sign-in or registration. Choose a public nickname. Guest scores remain separate. Logged-in scores appear across browsers connected to the same server. Weekly and monthly rankings use rolling 7-day and 30-day totals. Report a question from its answer screen. Open Multiplayer in two independent browsers on the same server and join using the six-character room code. Each player gets the same five questions. Players move at their own pace with live scores. Rooms are held in memory for 30 minutes. Challenge links carry question IDs. WhatsApp opens a draft and never sends automatically.

The Cloud preview is private to its owner. A second player needs access to the same server. The included Python service is intended for development and trusted testing. Use HTTPS, a production application server, stronger abuse controls, backups and a privacy review before a public release. Scores are casual and timers are client-side. The app does not enforce competitive anti-cheat. Do not reuse an important password for testing.

## Editorial tools

Open the profile avatar, then Admin. Use the value of .purana-data/admin-key.txt from the server. Lock the panel when finished. Restart the service after replacing the key to rotate access. The manager supports adding, searching, editing, marking source checks, deleting, reports, image uploads, activity counts and Excel import. Select an image under 1.6 MB in landscape 2.25:1 format. Use template.xlsx with a header and at most 500 data rows. Import columns in order are topic number (1–12 in home order), difficulty (1–4), prompt, correct answer, three distractors, explanation and reference. Import trusted files only. Plain text fields exclude angle brackets and ampersands. Refresh other browsers after edits.

The bank has 303 direct English questions and 183 translated questions per regional language. Source labels indicate starting points for review. No blanket claim of independent verification is made. Wording, sequence and names may differ across traditions. Only mark a question reviewed after checking its source. Editing a translated prompt creates a standalone English override. Admin edits are stored on the server and do not modify offline bundles.

## Development

Edit questions.js and library.js for the bundled data, app.js for play, plus.js for extra views, style.css for presentation. Run `node build.cjs` from this directory to validate the base records and rebuild bank.json and ../Purana-Quiz.html. Restart the Python server after changing bank.json. Run `python test_server.py` for the isolated API tests using a temporary database. The mobile archive contains separate Capacitor projects and its own README. The Lora and DM Sans font licenses are in assets.

## PostgreSQL storage

Install the dependencies in requirements.txt. If DATABASE_URL is absent the app uses SQLite. Set DATABASE_URL through the host's secret settings to use PostgreSQL. An invalid connection stops startup so writes cannot accidentally go to a temporary file. The server creates its tables on startup. Use a single web instance because multiplayer rooms live in process memory.

On Render use an internal connection URL from a database in the same workspace and region. Keep QUIZ_ADMIN_KEY stable. Free Render PostgreSQL expires after 30 days. Choose a non-expiring database for ongoing use and arrange backups. Use TLS when connecting externally. Never commit a connection URL, database file or password.

To preserve an accessible SQLite database, stop writes and make a consistent backup before changing hosts. With DATABASE_URL targeting a new empty PostgreSQL database, run `python migrate_sqlite.py /path/to/backup.sqlite` before launching the new service. Compare the reported row counts. Accounts, scores, edits, reports and category images are copied transactionally. Players sign in again. The admin key is configured separately. This tool requires a local snapshot and cannot retrieve a remote temporary file.

For integration tests use `python test_server.py` with TEST_DATABASE_URL pointing only to a fresh disposable PostgreSQL database. The test writes sample data. With TEST_DATABASE_URL unset the same tests use temporary SQLite.

### Supabase

Use a dedicated project and the **Session pooler** connection string from Connect, usually on port 5432. Store the complete PostgreSQL URI in Render as DATABASE_URL. Percent-encode special characters in the database password. Never put credentials in GitHub, the web client or screenshots.

For Supabase hosts the server requires TLS and creates its tables in the purana_quiz schema. Keep this schema out of the exposed Data API schemas. For automatic setup the database role needs permission to create the schema and its tables. Alternatively, provision the tables and indexes from storage.py as the owner first. Give the runtime role USAGE on purana_quiz and SELECT, INSERT, UPDATE and DELETE on its tables. Without schema CREATE privileges the server checks table access and skips schema changes. For a custom database hostname set QUIZ_PRIVATE_SCHEMA=1 and include sslmode=require or stronger in the URL. Changing schemas does not move existing tables. Back up the source before switching.
