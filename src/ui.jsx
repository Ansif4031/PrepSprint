import React, { createContext, useContext } from "react";
import { Check, Pencil, Trash2, Plus, X } from "lucide-react";
import { schemas, defaults, date } from "./data";
export const Context = createContext();
export const useApp = () => useContext(Context);
export const pct = (items) =>
  Math.round((100 * items.filter((t) => t.done).length) / (items.length || 1));
export function Progress({ value }) {
  return (
    <div className="progress">
      <div style={{ width: Math.min(100, value) + "%" }} />
    </div>
  );
}
export function Tick({ done, onClick, children }) {
  return (
    <button
      className={"tick " + (done ? "done" : "")}
      aria-pressed={!!done}
      onClick={onClick}
    >
      <i>{done && <Check size={13} strokeWidth={3} />}</i>
      <span>{children}</span>
    </button>
  );
}
export function Add({ kind, values = {} }) {
  const { edit } = useApp();
  return (
    <button className="primary" onClick={() => edit(kind, values)}>
      <Plus /> Add {schemas[kind][0].toLowerCase()}
    </button>
  );
}
export function Actions({ kind, row }) {
  const { edit, db, update } = useApp();
  return (
    <div className="flex">
      <button title="Edit" onClick={() => edit(kind, row)}>
        <Pencil />
      </button>
      <button
        title="Delete"
        onClick={() =>
          confirm("Delete this item?") &&
          update({ [kind]: db[kind].filter((x) => x.id !== row.id) })
        }
      >
        <Trash2 />
      </button>
    </div>
  );
}
export function Select({ list, value, onChange, label }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {list.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
export function Empty() {
  return <p className="p-6 text-center">No entries to show.</p>;
}
const labels = {
  minutes: "Time taken (minutes)",
  github: "GitHub URL",
  stack: "Tech stack (comma separated)",
  milestones: "Milestones (one per line)",
  followUp: "Follow-up date",
  score: "Score / 10",
  salary: "Salary range",
  pr: "PR link",
  issue: "Issue link",
  diagram: "Diagram link",
  contact: "Contact person",
};
export function Editor({ kind, row, close }) {
  let { db, update } = useApp(),
    [name, fields] = schemas[kind],
    item = { ...defaults(kind), ...row };
  function submit(e) {
    e.preventDefault();
    let next = { ...item, id: item.id ?? crypto.randomUUID() };
    for (let [f, t] of Object.entries(fields)) {
      let v = e.target.elements.namedItem(f).value.trim();
      next[f] =
        t === "lines"
          ? v
              .split("\n")
              .map((x) => x.trim())
              .filter(Boolean)
              .map(
                (title) =>
                  item.milestones.find((m) => m.title === title) || {
                    title,
                    done: false,
                  },
              )
          : f === "week" || (t === "number" && v !== "")
            ? Number(v)
            : v;
    }
    update({
      [kind]:
        row.id == null
          ? [next, ...db[kind]]
          : db[kind].map((x) => (x.id === row.id ? next : x)),
    });
    close();
  }
  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={close}
    >
      <form onSubmit={submit}>
        <header>
          <h2>
            {row.id == null ? "Add" : "Edit"} {name}
          </h2>
          <button type="button" onClick={close}>
            <X />
          </button>
        </header>
        <div className="grid gap-4 sm:grid-cols-2 my-5">
          {Object.entries(fields).map(([f, t]) => {
            let props = {
              name: f,
              required:
                ["title", "date", "repo", "company", "role", "score"].includes(
                  f,
                ) ||
                (kind === "speech" && f === "minutes"),
              defaultValue:
                t === "lines"
                  ? item[f].map((m) => m.title).join("\n")
                  : item[f],
            };
            return (
              <label
                key={f}
                className={
                  ["textarea", "lines"].includes(t) ? "sm:col-span-2" : ""
                }
              >
                {labels[f] || f[0].toUpperCase() + f.slice(1)}
                {Array.isArray(t) ? (
                  <select {...props}>
                    {t.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                ) : ["textarea", "lines"].includes(t) ? (
                  <textarea rows={3} {...props} />
                ) : (
                  <input
                    {...props}
                    type={t === "tags" ? "text" : t}
                    min={f === "minutes" ? 1 : 0}
                    max={f === "score" ? 10 : undefined}
                    pattern={
                      t === "url"
                        ? "https?://.+"
                        : t === "text"
                          ? ".*\\S.*"
                          : undefined
                    }
                  />
                )}
              </label>
            );
          })}
        </div>
        <button className="primary">Save changes</button>
      </form>
    </dialog>
  );
}
