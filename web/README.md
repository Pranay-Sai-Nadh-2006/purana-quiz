# Purana Quiz

## Run the full web app

Use Python 3.11+ with openpyxl 3.1 and defusedxml installed. From this folder, run `python server.py` and visit http://localhost:3000. The app uses a SQLite database and a random admin key in a sibling folder named .purana-data. Keep the folder private and back it up. Do not serve the parent folder. The port can be changed with the PORT environment variable.

For the standalone edition, open Purana-Quiz.html. Guest history and preferences stay in the current browser when storage is available. The web version also caches its app files through a service worker on HTTPS or localhost. Speech needs a device TTS engine and an installed English voice.

## Play

Select a topic or Mixed quiz. Choose difficulty, chapter, question count and Timed or Practice mode. Each timed question starts at 15 seconds. Use the 50:50, hint and extra time buttons once each per round. All rounds award five coins per right answer. Practice does not count for shared rankings. My scores shows badges, streaks, progress, and missed-question retries. The dashboard uses the last 500 completed rounds. Daily challenge uses the UTC date. Streaks use the player's local calendar.

Learn opens 36 short readings with notes and linked quizzes. The three Gita lessons group chapters 1–6, 7–12 and 13–18. Each of 12 topics has an introductory set in Telugu, Hindi, Kannada and Tamil. Select a language from the home screen. Other chapters, some controls, and study materials are in English. The optional music is a synthesized instrumental loop.

## Shared features

Use the avatar for settings, sign-in or registration. Choose a public nickname. Guest scores remain separate. Logged-in scores appear across browsers connected to the same server. Weekly and monthly rankings use rolling 7-day and 30-day totals. Report a question from its answer screen. Open Multiplayer in two independent browsers on the same server and join using the six-character room code. Each player gets the same five questions. Players move at their own pace with live scores. Rooms are held in memory for 30 minutes. Challenge links carry question IDs. WhatsApp opens a draft and never sends automatically.

The Cloud preview is private to its owner. A second player needs access to the same server. The included Python service is intended for development and trusted testing. Use HTTPS, a production application server, stronger abuse controls, backups and a privacy review before a public release. Scores are casual and timers are client-side. The app does not enforce competitive anti-cheat. Do not reuse an important password for testing.

## Editorial tools

Open the profile avatar, then Admin. Use the value of .purana-data/admin-key.txt from the server. Lock the panel when finished. Restart the service after replacing the key to rotate access. The manager supports adding, searching, editing, marking source checks, deleting, reports, image uploads, activity counts and Excel import. Select an image under 1.6 MB in landscape 2.25:1 format. Use template.xlsx with a header and at most 500 data rows. Import columns in order are topic number (1–12 in home order), difficulty (1–4), prompt, correct answer, three distractors, explanation and reference. Import trusted files only. Plain text fields exclude angle brackets and ampersands. Refresh other browsers after edits.

The bank has 303 direct English questions and 183 translated questions per regional language. Source labels indicate starting points for review. No blanket claim of independent verification is made. Wording, sequence and names may differ across traditions. Only mark a question reviewed after checking its source. Editing a translated prompt creates a standalone English override. Admin edits are stored on the server and do not modify offline bundles.

## Development

Edit questions.js and library.js for the bundled data, app.js for play, plus.js for extra views, style.css for presentation. Run `node build.cjs` from this directory to validate the base records and rebuild bank.json and ../Purana-Quiz.html. Restart the Python server after changing bank.json. Run `python test_server.py` for the isolated in-memory API tests. The mobile archive contains separate Capacitor projects and its own README. The Lora and DM Sans font licenses are in assets.
