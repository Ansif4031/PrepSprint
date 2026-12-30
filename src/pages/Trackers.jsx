import { useSearchParams } from "react-router-dom";
import { dueFollowUp } from "../reminders";
import { valid, template } from "../data";
import { Account } from "../Account";
import React, { useState } from "react";
import {
  useApp,
  Actions,
  Tick,
  Select,
  Add,
  Empty,
  Progress,
  pct,
} from "../ui";
import { areas, targets } from "../plan";
import { date, diff, initial, schemas, stages } from "../data";
import { breakdown } from "./Dashboard";
export function Weekly() {
  const [params] = useSearchParams();
  const target = Number(params.get("week"));
  const { week, db, save, update } = useApp(),
    [w, set] = useState(targets[target - 1] ? target : week),
    [area, filter] = useState("All areas"),
    [status, choose] = useState(
      params.has("pending") ? "Pending" : "All statuses",
    );
  let rows = db.tasks.filter(
    (t) =>
      t.week === w &&
      (!areas.includes(area) || area === t.area) &&
      (status === "All statuses" || t.done === (status === "Completed")),
  );
  return (
    <>
      <header>
        <h1>Weekly Plan</h1>
        <Add
          kind="tasks"
          values={{ week: w, area: areas.includes(area) ? area : areas[0] }}
        />
      </header>
      {!db.tasks.length && (
        <section className="toolbar">
          <p>Add your own tasks or use the optional 12-week plan.</p>
          <button
            onClick={() => {
              if (
                confirm("Add 120 weekly tasks and enable the daily checklist?")
              )
                update({ tasks: template().tasks, routineEnabled: true });
            }}
          >
            Load 12-week template
          </button>
        </section>
      )}
      <div className="weeks">
        {targets.map((_, i) => (
          <button
            key={i}
            className={i + 1 === w ? "selected" : ""}
            onClick={() => set(i + 1)}
          >
            W{i + 1}
            <Progress value={pct(db.tasks.filter((x) => x.week === i + 1))} />
          </button>
        ))}
      </div>
      <section>
        <div className="toolbar">
          <h2>
            Week {w} · {pct(db.tasks.filter((x) => x.week === w))}%
          </h2>
          <Select
            list={["All areas", ...areas]}
            value={area}
            onChange={filter}
          />
          <Select
            list={["All statuses", "Pending", "Completed"]}
            value={status}
            onChange={choose}
          />
        </div>
        {areas.map((a) => {
          let group = rows.filter((t) => t.area === a);
          return group.length ? (
            <div key={a} className="groupRow">
              <b>{a}</b>
              {group.map((t) => (
                <header key={t.id}>
                  <Tick
                    done={t.done}
                    onClick={() => save("tasks", { ...t, done: !t.done })}
                  >
                    {t.title}
                  </Tick>
                  <Actions kind="tasks" row={t} />
                </header>
              ))}
            </div>
          ) : null;
        })}
        {!rows.length && <Empty />}
      </section>
    </>
  );
}
const links = ["link", "issue", "pr", "github", "demo", "diagram"];
function Field({ kind, row, f }) {
  const { save } = useApp(),
    v = row[f];
  if (f === "status")
    return (
      <Select
        label="Status"
        value={v}
        list={schemas[kind][1].status}
        onChange={(status) => save(kind, { ...row, status })}
      />
    );
  if (!v && v !== 0) return null;
  if (links.includes(f))
    return (
      /^https?:\/\//i.test(v) && (
        <a href={v} target="_blank" rel="noreferrer">
          {f.toUpperCase()} ↗
        </a>
      )
    );
  if (["stack", "tags"].includes(f))
    return (
      <div className="toolbar">
        {v.split(",").map((t, i) => (
          <small key={i}>{t.trim()}</small>
        ))}
      </div>
    );
  if (f === "milestones")
    return (
      <>
        <Progress value={pct(v)} />
        {v.map((m, i) => (
          <Tick
            key={i}
            done={m.done}
            onClick={() =>
              save(kind, {
                ...row,
                milestones: v.map((x, j) =>
                  i === j ? { ...x, done: !x.done } : x,
                ),
              })
            }
          >
            {m.title}
          </Tick>
        ))}
      </>
    );
  return <span>{v}</span>;
}
const due = (row) => dueFollowUp(row, date());
export function Tracker({ kind, title }) {
  const [params, setParams] = useSearchParams();
  const { db, solved, week, update, streak } = useApp(),
    [filters, set] = useState({}),
    [q, search] = useState(""),
    [sort, order] = useState("Newest"),
    [board, toggle] = useState(false);
  const jobs = kind === "jobs",
    dsa = kind === "dsa",
    fields = schemas[kind][1],
    keys = Object.keys(fields),
    today = date(),
    messages = db.messages[today] || 0;
  let rows = db[kind].filter(
    (x) =>
      (!jobs || !params.has("due") || due(x)) &&
      Object.entries(filters).every(
        ([f, v]) => v.startsWith("All ") || x[f] === v,
      ) &&
      Object.values(x).join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  if (jobs || dsa)
    rows.sort((a, b) =>
      sort === "Newest"
        ? b.date.localeCompare(a.date)
        : sort === "Oldest"
          ? a.date.localeCompare(b.date)
          : sort === "Difficulty"
            ? fields.difficulty.indexOf(a.difficulty) -
              fields.difficulty.indexOf(b.difficulty)
            : a[keys[0]].localeCompare(b[keys[0]]),
    );
  function card(row) {
    return (
      <section key={row.id} className="entry">
        <header>
          <h2>{row[keys[0]]}</h2>
          <Actions kind={kind} row={row} />
        </header>
        {keys.slice(1).map(
          (f) =>
            row[f] !== "" && (
              <div key={f}>
                {!["status", "stack", "tags", "milestones"].includes(f) &&
                  !links.includes(f) && (
                    <p className="capitalize">
                      {f.replace("followUp", "follow-up date")}
                    </p>
                  )}
                <Field {...{ kind, row, f }} />
              </div>
            ),
        )}
        {due(row) && <b className="text-orange-600">Follow-up due</b>}
      </section>
    );
  }
  return (
    <>
      <header>
        <h1>{title}</h1>
        <Add kind={kind} />
      </header>
      {dsa && (
        <section className="entry">
          <header>
            <h2>{solved.length} / 150 solved</h2>
            <b>
              This week　
              {
                solved.filter(
                  (x) => Math.floor(diff(x.date, db.start) / 7) === week - 1,
                ).length
              }{" "}
              / {targets[week - 1]}
            </b>
          </header>
          <Progress value={solved.length / 1.5} />
          <div className="toolbar">
            {breakdown(solved).map(([t, n]) => (
              <small key={t}>
                {t} · {n}
              </small>
            ))}
            <button
              onClick={() => {
                search("");
                set({ status: "Revisit" });
              }}
            >
              Revisit ({db.dsa.filter((x) => x.status === "Revisit").length})
            </button>
          </div>
        </section>
      )}
      {jobs && (
        <section className="toolbar">
          <b>Today</b>Applications{" "}
          {db.jobs.filter((x) => x.date === today).length} / {db.goals[1]}{" "}
          <button
            onClick={() =>
              update({
                messages: {
                  ...db.messages,
                  [today]: Math.max(0, messages - 1),
                },
              })
            }
          >
            −
          </button>
          Referral messages {messages} / {db.goals[2]}
          <button
            onClick={() =>
              update({ messages: { ...db.messages, [today]: messages + 1 } })
            }
          >
            +
          </button>
          <b className="text-orange-600">
            {db.jobs.filter(due).length} follow-ups due
          </b>
        </section>
      )}
      {kind === "oss" && (
        <h2>{db.oss.filter((x) => x.status === "Merged").length} merged PRs</h2>
      )}
      {kind === "speech" && (
        <p>
          {streak(true)} day speaking streak · {db.goals[3]} minutes daily
        </p>
      )}
      {jobs || dsa ? (
        <section>
          <div className="toolbar">
            <input
              placeholder="Search…"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            {jobs && (
              <button
                className={params.has("due") ? "primary" : ""}
                onClick={() => setParams(params.has("due") ? {} : { due: "1" })}
              >
                {params.has("due") ? "Show all applications" : "Due follow-ups"}
              </button>
            )}
            {keys
              .filter(
                (f) => Array.isArray(fields[f]) && (!board || f !== "status"),
              )
              .map((f) => (
                <Select
                  key={f}
                  label={f}
                  list={["All " + f, ...fields[f]]}
                  value={filters[f] || "All " + f}
                  onChange={(v) => set({ ...filters, [f]: v })}
                />
              ))}
            <Select
              label="Sort"
              list={[
                "Newest",
                "Oldest",
                ...(dsa ? ["Title", "Difficulty"] : ["Company"]),
              ]}
              value={sort}
              onChange={order}
            />
            {jobs && (
              <button
                className="primary"
                onClick={() => {
                  set({});
                  toggle(!board);
                }}
              >
                {board ? "Table" : "Kanban board"}
              </button>
            )}
          </div>
          <div className="overflow-auto mt-4">
            {board ? (
              <div className="flex gap-3">
                {stages.map((s) => (
                  <div key={s} className="min-w-64 space-y-3">
                    <h2>
                      {s} ({rows.filter((x) => x.status === s).length})
                    </h2>
                    {rows.filter((x) => x.status === s).map(card)}
                  </div>
                ))}
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    {[...keys, "Actions"].map((f) => (
                      <th key={f}>{f.replace("followUp", "Follow-up")}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className={due(row) ? "due" : ""}>
                      {keys.map((f) => (
                        <td key={f}>
                          <Field {...{ kind, row, f }} />
                        </td>
                      ))}
                      <td>
                        <Actions kind={kind} row={row} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          {!rows.length && <Empty />}
        </section>
      ) : rows.length ? (
        <div className="pair">{rows.map(card)}</div>
      ) : (
        <section>
          <Empty />
        </section>
      )}
    </>
  );
}
export function Interview() {
  let [kind, set] = useState("stories"),
    tabs = {
      stories: "STAR stories",
      mocks: "Mock interviews",
      speech: "Speaking practice",
    };
  return (
    <>
      <div className="toolbar">
        {Object.entries(tabs).map(([k, n]) => (
          <button
            key={k}
            className={kind === k ? "primary" : "card"}
            onClick={() => set(k)}
          >
            {n}
          </button>
        ))}
      </div>
      <Tracker key={kind} kind={kind} title={tabs[kind]} />
    </>
  );
}
export function Settings() {
  const { db, set, update } = useApp();
  async function restore(e) {
    let file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      let obj = JSON.parse(await file.text());
      if (!valid(obj)) throw Error();
      if (confirm("Replace current data with this backup?"))
        set({ ...obj, planVersion: 2, claudeGrant: db.claudeGrant });
    } catch {
      alert("Invalid PrepSprint backup.");
    }
  }
  return (
    <>
      <h1>Settings</h1>
      <section className="toolbar">
        <Account detailed />
      </section>
      <section className="grid sm:grid-cols-2 gap-5">
        <label>
          Name
          <input
            value={db.name}
            onChange={(e) => update({ name: e.target.value })}
          />
        </label>
        <label>
          Plan start date
          <input
            type="date"
            value={db.start}
            onChange={(e) =>
              e.target.value && update({ start: e.target.value })
            }
          />
        </label>
        <label>
          Theme
          <Select
            list={["Light", "Dark"]}
            value={db.theme}
            onChange={(theme) => update({ theme })}
          />
        </label>
        <h2 className="sm:col-span-2">Daily goals</h2>
        {[
          "Problems",
          "Applications",
          "Referral messages",
          "Speaking minutes",
        ].map((s, i) => (
          <label key={s}>
            {s}
            <input
              type="number"
              min="1"
              defaultValue={db.goals[i]}
              key={db.goals[i]}
              onBlur={(e) => {
                let n = +e.target.value;
                if (Number.isInteger(n) && n > 0)
                  update({ goals: db.goals.map((v, j) => (i === j ? n : v)) });
                else e.target.value = db.goals[i];
              }}
            />
          </label>
        ))}
      </section>
      <section className="entry">
        <h2>Claude connector</h2>
        <p>
          Add this URL in Claude’s custom connector settings, then approve
          access using your Google account.
        </p>
        <code className="break-all">
          https://prepsprint-gamma.vercel.app/api/mcp
        </code>
        {db.claudeGrant && (
          <button onClick={() => update({ claudeGrant: null })}>
            Disconnect Claude
          </button>
        )}
      </section>
      <section className="entry">
        <h2>Backup and reset</h2>
        <p>Export a backup before resetting or switching devices.</p>
        <div className="toolbar">
          <a
            className="primary"
            download={"prepsprint-" + date() + ".json"}
            href={
              "data:application/json;charset=utf-8," +
              encodeURIComponent(
                JSON.stringify({ ...db, claudeGrant: undefined }, null, 2),
              )
            }
          >
            Export JSON
          </a>
          <label className="cursor-pointer">
            Import JSON
            <input
              className="hidden"
              type="file"
              accept=".json"
              onChange={restore}
            />
          </label>
          <button
            className="text-red-500"
            onClick={() =>
              confirm("Erase all progress and settings and start today?") &&
              set(initial())
            }
          >
            Reset data
          </button>
        </div>
      </section>
    </>
  );
}
