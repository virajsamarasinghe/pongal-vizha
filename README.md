# 🌾 Pongal Vizha · Creative Software

A festive Thai Pongal event site: a welcome screen with a live countdown and temple-band sound, plus quizzes with videos, a live leaderboard and an answer reveal. Built with Next.js 16 and MongoDB.

Colours mix the Pongal harvest (turmeric, saffron, sugarcane green, kumkum red, rice white, clay) with Creative Software's brand violet `#6941C6`, magenta `#E7004C` and the Poppins font.

## Features

**Projector screen (`/admin/screen`, admin only)**
- The big-screen hero for the event hall: sunrise sky, thoranam, a self-drawing kolam and the Pongal pot on a three-stone hearth.
- The milk foams and bubbles as the time approaches, then boils over at zero.
- Countdown to the time the admin sets, kept in sync with the server clock. It updates live within about 10 seconds when the admin changes it.
- Sound (click **Enable sound**): a synthesized nadaswaram and thavil melody (or the admin's uploaded track), ticks through the last minute, then a conch, drum roll and temple bells at zero.
- A giant 10…1 full-screen count, and a QR code that takes phones to the player page.
- A full-screen button (**⛶**). Open it from **📺 Projector** in the admin bar.

**Player page (`/`)**
- The page players open on their phones by scanning the QR code.
- A festive greeting, the countdown until the quizzes open, and then the list of quizzes to play. It updates by itself.

**Question videos: watch, then answer**
- Give a question a video in the quiz editor, and players must watch it to the end before the answers unlock.
- Skipping ahead and speeding up are blocked until then. Going back and rewatching are fine.
- The question's answer timer starts only after the video ends.
- If a phone blocks autoplay, a big **▶ Tap to watch** button appears. If the video can't load at all, the answers unlock so nobody is stuck.

**Quiz timer, marks and ranking**
- In **Admin → Quizzes**, every quiz has a timer panel:
  - **▶ Start now** for 5, 10, 15 or any number of minutes, or **🗓 Schedule…** to open it at a set time.
  - While it runs: **＋1 min**, **＋5 min**, or **⏹ End now**. **↺ Remove timer** makes the quiz follow the event start time again.
  - **🧹 Clear answers** deletes all answers so the quiz can be run again.
- Starting a timer puts that quiz on the projector automatically. Use **📺 Show this quiz on projector** or **Back to welcome on projector** to switch.
- On phones:
  - Before the start, players see a "Quiz starts in" countdown, and the quiz opens by itself.
  - While playing, a "Quiz closes in" bar runs. When time is up, their answers are sent automatically.
  - Each player can play once per device.
- Marks are counted on the server. Answers are accepted for 15 seconds after closing, for slow networks; after that they are refused.
- Ranking: highest marks first. On a tie, the faster player ranks higher; if still tied, whoever finished first.
- After finishing, players see a **live rank** (for example #3 of 25) with a countdown to the final ranking. It becomes the **final rank** when the quiz closes.
- On the projector:
  - Before the start: countdown, QR code and how to play.
  - While running: timer ring, how many players have finished, and the live top 5.
  - When time is up: the **winners ceremony** (below).

**Winners ceremony**
- A theatre stage with red velvet curtains, a gold-fringed valance and spotlights.
- The curtains open, then:
  1. A drumroll and sweeping spotlight with "3rd place goes to…", then 3rd rises on the bronze podium with a short victory call and applause.
  2. The same for 2nd, on silver.
  3. A longer drumroll for 1st, then gold, a crown, rotating rays, the full brass fanfare with conch and temple bells, applause, fireworks and falling petals.
- Afterwards, places 4–10 appear.
- The music is synthesized in the browser (no licensed tracks). The band pauses for the drumrolls and returns afterwards.
- **On the projector:** it plays by itself when the quiz closes. In **Admin → Quizzes**, **Play winners ceremony on projector** (or **Replay**) runs it again at any time.
- **On the leaderboard page (`/leaderboard/<quizId>`):** visitors press **Start the winners ceremony**, since browsers need a click before playing sound. **Skip** and **Replay** are available.

**Quizzes (`/quiz`)**
- Players enter their name and team (optional), watch an optional intro video, then answer one question at a time. Each question can have its own video and timer.
- Scoring happens on the server; correct answers are never sent to the browser while someone is playing.
- The result page shows score, rank and time. Its **Answers** section opens live when the host turns on **Reveal answers**.
- The live leaderboard (`/leaderboard/[id]`) shows a podium and refreshes every 5 seconds, so it works on a big screen.

**Admin (`/admin`)**
- Event: title, tagline, start time, quick buttons (+1/5/15/60 min, **Start now**, **Clear**), an option to lock quizzes until the start, and background music.
- Quizzes: build questions, mark the correct option, set points, timer, an explanation and a video per question. Use the toggles to set a quiz live and to reveal answers.
- Answers: live stats per question (option distribution and % correct), a participant × question grid, CSV export, and **Clear answers** after a rehearsal.
- Videos & music: drag-and-drop upload with progress. Files go **straight from the browser to Cloudinary** (signed by the server, sent in 20 MB chunks), so large videos never pass through the app server and play from Cloudinary's CDN. If Cloudinary isn't configured, uploads fall back to MongoDB GridFS.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill it in:

   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017   # or your MongoDB Atlas URI
   MONGODB_DB=pongal_vizha
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=choose-a-strong-password
   ADMIN_SECRET=a-long-random-string
   MAX_UPLOAD_MB=500

   # Cloudinary: Settings > API Keys in the Cloudinary console
   CLOUDINARY_CLOUD_NAME=your-cloud-name
   CLOUDINARY_API_KEY=123456789012345
   CLOUDINARY_API_SECRET=your-api-secret
   CLOUDINARY_FOLDER=pongal-vizha
   ```

   Cloudinary's free plan caps each video at 100 MB; paid plans allow larger files.

3. Run the dev server:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000 for the welcome screen and http://localhost:3000/admin for the admin panel.

For production, run `npm run build` and then `npm start`. Uploads are streamed, so put them behind a host or proxy that allows large request bodies; on nginx that means setting `client_max_body_size`.

## Running the event

1. In **Admin → Videos & music**, upload clips (and a music track if you want one).
2. In **Admin → Quizzes**, create a quiz, attach videos and switch on **Live for participants**.
3. In **Admin → Event**, set the start time.
4. Click **📺 Projector** in the admin bar, move that window to the projector, press **⛶** for full screen and click **Enable sound**.
5. Players scan the QR code (or open `/`) on their phones. When the pot boils over, the quizzes open on their phones.
6. Show `/leaderboard/<quizId>` on screen. When you're ready, open **Answers** and click **Reveal answers to players**.

## Project structure

```
src/
  app/
    page.tsx                 player welcome (phones)
    admin/screen/            projector screen (admin only)
    quiz/, result/, leaderboard/
    admin/login, admin/(panel)/…   admin pages (cookie-protected)
    api/…                    route handlers (MongoDB)
  components/                Decor (thoranam, kolam, sun, sugarcane), PongalPot, Petals, …
  lib/
    mongodb.ts               connection + GridFS bucket
    auth.ts                  signed admin session cookie
    data.ts                  settings, quiz validation/serialisation
    cloudinary.ts            upload signing, response verification, delete
    festive-audio.ts         Web Audio temple band, bells, conch, ticks
```

MongoDB collections: `settings`, `quizzes`, `submissions`, `media` (Cloudinary upload records), and the GridFS fallback bucket (`media.files` / `media.chunks`).

How an upload works with Cloudinary:
1. The admin page asks `/api/admin/media/sign` for signed upload parameters (the API secret never leaves the server).
2. The browser uploads the file directly to Cloudinary, in 20 MB chunks.
3. The browser sends Cloudinary's response to `/api/admin/media/register`, which checks Cloudinary's signature and saves the record in MongoDB.
4. The app always links media as `/api/media/<id>`, which redirects to the Cloudinary CDN URL.


Vvvvv
