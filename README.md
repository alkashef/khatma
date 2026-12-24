# ختمة

An Arabic (RTL) web app for completing the Quran as a group: one invite link, 30 juz', each member reserves and marks their own. Members may add a phone number that only the organizer sees; only the organizer can delete a khatma.
Runs on Firebase Hosting, Firestore and anonymous sign-in.

## Layout
- `src/`, `public/`: the app
- `firestore.rules`: access rules
- `test/`: security-rule and end-to-end tests (Firebase emulators)
- `design/`: early screen designs; the current look is in `public/style.css`

## Deploy
Use [Google Cloud Shell](https://shell.cloud.google.com/?show=terminal), signed in with the Google account that owns the Firebase project `khatma-2d990`. Nothing is installed on your computer.

First time:
```sh
git clone https://github.com/alkashef/khatma.git ~/khatma-app
cd ~/khatma-app
npm ci --legacy-peer-deps
npm run deploy
```

Every later update:
```sh
cd ~/khatma-app
git pull
npm ci --legacy-peer-deps
npm run deploy
```

- If it says you are not authorized, run `npx firebase login --no-localhost`, follow the prompts, then run `npm run deploy` again. Do not share the login code.
- Success ends with `Deploy complete!`. Then, on each phone, close the app fully and reopen it while online. The app is at https://khatma-2d990.web.app.
- `npm run deploy` publishes the app and the security rules. It does not change stored data.
- For a different Firebase project: enable Anonymous sign-in, create a Firestore database, and put its ID in `.firebaserc` and its web config in `public/config.js`.

## Google Play
Steps to publish: [docs/PUBLISH_GOOGLE_PLAY.md](docs/PUBLISH_GOOGLE_PLAY.md)

## Commands
```sh
npm install --legacy-peer-deps
npm run build      # bundles src/ into public/app.js
npm run deploy     # build, then deploy hosting and rules
npx firebase emulators:exec --project demo-khatma "node --test test/rules.test.mjs && node test/e2e.js"
```
The end-to-end test also needs Playwright with Chromium, and `SHOTS=<folder>` for screenshots.

