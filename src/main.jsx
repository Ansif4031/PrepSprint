import { android } from "./native";
import { App as DeviceApp } from "@capacitor/app";
import Notifications from "./Notifications";
import { SessionProvider, Account, usePlan } from "./Account";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  NavLink,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  CodeXml,
  Network,
  FolderKanban,
  GitPullRequest,
  BriefcaseBusiness,
  MessagesSquare,
  Settings as Gear,
  Sun,
  Moon,
  PanelLeft,
  Calendar,
  Menu,
  X,
  Target,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import { initial, date, diff } from "./data";
import { Context, Editor, Progress, pct } from "./ui";
import Dashboard from "./pages/Dashboard";
import { Weekly, Tracker, Interview, Settings } from "./pages/Trackers";
const pages = [
  ["Dashboard", "/", LayoutDashboard, <Dashboard />],
  ["Weekly Plan", "/plan", CalendarDays, <Weekly />],
  ["DSA Tracker", "/dsa", CodeXml],
  ["System Design", "/design", Network],
  ["Projects", "/projects", FolderKanban],
  ["Open Source", "/oss", GitPullRequest],
  ["Job Applications", "/jobs", BriefcaseBusiness],
  ["Interview Prep", "/interview", MessagesSquare, <Interview />],
  ["Settings", "/settings", Gear, <Settings />],
];
function App() {
  const { db, set, user } = usePlan();
  const profileName =
    user.displayName?.trim() || db.name.trim() || user.email || "?";
  const [modal, show] = useState(),
    [menu, toggle] = useState(false),
    [now, time] = useState(new Date());
  useEffect(() => {
    let id = setInterval(() => time(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", db.theme === "Dark");
  }, [db]);
  const location = useLocation(),
    path = location.pathname,
    elapsed = diff(date(), db.start),
    week = Math.max(1, Math.min(12, 1 + Math.floor(elapsed / 7))),
    days = Math.max(0, 84 - elapsed);
  function update(changes) {
    set((prev) => ({ ...prev, ...changes }));
  }
  function save(kind, row) {
    update({ [kind]: db[kind].map((x) => (x.id === row.id ? row : x)) });
  }
  const solved = db.dsa.filter((x) => x.status === "Solved"),
    today = date();
  function complete(d) {
    return [...Array(5).keys()].map(
      (i) =>
        db.daily[d]?.[i] ??
        (i === 4 &&
          db.speech
            .filter((x) => x.date === d)
            .reduce((a, x) => a + x.minutes, 0) >= db.goals[3]),
    );
  }
  function streak(speaking = false) {
    let test = (d) => (speaking ? complete(d)[4] : complete(d).every(Boolean)),
      i = test(today) ? 0 : 1,
      n = 0;
    while (test(date(-i++)) && n < 10000) n++;
    return n;
  }
  return (
    <Context.Provider
      value={{
        db,
        set,
        update,
        save,
        week,
        days,
        elapsed,
        now,
        solved,
        complete,
        streak,
        edit: (kind, row = {}) => show({ kind, row }),
      }}
    >
      <div className={menu ? "shell toggled" : "shell"}>
        {menu && <div className="shade" onClick={() => toggle(false)} />}
        <aside>
          <div className="brand">
            <img src="/prepsprint.svg" width="36" height="36" alt="" />
            <span>
              Prep<span style={{ color: "var(--accent)" }}>Sprint</span>
            </span>
            <button className="mobile" onClick={() => toggle(false)}>
              <X />
            </button>
          </div>
          <nav>
            {pages.map(([name, url, Icon], i) => (
              <React.Fragment key={url}>
                {[0, 2, 6].includes(i) && (
                  <small>
                    {{ 0: "Overview", 2: "Preparation", 6: "Career" }[i]}
                  </small>
                )}
                <NavLink
                  to={url}
                  onClick={() => {
                    if (innerWidth <= 900) toggle(false);
                    window.scrollTo(0, 0);
                  }}
                >
                  <Icon />
                  {name}
                </NavLink>
              </React.Fragment>
            ))}
          </nav>
          <div className="mt-auto p-4">
            <div className="planbox">
              <b className="flex gap-2 items-center">
                <Target />
                12-week plan
              </b>
              <header>
                Week {week} of 12<span>{pct(db.tasks)}%</span>
              </header>
              <Progress value={pct(db.tasks)} />
            </div>
            {db.sample && (
              <button
                className="mx-auto mt-3 text-xs"
                onClick={() =>
                  confirm(
                    "Clear all entries, including edits, and start a fresh plan today?",
                  ) && set(initial())
                }
              >
                Sample data · Start fresh
              </button>
            )}
          </div>
        </aside>
        <div className="workspace">
          <header className="top">
            <div className="flex items-center gap-4">
              <button
                aria-label="Toggle navigation"
                onClick={() => toggle(!menu)}
              >
                <PanelLeft className="desktop" />
                <Menu className="mobile" />
              </button>
              <strong>{pages.find((x) => x[1] === path)?.[0]}</strong>
            </div>
            <div className="flex items-center gap-4">
              <span className="desktop items-center gap-2">
                <Calendar size={16} />
                {now.toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
              <button
                title="Toggle theme"
                onClick={() =>
                  update({ theme: db.theme === "Dark" ? "Light" : "Dark" })
                }
              >
                {db.theme === "Dark" ? <Sun /> : <Moon />}
              </button>
              <Notifications />
              <Account />
              <NavLink
                className="avatar"
                to="/settings"
                aria-label="Profile settings"
              >
                {Array.from(profileName)[0].toUpperCase()}
              </NavLink>
            </div>
          </header>
          <main>
            <Routes key={location.key}>
              {pages.map(([name, url, , page]) => (
                <Route
                  key={url}
                  path={url}
                  element={
                    page || (
                      <Tracker key={url} kind={url.slice(1)} title={name} />
                    )
                  }
                />
              ))}
            </Routes>
          </main>
        </div>
      </div>
      {modal && <Editor {...modal} close={() => show(null)} />}
    </Context.Provider>
  );
}
if (android) {
  document.documentElement.classList.add("android");
  DeviceApp.addListener("backButton", ({ canGoBack }) => {
    const dialog = document.querySelector("dialog[open]");
    if (dialog) dialog.querySelector("button[type=button]")?.click();
    else if (canGoBack) window.history.back();
    else DeviceApp.minimizeApp();
  });
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <SessionProvider>
      <App />
    </SessionProvider>
  </BrowserRouter>,
);
