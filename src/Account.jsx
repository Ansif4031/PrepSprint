import ClaudeConnect from "./ClaudeConnect";
import { android, googleLogin, scheduleAlerts } from "./native";
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithCredential,
  signOut,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDoc,
  runTransaction,
} from "firebase/firestore/lite";
import { firebaseApp } from "./firebase";
import { initial, valid, loadPlan } from "./data";
import { LogOut, Cloud } from "lucide-react";

const auth = firebaseApp && getAuth(firebaseApp);
const store = firebaseApp && getFirestore(firebaseApp);
const Session = createContext(null);
function restorePlan(data) {
  const clean = loadPlan(data);
  if (clean === data) return data;
  const changed = ["tasks", "design", "projects"].some(
    (key) => clean[key].length !== data[key].length,
  );
  if (
    changed &&
    (clean.routineEnabled || Object.keys(data.messages).length) &&
    !confirm(
      "Remove untouched starter tasks, design topics and projects? Your edits, completed work and personal entries will stay. Cancel to keep the full plan.",
    )
  ) {
    return { ...data, planVersion: 2 };
  }
  return clean;
}
function message(err) {
  if (
    err.message?.includes("CONFIGURATION_NOT_FOUND") ||
    ["auth/configuration-not-found", "auth/operation-not-allowed"].includes(
      err.code,
    )
  )
    return "Enable Google sign-in in Firebase Authentication for this project.";
  if (err.code === "auth/unauthorized-domain")
    return "Add this hostname to the authorized domains in Firebase Authentication.";
  if (err.code === "auth/popup-blocked")
    return "Allow pop-ups for this site to sign in.";
  return (
    "Could not sign in. " + (err.code || "Check your connection and try again.")
  );
}
export function Account({ detailed = false }) {
  const { user, status, logout } = useContext(Session);
  return (
    <div className="toolbar">
      {detailed && <span>{user.email}</span>}
      <span className={detailed ? "flex gap-2" : "desktop gap-2"}>
        <Cloud size={17} />
        {status}
      </span>
      <button title="Sign out" onClick={logout}>
        <LogOut />
        {detailed && "Sign out"}
      </button>
    </div>
  );
}
function GoogleButton({ login, busy }) {
  return (
    <button
      className="google"
      disabled={busy || !auth}
      onClick={login}
      aria-label="Sign in with Google"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.74 3.27-8.09Z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.99.66-2.25 1.05-3.71 1.05-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.15a11 11 0 0 0 0 9.88Z"
        />
        <path
          fill="#EA4335"
          d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.85 6.06L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37Z"
        />
      </svg>
      {busy ? "Signing in…" : "Sign in with Google"}
    </button>
  );
}
export function SessionProvider({ children }) {
  const [user, identify] = useState(auth ? undefined : null),
    [error, report] = useState(""),
    [busy, wait] = useState(false);
  useEffect(
    () =>
      auth
        ? onAuthStateChanged(auth, (u) => {
            if (!u && android) scheduleAlerts(null).catch(() => {});
            identify(u);
            report("");
          })
        : undefined,
    [],
  );
  async function login() {
    if (!auth)
      return report(
        "Add Firebase web configuration to your environment and restart PrepSprint.",
      );
    wait(true);
    report("");
    try {
      if (android) {
        const { idToken } = await googleLogin();
        await signInWithCredential(
          auth,
          GoogleAuthProvider.credential(idToken),
        );
      } else await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (e) {
      if (e.code !== "auth/popup-closed-by-user") report(message(e));
    } finally {
      wait(false);
    }
  }
  if (!user)
    return (
      <div className="loginPage">
        <section className="loginPanel">
          <div className="brand">
            <img src="/prepsprint.svg" width="40" height="40" alt="" />
            <span>
              Prep<span style={{ color: "var(--accent)" }}>Sprint</span>
            </span>
          </div>
          <h1>Welcome to PrepSprint</h1>
          <p>Sign in to access your 12-week plan and track your job search.</p>
          {user === undefined ? (
            <p role="status">Checking sign-in…</p>
          ) : (
            <GoogleButton login={login} busy={busy} />
          )}
          {(!auth || error) && (
            <p role="alert">
              {error ||
                "Firebase setup is incomplete. Check the web app settings in .env and restart the server."}
            </p>
          )}
        </section>
      </div>
    );
  if (new URLSearchParams(location.search).get("connect") === "claude")
    return <ClaudeConnect user={user} />;
  return (
    <Workspace key={user.uid} {...{ user, error, report }}>
      {children}
    </Workspace>
  );
}
function Workspace({ user, error, report, children }) {
  const [db, set] = useState(null),
    [status, mark] = useState("Connecting…"),
    [attempt, retry] = useState(0);
  const ref = React.useMemo(() => doc(store, "prepsprint", user.uid), [user]);
  const version = useRef(0),
    saved = useRef(null),
    queue = useRef(Promise.resolve()),
    latest = useRef(null),
    previousTheme = useRef(null);
  const cache = "prepsprint:" + user.uid;
  useEffect(() => {
    let active = true;
    getDoc(ref)
      .then((snapshot) => {
        if (!active) return;
        const remote = snapshot.data();
        if (remote) {
          const data = JSON.parse(remote.payload);
          if (!valid(data) || !Number.isInteger(remote.revision)) throw Error();
          version.current = remote.revision;
          saved.current = remote.payload;
        }
        const pending = JSON.parse(localStorage.getItem(cache) || "null");
        if (
          pending &&
          pending.payload !== saved.current &&
          confirm(
            "Restore unsynced edits from this device? Cancel to discard them and use the cloud copy.",
          )
        ) {
          version.current = pending.revision;
          set(restorePlan(JSON.parse(pending.payload)));
          return;
        }
        localStorage.removeItem(cache);
        if (remote) {
          set(restorePlan(JSON.parse(remote.payload)));
          mark("Synced");
          return;
        }
        set({
          ...initial(),
          name: user.displayName?.trim().split(/\s+/)[0] || "",
        });
      })
      .catch((e) => {
        if (active)
          report(
            "Could not load your plan. Check Firestore access and your connection. " +
              (e.code || ""),
          );
      });
    return () => {
      active = false;
    };
  }, [ref, attempt]);
  // Fetch edits made by Claude when returning to an idle app.
  useEffect(() => {
    if (status !== "Synced") return;
    let active = true;
    async function reload() {
      if (localStorage.getItem(cache) || document.querySelector("dialog[open]"))
        return;
      const remote = await getDoc(ref)
        .then((s) => s.data())
        .catch(() => null);
      if (
        !active ||
        !remote ||
        !Number.isInteger(remote.revision) ||
        remote.revision <= version.current ||
        localStorage.getItem(cache)
      )
        return;
      const data = JSON.parse(remote.payload);
      if (!valid(data)) return;
      version.current = remote.revision;
      saved.current = remote.payload;
      set(data);
    }
    window.addEventListener("focus", reload);
    return () => {
      active = false;
      window.removeEventListener("focus", reload);
    };
  }, [status, cache, ref]);
  useEffect(() => {
    if (!db) return;
    const payload = JSON.stringify(db);

    const themeChanged = previousTheme.current !== db.theme;
    previousTheme.current = db.theme;
    latest.current = payload;
    if (payload === saved.current && !localStorage.getItem(cache)) return;
    mark("Saving…");
    localStorage.setItem(
      cache,
      JSON.stringify({ payload, revision: version.current }),
    );
    const enqueueSave = () => {
      queue.current = queue.current
        .then(async () => {
          if (auth.currentUser?.uid !== user.uid) return;
          const revision = version.current + 1;
          await runTransaction(store, async (tx) => {
            const snapshot = await tx.get(ref);
            if ((snapshot.data()?.revision ?? 0) !== revision - 1)
              throw Error("conflict");
            tx.set(ref, { payload, revision });
          });
          version.current = revision;
          saved.current = payload;
          if (latest.current === payload) {
            localStorage.removeItem(cache);
            mark("Synced");
            report("");
          } else
            localStorage.setItem(
              cache,
              JSON.stringify({ payload: latest.current, revision }),
            );
        })
        .catch((e) => {
          mark("Not synced");
          report(
            e.message === "conflict"
              ? "Another session changed this plan. Export your edits in Settings, then reload to choose the cloud copy."
              : "Saved on this device only. Check your connection and Firestore permissions, then reload to retry. " +
                  (e.code || ""),
          );
        });
    };
    if (themeChanged) {
      enqueueSave();
      return;
    }
    const timer = setTimeout(enqueueSave, 350);
    return () => clearTimeout(timer);
  }, [db, ref, cache, user]);
  const logout = async () => {
    // Give an in-flight preference save time to finish even on immediate logout.
    await Promise.race([
      queue.current,
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
    await signOut(auth).catch(() => report("Sign-out failed. Please retry."));
  };
  return (
    <Session.Provider value={{ db, set, user, status, logout }}>
      {error && (
        <div role="alert" className="authAlert">
          {error}
          <button
            onClick={() => {
              report("");
              if (!db) retry((n) => n + 1);
            }}
          >
            {db ? "Dismiss" : "Retry"}
          </button>
        </div>
      )}
      {db ? (
        children
      ) : (
        <div className="p-8 mt-16 toolbar">
          {!error && "Opening your plan…"}
          <button onClick={logout}>Sign out</button>
        </div>
      )}
    </Session.Provider>
  );
}
export const usePlan = () => useContext(Session);
