import { plan, areas } from "./plan.js";
export const date = (offset = 0) => {
  let d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
export const diff = (a, b) => (Date.parse(a) - Date.parse(b)) / 86400000;
export const topics = [
  "Arrays",
  "Strings",
  "Trees",
  "Graphs",
  "Dynamic Programming",
  "Linked Lists",
  "Stacks",
  "Heaps",
  "Binary Search",
  "Other",
];
export const stages = [
  "Applied",
  "Referral sent",
  "Recruiter call",
  "Interview",
  "Offer",
  "Rejected",
];
export const schemas = {
  tasks: [
    "Task",
    {
      title: "text",
      week: Array.from({ length: 12 }, (_, i) => i + 1),
      area: areas,
    },
  ],
  dsa: [
    "Problem",
    {
      title: "text",
      link: "url",
      topic: topics,
      difficulty: ["Easy", "Medium", "Hard"],
      status: ["Solved", "Revisit", "Stuck"],
      date: "date",
      minutes: "number",
      notes: "textarea",
    },
  ],
  design: [
    "Design topic",
    {
      title: "text",
      status: ["Not started", "Learning", "Practiced", "Mastered"],
      diagram: "url",
      notes: "textarea",
    },
  ],
  projects: [
    "Project",
    {
      title: "text",
      status: ["Planned", "In progress", "Completed"],
      github: "url",
      demo: "url",
      stack: "tags",
      milestones: "lines",
    },
  ],
  oss: [
    "Contribution",
    {
      repo: "text",
      issue: "url",
      pr: "url",
      status: ["Planned", "In progress", "PR opened", "Merged"],
      notes: "textarea",
    },
  ],
  jobs: [
    "Application",
    {
      company: "text",
      role: "text",
      status: stages,
      source: "text",
      referral: ["No", "Yes"],
      date: "date",
      followUp: "date",
      salary: "text",
      contact: "text",
      notes: "textarea",
    },
  ],
  stories: [
    "STAR story",
    {
      title: "text",
      tags: "tags",
      situation: "textarea",
      task: "textarea",
      action: "textarea",
      result: "textarea",
    },
  ],
  mocks: [
    "Mock interview",
    {
      date: "date",
      type: ["Coding", "Design", "Behavioral"],
      score: "number",
      feedback: "textarea",
      improvements: "textarea",
    },
  ],
  speech: [
    "Speaking practice",
    { date: "date", minutes: "number", notes: "textarea" },
  ],
};
export const defaults = (k) =>
  Object.fromEntries(
    Object.entries(schemas[k][1]).map(([f, t]) => [
      f,
      Array.isArray(t)
        ? t[0]
        : f === "date"
          ? date()
          : t === "lines"
            ? []
            : f === "minutes" && k === "speech"
              ? 30
              : "",
    ]),
  );
export function initial() {
  return {
    planVersion: 2,
    name: "",
    theme: "Light",
    start: date(),
    goals: [2, 5, 5, 30],
    daily: {},
    messages: {},
    routineEnabled: false,
    ...Object.fromEntries(Object.keys(schemas).map((key) => [key, []])),
  };
}

export function template() {
  return {
    tasks: plan(),
    design: [
      "URL shortener",
      "Notification system",
      "Claims pipeline",
      "Rate limiter",
      "Chat app",
      "Load balancing",
      "Database sharding",
      "Distributed caching",
      "Job queue",
      "News feed",
      "Payment service",
    ].map((title, id) => ({ ...defaults("design"), id, title })),
    projects: ["RAG chatbot", "AI agent on Kubernetes"].map((title, id) => ({
      ...defaults("projects"),
      id,
      title,
      stack: id
        ? "Node.js, Docker, Kubernetes, PostgreSQL"
        : "Angular, Node.js, pgvector, PostgreSQL",
      milestones: (id
        ? [
            "Build tool integrations",
            "Persist agent state",
            "Deploy to Kubernetes",
            "Add tracing and tests",
          ]
        : [
            "Ingest documents",
            "Index embeddings",
            "Build retrieval pipeline",
            "Launch Angular demo",
          ]
      ).map((title) => ({ title, done: false })),
    })),
  };
}

// Only the original built-in records have these numeric IDs and exact fields.
export function loadPlan(data) {
  if (data.planVersion === 2 || data.sample) return data;
  const defaults = template();
  const next = { ...data, planVersion: 2 };
  for (const [key, rows] of Object.entries(defaults)) {
    next[key] = data[key].filter(
      (row) =>
        !rows.some(
          (seed) =>
            seed.id === row.id && JSON.stringify(row) === JSON.stringify(seed),
        ),
    );
  }
  next.routineEnabled =
    Object.keys(data.daily).length > 0 ||
    Object.keys(schemas).some((key) => next[key].length > 0);
  return next;
}

export function valid(o) {
  const record = (x) => x && typeof x === "object" && !Array.isArray(x);
  return (
    record(o) &&
    typeof o.name === "string" &&
    Number.isFinite(Date.parse(o.start)) &&
    ["Light", "Dark"].includes(o.theme) &&
    Array.isArray(o.goals) &&
    o.goals.length === 4 &&
    o.goals.every((n) => Number.isInteger(n) && n > 0) &&
    record(o.daily) &&
    Object.values(o.daily).every(
      (a) =>
        Array.isArray(a) && a.every((v) => v == null || typeof v === "boolean"),
    ) &&
    record(o.messages) &&
    Object.values(o.messages).every(Number.isInteger) &&
    Object.entries(schemas).every(
      ([k, [, fields]]) =>
        Array.isArray(o[k]) &&
        o[k].every(
          (x) =>
            record(x) &&
            ["string", "number"].includes(typeof x.id) &&
            Object.entries(fields).every(([f, t]) =>
              Array.isArray(t)
                ? t.includes(x[f])
                : t === "lines"
                  ? Array.isArray(x[f]) &&
                    x[f].every(
                      (m) =>
                        typeof m.title === "string" &&
                        typeof m.done === "boolean",
                    )
                  : t === "number"
                    ? x[f] === "" || Number.isFinite(x[f])
                    : typeof x[f] === "string",
            ),
        ),
    )
  );
}
