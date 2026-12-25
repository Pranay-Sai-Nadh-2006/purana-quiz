# Purana Quiz

**[Play Purana Quiz online](https://purana-quiz-tq86.onrender.com/)** — Open in your browser and play as a guest. No installation required.

Purana Quiz is a web and mobile learning app for exploring Indian epics, Puranas and traditions through short readings and multiple-choice quizzes. Players can answer in **English, Telugu, Hindi, Tamil or Kannada**, check the correct answer after every question and retry mistakes at their own pace.

<p align="center">
  <img src="docs/home.png" width="38%" alt="Purana Quiz topic selection with illustrated cards for Mahabharatam and Ramayanam">
  <img src="docs/telugu.png" width="38%" alt="Telugu Ramayanam question showing the selected answer and the correct answer">
</p>

## How a round works

1. Choose a language and topic, then select the chapter, difficulty and number of questions.
2. Pick one of four answers. Timed mode gives you 15 seconds per question. Practice mode has no time limit.
3. Check the correct answer after each choice or timeout. You decide when to move on.
4. See your score, accuracy and timed-out answers. Review the round or retry the questions you missed.

For a quick first round, select **Telugu → Ramayanam → All chapters → 10 questions**.

## What's included

| Topic group | Quizzes |
| --- | --- |
| Epics and teachings | Mahabharatam, Ramayanam, Bhagavad Gita |
| Puranas and devotional texts | Bhagavatam, Shiva Purana, Vishnu Purana, Devi Mahatmyam |
| Stories and traditions | Dashavataram, Hindu deities, Festivals, Temples, Sacred stories |

The bundled bank has **303 English questions**. Telugu, Hindi, Tamil and Kannada each cover **183 of those questions** with translated prompts and answer choices. The 36 short readings and some controls are in English. Story details can vary by tradition. The source labels give readers a starting point for checking a passage.

- **Solo play** includes a daily five-question challenge, mixed quizzes, four difficulty levels, hints, 50:50 and extra time.
- **Progress** includes score history, badges, coins and daily streaks. Guest results stay in the browser.
- **Shared play** supports accounts, weekly and monthly rankings, challenge links and two-player rooms on the same server.
- **Administration** lets editors review reports, maintain questions, upload category artwork and import an [Excel workbook](web/template.xlsx).

## How the live site works

The browser runs HTML, CSS and JavaScript. Render hosts the Python server, which connects to Supabase PostgreSQL over TLS using Psycopg.

**Signed-in players keep their scores across redeployments.** Supabase stores accounts, quiz history, question edits, reports and topic images by URL. The server calculates rankings from saved results. Live multiplayer rooms stay in server memory and end when the server restarts.

## Deploy your own copy on Render

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Pranay-Sai-Nadh-2006/purana-quiz)

Review the [Blueprint](render.yaml) in Render, confirm the free plan and deploy. When the service is live, share its HTTPS URL. The first request after inactivity can take longer.

The Blueprint alone uses temporary SQLite storage. A restart, spin-down or redeployment can erase that copy’s data. For persistent storage like the live site, follow the [Supabase setup guide](web/README.md#supabase) and set `DATABASE_URL` in Render before accepting sign-ups.

Run a single server instance for multiplayer. Render generates a separate `QUIZ_ADMIN_KEY` for your service. Keep both credentials in the server environment and out of GitHub.

## Run the web app

Local development uses SQLite by default. To use [PostgreSQL](web/README.md#postgresql-storage), set `DATABASE_URL` to a development database. Use Python 3.11 or later. From the repository root, run the following commands on macOS or Linux.

```sh
cd web
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python server.py
```

On Windows PowerShell, use `py -m venv .venv` and `.\.venv\Scripts\Activate.ps1` for the environment steps.

Open [localhost on port 3000](http://localhost:3000). To try multiplayer, open two browser sessions, create a room in one and join with the six-character code in the other.

The first run creates `.purana-data/` at the repository root. Keep the database and admin key private. This development server is intended for trusted testing. Review security, privacy and hosting before a public deployment.

## Offline and mobile editions

- **Offline browser** — Open `web/index.html` with its supporting files in place. To build a single portable HTML file, run `node build.cjs` inside `web/`.
- **Android and iOS** — The [Capacitor projects](mobile/README.md) include a local copy of the web client. Building signed apps requires the relevant platform SDKs and signing credentials.

Accounts, multiplayer, shared rankings and administration require the server.

## Development and testing

From `web/`, run `python test_server.py` to test the API with an isolated temporary database. Run `node build.cjs` after editing the bundled questions to validate the bank and rebuild the offline file and server data. Restart the server to load the updated bank.

See the [web development guide](web/README.md) for question editing, source review and imports. When updating mobile, refresh the frontend files in `mobile/www/` and run `npm run sync` from `mobile/`.
