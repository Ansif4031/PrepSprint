import { getApp, getApps, initializeApp } from "firebase/app";

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const configured =
  config.apiKey && config.authDomain && config.projectId && config.appId;

if (!configured && Object.values(config).some(Boolean)) {
  console.warn(
    "PrepSprint needs a Firebase API key, auth domain, project ID and app ID to initialize Firebase.",
  );
}

export const firebaseApp = configured
  ? getApps().some((app) => app.name === "[DEFAULT]")
    ? getApp()
    : initializeApp(config)
  : null;
