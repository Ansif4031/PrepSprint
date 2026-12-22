import { android, allowAlerts, scheduleAlerts } from "./native";
import React, { useState, useEffect, useRef } from "react";
import { Bell, X, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useApp } from "./ui";
import { usePlan } from "./Account";
import { date } from "./data";
import { reminders } from "./reminders";

export default function Notifications() {
  const { db, elapsed, now, complete } = useApp();
  const { user } = usePlan();
  const key = "alerts:" + user.uid;
  const today = date();
  const items = reminders(db, today, elapsed, now.getHours(), complete(today));
  const [open, show] = useState(false);
  const [enabled, enable] = useState(
    () =>
      localStorage.getItem(key) === "on" &&
      (android || window.Notification?.permission === "granted"),
  );
  const [notice, message] = useState("");
  const [read, mark] = useState(() =>
    JSON.parse(localStorage.getItem(key + ":read") || "{}"),
  );
  const root = useRef(null);
  const unread = items.filter(
    (x) => read.day !== today || !read.ids.includes(x.id),
  );
  function seen() {
    const value = { day: today, ids: items.map((x) => x.id) };
    localStorage.setItem(key + ":read", JSON.stringify(value));
    mark(value);
  }
  useEffect(() => {
    if (!open) return;
    function outside(e) {
      if (!root.current?.contains(e.target)) show(false);
    }
    function escape(e) {
      if (e.key === "Escape") show(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  async function toggle() {
    message("");
    if (enabled) {
      enable(false);
      localStorage.removeItem(key);
      return;
    }
    try {
      if (android) {
        if (!(await allowAlerts()))
          return message(
            "Allow notifications in Android settings to receive reminders.",
          );
        localStorage.setItem(key, "on");
        enable(true);
        return;
      }
      if (!window.Notification) throw Error();
      if ((await Notification.requestPermission()) !== "granted")
        return message(
          "Allow notifications in your browser’s site settings to turn on alerts.",
        );
      localStorage.setItem(key, "on");
      enable(true);
    } catch {
      message(
        "Browser alerts are unavailable here. The bell still shows your reminders.",
      );
    }
  }
  useEffect(() => {
    if (!android) return;
    scheduleAlerts(enabled ? db : null).catch(() =>
      message(
        "Could not schedule reminders. Check Android notification permissions.",
      ),
    );
  }, [enabled, db, today]);
  useEffect(() => {
    if (android || !enabled || !unread.length || open) return;
    const sent = JSON.parse(localStorage.getItem(key + ":sent") || "{}");
    const ids = sent.day === today ? sent.ids : [];
    const fresh = unread.filter((x) => !ids.includes(x.id));
    if (!fresh.length) return;
    try {
      const alert = new Notification("PrepSprint", {
        body:
          fresh[0].title +
          (fresh.length > 1
            ? " · " + (fresh.length - 1) + " more reminders"
            : ""),
        tag: "prepsprint",
        icon: "/prepsprint.svg",
      });
      alert.onclick = () => {
        window.focus();
        show(true);
        alert.close();
      };
      localStorage.setItem(
        key + ":sent",
        JSON.stringify({ day: today, ids: ids.concat(fresh.map((x) => x.id)) }),
      );
    } catch {
      enable(false);
      localStorage.removeItem(key);
      message(
        "This browser could not show a notification. In-app reminders are still active.",
      );
    }
  }, [enabled, unread, today, key, open]);
  return (
    <div className="relative" ref={root}>
      <button
        title="Notifications"
        aria-label={"Notifications, " + unread.length + " unread"}
        aria-expanded={open}
        onClick={() => show(!open)}
      >
        <Bell />
        {unread.length > 0 && (
          <span className="alertCount">{unread.length}</span>
        )}
      </button>
      {open && (
        <section className="alerts">
          <header>
            <h2>Notifications</h2>
            <button
              aria-label="Close notifications"
              onClick={() => show(false)}
            >
              <X />
            </button>
          </header>
          {unread.length > 0 && (
            <button className="readAll" onClick={seen}>
              Mark all as read
            </button>
          )}
          {items.length ? (
            items.map((item) => (
              <Link
                key={item.id}
                to={item.to}
                onClick={() => {
                  show(false);
                  window.scrollTo(0, 0);
                }}
              >
                <div>
                  <b>{item.title}</b>
                  <p>{item.detail}</p>
                </div>
                <ChevronRight size={16} />
              </Link>
            ))
          ) : (
            <p className="py-5">
              You’re all caught up. No reminders right now.
            </p>
          )}
          <footer>
            <button onClick={toggle} aria-pressed={enabled}>
              {enabled ? "Turn off" : "Turn on"}{" "}
              {android ? "Android reminders" : "browser alerts"}
            </button>
            <p>
              {notice ||
                (android
                  ? "Reminders are scheduled for around 6 PM using the last plan opened on this phone."
                  : "Alerts run while PrepSprint is open. Weekly reminders start two days before the next week.")}
            </p>
          </footer>
        </section>
      )}
    </div>
  );
}
