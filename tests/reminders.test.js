import test from "node:test";
import assert from "node:assert/strict";
import { reminders, scheduledReminders } from "../src/reminders.js";
const db = {
  tasks: [{ week: 1, title: "Graphs", done: false }],
  start: "2026-12-02",
  dsa: [],
  jobs: [],
  goals: [2, 5, 5, 30],
  messages: {},
};
function ids(day, data = db, hour = 12) {
  return reminders(data, "2026-12-08", day, hour, [false]).map((x) => x.id);
}
test("end of week and rollover", () => {
  assert.deepEqual(ids(-1), []);
  assert.deepEqual(ids(4), []);
  assert.deepEqual(ids(5), ["week-1", "dsa-1"]);
  assert.deepEqual(ids(6), ["week-1", "dsa-1"]);
  assert.deepEqual(ids(7), ["late-1", "catchup"]);
  assert.deepEqual(ids(84, db, 20), ["late-1", "catchup"]);
});
test("completed work clears reminders", () => {
  assert.deepEqual(
    ids(6, {
      ...db,
      tasks: [{ week: 1, done: true }],
      dsa: Array(10).fill({ date: "2026-12-07", status: "Solved" }),
    }),
    [],
  );
});
test("daily timing and follow-up exclusions", () => {
  assert.deepEqual(ids(1, db, 18), ["routine", "outreach"]);
  assert.deepEqual(
    ids(1, {
      ...db,
      jobs: ["Offer", "Rejected", "Interview"].map((status, id) => ({
        id,
        status,
        followUp: "2026-12-08",
      })),
    }),
    ["jobs-2"],
  );
});
test("Android schedules a single daily reminder and skips elapsed times", () => {
  const input = { ...db, speech: [], daily: {} };
  const results = scheduledReminders(input, new Date(2026, 11, 7, 19));
  assert.match(results[0].body, /Week 1 ends today/);
  assert.equal(results[0].schedule.at.getDate(), 8);
  assert.equal(results[0].schedule.at.getHours(), 18);
  assert.equal(new Set(results.map((r) => r.id)).size, results.length);
  assert.equal(
    scheduledReminders({ ...input, tasks: [] }, new Date(2027, 11, 7, 19))
      .length,
    0,
  );
});
