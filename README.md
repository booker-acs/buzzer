# Classroom Buzzer

A live quiz buzzer for the classroom. Students join from any device, type
their name, and see a big buzzer button. You control a lock/unlock state
from a teacher dashboard, and the first student to buzz in (once unlocked)
is announced instantly to everyone.

- **Student view:** `/` — name entry, then the buzzer
- **Teacher view:** `/teacher` — connected students, lock/unlock, clear names

No accounts, no database setup beyond one click on Vercel. Everyone stays in
sync by polling a shared session stored in Redis, so it works across as many
devices as you have students.

## How it works

- The **teacher dashboard** unlocks the buzzers to start a round.
- Students tap **BUZZ**. Whoever's tap reaches the server first is recorded
  as the winner — this is decided atomically on the server, so it's accurate
  even if two students tap within the same second.
- The buzzers **auto-lock** the instant someone wins, so only one winner
  counts per round.
- Click **Unlock buzzers** again to clear the winner and start the next round.
- **Clear all names** wipes the whole roster (and everyone's score) — useful
  between class periods.

## Scoring

- When a student buzzes in, mark their answer **Correct (+10)** or
  **Wrong (+0)** right from the winner spotlight. Grading resolves the round
  automatically, so you're ready to unlock the next question.
- Award **+5 Bonus** to any student at any time — handy for bonus questions
  that don't go through the buzzer.
- Use the **±pts** field on any student's row to apply a custom adjustment
  (positive or negative) — for penalties, rule violations, or manual
  corrections. Type a number and hit Apply or Enter.
- Students see their own running total on their buzzer screen. The teacher
  dashboard shows everyone's score next to their name.

There's a small sync delay (under a second) between a button press and
everyone seeing the result — that's expected, and it doesn't affect who
actually won, since the server timestamps every buzz the instant it arrives.

## One-time setup

### 1. Push this to GitHub

Create a new repo and push this folder to it.

### 2. Import into Vercel

Go to [vercel.com/new](https://vercel.com/new) and import the GitHub repo.
Use the default settings (Framework Preset: Next.js) and deploy.

### 3. Add a Redis database

The app needs somewhere to store session state so all devices stay in sync.

1. In your Vercel project, go to the **Storage** tab.
2. Choose **Redis** from the marketplace (Upstash) and create a database.
3. Connect it to this project — Vercel automatically adds the
   `KV_REST_API_URL` and `KV_REST_API_TOKEN` environment variables for you.
4. Redeploy the project (Vercel usually prompts you to; if not, trigger a
   redeploy from the Deployments tab) so it picks up the new variables.

That's it — the app is live.

## Using it in class

- Bookmark `your-app.vercel.app/teacher` on **your** device only. That page
  isn't password-protected — anyone with the link can lock/unlock or clear
  names — so just don't share it with students.
- Share `your-app.vercel.app` (the root URL) with students to join.
- Everything resets when you click **Clear all names**, ready for the next
  class period.

## Local development

```bash
npm install
vercel env pull .env.local   # pulls KV_REST_API_URL / KV_REST_API_TOKEN from your Vercel project
npm run dev
```

Then open `http://localhost:3000` for the student view and
`http://localhost:3000/teacher` for the dashboard.
