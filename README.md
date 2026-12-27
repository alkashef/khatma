# ختمة

An Arabic (RTL) web app for completing the Quran as a group: one invite link, 30 juz', each member reserves and marks their own. Members may add a phone number that only the organizer sees; only the organizer can delete a khatma.
Runs on Firebase Hosting, Firestore and anonymous sign-in.

## Layout
- `src/`, `public/`: the app
- `firestore.rules`: access rules
- `functions/`: sends the notifications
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

## See every khatma (app owner only)
The app lists all khatmas, read-only, on phones you approve. Phone numbers stay visible to each khatma's organizer only.

1. Deploy, then open https://khatma-2d990.web.app/#/all in Chrome on your phone. Copy the ID it shows.
2. In the [Firebase console](https://console.firebase.google.com/project/khatma-2d990/firestore/data), start a collection named `admins`. Use the ID as the **Document ID**, add one field (for example `name` = `me`) and save.
3. Close the app fully and reopen it. The home page now has **كل الختمات**.

The ID belongs to that browser. After clearing Chrome's data, or on a new phone, repeat these steps. To remove access, delete the document.

## Notifications (optional, needs the Blaze plan)
Each person chooses on one page (the bell on the home screen), for all their khatmas. Everything is off at first.
- **Progress:** another member finished a part.
- **Reminder:** their own unread parts, every 1, 2, 3 or 7 days at the hour they choose.
- **Due date and result:** when the khatma is completed, or at 9:00 the morning after its end date if it is not.

The bell stays hidden, and nothing is sent, until this one-time setup is done:
1. In the [Firebase console](https://console.firebase.google.com/project/khatma-2d990/usage/details), move the project to **Blaze**. Then set a [spend cap](https://firebase.google.com/docs/projects/billing/spend-caps) on Cloud Functions.
2. In [Project settings > Cloud Messaging](https://console.firebase.google.com/project/khatma-2d990/settings/cloudmessaging), under **Web Push certificates**, press **Generate key pair**. Copy the public key into `PUSH_KEY` in `public/config.js`, and commit.
3. Run `npm run deploy`, then `npm run deploy:notifications`. If the first run of the second command fails on permissions, wait a few minutes and run it again.

On iPhone, the app must first be added to the Home Screen and opened from there.

## Suggestions and bug reports
Sent from the about page (**i**), saved in the `feedback` collection. Read them in the [Firebase console](https://console.firebase.google.com/project/khatma-2d990/firestore/data), or, on an approved phone (above), in **كل الختمات** → **الملاحظات الواردة**.

## Google Play
Steps to publish: [docs/PUBLISH_GOOGLE_PLAY.md](docs/PUBLISH_GOOGLE_PLAY.md)

## Version
`version` in `package.json`, shown with the build date on the app's about page (the **i** on the home screen).

## Commands
```sh
npm install --legacy-peer-deps
npm run build      # bundles src/ into public/app.js
npm run deploy     # build, then deploy hosting, rules and indexes
npm run deploy:notifications   # deploy functions/ (Blaze plan)
npm --prefix functions ci      # needed once for the tests
npx firebase emulators:exec --only auth,firestore,hosting --project demo-khatma "node --test test/rules.test.mjs test/notify.test.mjs && node test/e2e.js"
```
The end-to-end test also needs Playwright with Chromium, and `SHOTS=<folder>` for screenshots.

