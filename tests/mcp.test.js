import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "../mcp/server.js";
import { initial } from "../src/data.js";
import test from "node:test";
import assert from "node:assert/strict";
test("Claude-compatible MCP lifecycle, strict validation and stale write protection", async (t) => {
  let db = initial(),
    revision = 0;
  const server = createServer(async () => ({
    db: structuredClone(db),
    revision,
    save(next) {
      db = next;
      revision++;
    },
  }));
  const client = new Client({ name: "tests", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  await client.connect(b);
  t.after(() => client.close());
  const tools = await client.listTools();
  assert.equal(tools.tools.length, 25);
  async function call(name, args = {}, error = false) {
    const res = await client.callTool({ name, arguments: args });
    assert.equal(!!res.isError, error, res.content[0].text);
    if (!error) return JSON.parse(res.content[0].text);
  }
  assert.equal((await call("dashboard")).counts.tasks, 0);
  const { entry } = await call("create_task", {
    title: "Study streams",
    area: "DSA",
    week: 2,
    revision: 0,
  });
  await call("update_task", {
    id: entry.id,
    changes: { done: true },
    revision: 1,
  });
  await call(
    "update_task",
    { id: entry.id, changes: { week: 13 }, revision: 2 },
    true,
  );
  await call(
    "delete_entry",
    { tracker: "tasks", id: entry.id, confirm: true, revision: 1 },
    true,
  );
  assert.equal(
    (await call("list_entries", { tracker: "tasks", week: 2, done: true }))
      .total,
    1,
  );
  await call("update_task", {
    id: entry.id,
    changes: { done: false, title: "Revisit streams" },
    revision: 2,
  });
  await call("delete_entry", {
    tracker: "tasks",
    id: entry.id,
    confirm: true,
    revision: 3,
  });
  await call("create_tasks", {
    tasks: [{ title: "one" }, { title: "two", week: 3 }],
    revision: 4,
  });
  await call("create_application", {
    company: "Example",
    role: "Developer",
    revision: 5,
  });
  await call("update_daily", { referrals: 4, revision: 6 });
  await call("update_settings", { theme: "Dark", revision: 7 });

  assert.equal(db.tasks.length, 2);
  assert.equal(db.jobs.length, 1);
  assert.equal(db.theme, "Dark");
  assert.equal(revision, 8);
});
