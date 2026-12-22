import { targets } from "./plan.js";

export function dueFollowUp(row, today) {
  return (
    row.followUp &&
    row.followUp <= today &&
    !["Offer", "Rejected"].includes(row.status)
  );
}

export function reminders(db, today, elapsed, hour, checks) {
  const result = [];
  if (
    db.routineEnabled === false &&
    !db.tasks.length &&
    !db.dsa.length &&
    !db.jobs.length
  )
    return result;
  const add = (id, title, detail, to) => result.push({ id, title, detail, to });
  const active = elapsed >= 0 && elapsed < 84;
  const week = Math.floor(elapsed / 7) + 1;
  const remaining = 6 - (elapsed % 7);
  const ending = active && remaining <= 1;
  const pending = db.tasks.filter((t) => !t.done);
  const weekLink = (w) => "/plan?week=" + w + "&pending=1";
  const summary = (rows) =>
    rows
      .slice(0, 2)
      .map((t) => t.title)
      .join(" · ") +
    (rows.length > 2 ? " +" + (rows.length - 2) + " more" : "");
  const count = (n) => n + " task" + (n === 1 ? "" : "s");
  if (ending) {
    const open = pending.filter((t) => t.week === week);
    if (open.length)
      add(
        "week-" + week,
        "Week " +
          week +
          " ends " +
          (remaining ? "tomorrow" : "today") +
          " · " +
          count(open.length) +
          " left",
        summary(open),
        weekLink(week),
      );
  }
  const late = pending
    .filter((t) => t.week < week)
    .sort((a, b) => a.week - b.week);
  if (late.length) {
    const w = late[0].week;
    add(
      "late-" + w,
      count(late.length) + " overdue",
      "Week " + w + " · " + summary(late.filter((t) => t.week === w)),
      weekLink(w),
    );
  }
  const jobs = db.jobs
    .filter((t) => dueFollowUp(t, today))
    .sort((a, b) => a.followUp.localeCompare(b.followUp));
  if (jobs.length)
    add(
      "jobs-" + jobs[0].id,
      jobs.length + " follow-up" + (jobs.length === 1 ? "" : "s") + " due",
      jobs[0].company + " · " + jobs[0].role + " · " + jobs[0].followUp,
      "/jobs?due=1",
    );
  const solved = db.dsa.filter(
    (x) => x.status === "Solved" && x.date >= db.start && x.date <= today,
  );
  if (ending) {
    const start = new Date(Date.parse(today) - (elapsed % 7) * 86400000)
      .toISOString()
      .slice(0, 10);
    const n = solved.filter((x) => x.date >= start).length;
    const goal = targets[week - 1];
    if (n < goal)
      add(
        "dsa-" + week,
        "Week " + week + " DSA target · " + n + " of " + goal,
        "Solve " +
          (goal - n) +
          " more by " +
          (remaining ? "tomorrow" : "the end of today") +
          ".",
        "/dsa",
      );
  } else if (elapsed >= 7) {
    const goal = targets.slice(0, week - 1).reduce((a, b) => a + b, 0);
    if (solved.length < goal)
      add(
        "catchup",
        "DSA catch-up · " + (goal - solved.length) + " behind",
        solved.length +
          " solved against a target of " +
          goal +
          " through week " +
          Math.min(week - 1, 12) +
          ".",
        "/dsa",
      );
  }
  if (active && hour >= 18) {
    const left = checks.filter((x) => !x).length;
    if (left && db.routineEnabled !== false)
      add(
        "routine",
        "Today’s checklist · " + left + " left",
        "Finish your daily routine before midnight to keep your streak.",
        "/",
      );
    const apps = Math.max(
      0,
      db.goals[1] - db.jobs.filter((x) => x.date === today).length,
    );
    const refs = Math.max(0, db.goals[2] - (db.messages[today] || 0));
    if (apps || refs)
      add(
        "outreach",
        "Daily outreach goals",
        [apps && apps + " applications", refs && refs + " referral messages"]
          .filter(Boolean)
          .join(" and ") + " remaining.",
        "/jobs",
      );
  }
  return result;
}

export function scheduledReminders(db, now = new Date()) {
  const notifications = [];

  for (let i = 0; i <= 84; i++) {
    const at = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + i,
      18,
    );
    if (at <= now) continue;
    const day = [
      at.getFullYear(),
      String(at.getMonth() + 1).padStart(2, "0"),
      String(at.getDate()).padStart(2, "0"),
    ].join("-");
    const checks = Array.from(
      { length: 5 },
      (_, j) =>
        db.daily[day]?.[j] ??
        (j === 4 &&
          db.speech
            .filter((r) => r.date === day)
            .reduce((n, r) => n + r.minutes, 0) >= db.goals[3]),
    );
    const elapsed = (Date.parse(day) - Date.parse(db.start)) / 86400000;
    const items = reminders(db, day, elapsed, 18, checks);
    if (!items.length) continue;
    if (elapsed > 84 && !db.jobs.some((r) => r.followUp === day)) continue;
    const first = items[0];
    notifications.push({
      id: 1000 + i,
      title: "PrepSprint",
      body: first.title,
      schedule: { at, allowWhileIdle: true },
      autoCancel: true,
      isExactNotification: false,
    });
  }
  return notifications;
}
