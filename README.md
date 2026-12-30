# PrepSprint

PrepSprint is a React and Capacitor job search tracker. It uses Firebase Authentication with Google and stores one private Firestore document per account at `prepsprint/{uid}`.

## Getting started

Use Node 22.12+ or 24+ and run `npm ci`. Configure the web app values shown in `.env.example` in `.env.local` or the existing ignored `.env`. Enable Google sign-in in Firebase, authorize the web hostname, and apply the relevant access rules from `firestore.rules` to the default Firestore database. Never include a private signing key or service account in Vite variables.

Run `npm run dev` for the web server and `node --test tests/*.test.js` for reminder tests.

## Building

| Command | Output |
| --- | --- |
| `npm run build:web` | Production website in `dist/` |
| `npm run build:apk` | Installable test app in `artifacts/PrepSprint-debug.apk` |
| `npm run build:aab` | Play bundle in `artifacts/PrepSprint-unsigned.aab` or `PrepSprint-release.aab` when signed |
| `npm run build` or `npm run build:all` | All three targets |

Web-only hosting should run `npm run build:web` and rewrite application routes to `index.html`. Android builds rebuild and sync the web assets automatically. To regenerate native images after changing the logo, run `node scripts/icons.mjs`.

On another machine install Java 21, Android SDK platform 36, build tools 36.0.0 and platform tools. Set JAVA_HOME and ANDROID_HOME. The build uses the Gradle wrapper or the local toolchain in the ignored `.toolchain/` directory when present.

## Android sign-in

Use the web OAuth client ID of the Firebase project for `VITE_GOOGLE_WEB_CLIENT_ID`. Register an Android app with package `com.prepsprint.app` in the same Firebase project. Add the SHA-1 and SHA-256 fingerprints of the certificate used to sign the installed app. For the test APK, use `apksigner verify --print-certs artifacts/PrepSprint-debug.apk`. For Google Play installs, register the Play app signing certificate. Credential Manager obtains a Google ID token and passes it to the existing Firebase web SDK. This integration does not require a service account.

## Android release signing

An unsigned bundle cannot be uploaded directly to Play. Set these four environment variables in your shell or CI secret store before running `npm run build:aab`.

- `PREPSPRINT_KEYSTORE` — absolute path to the upload keystore
- `PREPSPRINT_STORE_PASSWORD`
- `PREPSPRINT_KEY_ALIAS`
- `PREPSPRINT_KEY_PASSWORD`

Keep the key backed up outside this repository. Update versionCode and versionName in `android/app/build.gradle` for each release.

## Reminders

On Android, turn on reminders in the notification bell and grant permission. Local reminders use the device time zone and the last plan loaded on this phone. They can fire around 6 PM while the app is closed. Reopen the app to refresh changes made on other devices. Signing out cancels scheduled reminders. The browser version uses browser notifications while the site is open. No push server is required.

## Connect Claude.ai

1. Open your plan once on https://prepsprint-gamma.vercel.app/ and confirm it has synced.
2. In Claude’s connector settings, add a custom connector called PrepSprint with the remote URL `https://prepsprint-gamma.vercel.app/api/mcp`. Leave the OAuth client fields blank for automatic registration.
3. Connect, sign in to the same Google account and approve access. This grants Claude permission to read, create, update and delete entries. To revoke it, use **Disconnect Claude** in PrepSprint Settings and wait for the change to sync.
4. Ask Claude to list your tasks, make a week 2 study plan, mark a specific task complete or update job applications. Return to the app or reload to see changes. The connector never sends an application or contacts an employer.

The remote server uses streamable HTTP, OAuth with PKCE, a Claude callback allowlist and the existing Firebase account permissions. One active grant per plan is supported. Encrypted access tokens expire after 50 minutes and refresh tokens rotate on use. The generated server-only key changes on each hosted build, so reconnect after a deployment. A persistent, high-entropy server-only `MCP_SECRET` of at least 32 characters can keep connections across builds. Never use a VITE_ prefix for it. Set `PREPSPRINT_READ_ONLY=1` on the server to limit access to dashboard and list tools.

Run `npm test` to test tool behavior and OAuth with simulated data.
