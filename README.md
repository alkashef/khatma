# ختمة

An Arabic (RTL) web app for completing the Quran as a group: one invite link, 30 juz', each member reserves and marks their own. Members may add a phone number that only the organizer sees; only the organizer can delete a khatma.
Runs on Firebase Hosting, Firestore and anonymous sign-in.

## Layout
- `src/`, `public/`: the app
- `firestore.rules`: access rules
- `test/`: security-rule and end-to-end tests (Firebase emulators)
- `design/`: early screen designs; the current look is in `public/style.css`

## Commands
```sh
npm install --legacy-peer-deps
npm run build      # bundles src/ into public/app.js
npm run deploy     # build, then deploy hosting and rules
npx firebase emulators:exec --project demo-khatma "node --test test/rules.test.mjs && node test/e2e.js"
```
The end-to-end test also needs Playwright with Chromium, and `SHOTS=<folder>` for screenshots.

