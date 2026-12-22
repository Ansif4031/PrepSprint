import test from "node:test";
import assert from "node:assert/strict";
import { initial, template, loadPlan, valid, schemas } from "../src/data.js";
import { reminders } from "../src/reminders.js";
test("first login has no records or alerts", () => {
  const db = initial();
  assert.ok(valid(db));
  for (const key of Object.keys(schemas)) assert.deepEqual(db[key], []);
  assert.deepEqual(reminders(db, db.start, 0, 20, [false]), []);
});
test("legacy account drops untouched seeds only, once", () => {
  const db = { ...initial(), ...template(), planVersion: undefined };
  db.tasks[0].done = true;
  db.tasks.push({ ...db.tasks[1], id: "custom" });
  db.projects[0].milestones[0].done = true;
  db.design[1].notes = "keep";
  const next = loadPlan(db);
  assert.deepEqual(
    next.tasks.map((x) => x.id),
    [0, "custom"],
  );
  assert.equal(next.projects.length, 1);
  assert.equal(next.design[0].notes, "keep");
  assert.equal(loadPlan({ ...next, ...template() }).tasks.length, 120);
});
