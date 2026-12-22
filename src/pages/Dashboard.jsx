import React, { useState } from "react";
import {
  Plus,
  ChevronDown,
  CodeXml,
  CircleCheckBig,
  BriefcaseBusiness,
  MessagesSquare,
  GitMerge,
  Flame,
  CalendarDays,
  ListChecks,
  ArrowRight,
} from "lucide-react";
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Link } from "react-router-dom";
import { date, diff, schemas } from "../data";
import { routine } from "../plan";
import { useApp, Tick, pct, Progress } from "../ui";
const palette = ["#6259ed", "#27b7a5", "#ffb34d", "#f27b91", "#a58aff"];
export function breakdown(rows) {
  return Object.entries(
    rows.reduce((a, x) => ({ ...a, [x.topic]: (a[x.topic] || 0) + 1 }), {}),
  ).sort((a, b) => b[1] - a[1]);
}
function Chart({ data, line }) {
  let Frame = line ? AreaChart : BarChart;
  return (
    <ResponsiveContainer width="100%" height={192}>
      <Frame data={data} margin={{ left: -32, right: 10, top: 12, bottom: 0 }}>
        <defs>
          <linearGradient id="mint" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#21b7ae" stopOpacity=".24" />
            <stop offset="100%" stopColor="#21b7ae" stopOpacity="0" />
          </linearGradient>
        </defs>
        <CartesianGrid
          stroke="var(--border)"
          strokeDasharray="4 4"
          vertical={false}
        />
        <XAxis
          dataKey="name"
          axisLine={false}
          tickLine={false}
          tickMargin={10}
          interval={line ? Math.ceil(data.length / 4) - 1 : 0}
        />
        <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip
          contentStyle={{ background: "var(--card)", borderRadius: 10 }}
          cursor={{ fill: "var(--soft)" }}
        />
        {line ? (
          <Area
            isAnimationActive={false}
            type="monotone"
            dataKey="Applications"
            stroke="#14ada3"
            strokeWidth={2.6}
            fill="url(#mint)"
            dot={{ r: 3, fill: "var(--card)", strokeWidth: 2 }}
          />
        ) : (
          <Bar
            isAnimationActive={false}
            dataKey="Solved"
            fill="#7065f5"
            radius={[5, 5, 0, 0]}
            maxBarSize={30}
          />
        )}
      </Frame>
    </ResponsiveContainer>
  );
}
export default function Dashboard() {
  let {
      db,
      week,
      days,
      now,
      solved,
      edit,
      complete,
      streak,
      save,
      update,
      elapsed,
    } = useApp(),
    [open, show] = useState(false),
    [range, setRange] = useState(14);
  let stats = [
    [CodeXml, "DSA solved", solved.length, " / 150", "dsa"],
    [CircleCheckBig, "Plan completion", pct(db.tasks) + "%", "", "plan"],
    [BriefcaseBusiness, "Applications", db.jobs.length, "", "jobs"],
    [
      MessagesSquare,
      "Interviews",
      db.jobs.filter((x) => ["Interview", "Offer"].includes(x.status)).length,
      "",
      "jobs",
    ],
    [
      GitMerge,
      "PRs merged",
      db.oss.filter((x) => x.status === "Merged").length,
      "",
      "oss",
    ],
    [Flame, "Daily streak", streak(), " days", "interview"],
  ];
  let weeks = Array.from({ length: 6 }, (_, i) => {
    let w = Math.max(1, week - 5) + i;
    return {
      name: "W" + w,
      Solved: solved.filter(
        (x) => Math.floor(diff(x.date, db.start) / 7) === w - 1,
      ).length,
    };
  });
  let apps = Array.from({ length: range }, (_, i) => {
    let d = date(i - range + 1);
    return {
      name: new Date(d + "T12:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      Applications: db.jobs.filter((x) => x.date === d).length,
    };
  });
  let list = breakdown(solved),
    parts = list.slice(0, 4);
  if (list.length >= 5)
    parts.push([
      list.length === 5 ? list[4][0] : "Others",
      list.slice(4).reduce((s, x) => s + x[1], 0),
    ]);
  let tasks = db.tasks.filter((t) => t.week === week),
    checks = complete(date()),
    hour = now.getHours();
  return (
    <>
      <header className="intro">
        <div>
          <h1>
            Good {hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"}
            {db.name ? ", " + db.name : ""}! 👋
          </h1>
          <p>
            <b>Week {week} of 12</b>　•　
            {elapsed < 0
              ? "Starts in " + -elapsed + " days"
              : days + " days left in your plan"}
          </p>
        </div>
        <div className="relative">
          <button className="primary" onClick={() => show(!open)}>
            <Plus /> Quick add <ChevronDown size={15} />
          </button>
          {open && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => show(false)} />
              <section className="dropdown">
                {Object.keys(schemas).map((k) => (
                  <button
                    key={k}
                    onClick={() => {
                      show(false);
                      edit(k, k === "tasks" ? { week } : {});
                    }}
                  >
                    {schemas[k][0]}
                  </button>
                ))}
              </section>
            </>
          )}
        </div>
      </header>
      <div className="stats">
        {stats.map(([Icon, label, n, suffix, url], i) => (
          <Link to={"/" + url} key={label} className={"card stat c" + i}>
            <div>
              <i>
                <Icon />
              </i>
              {label}
            </div>
            <strong>{n}</strong>
            <span>{suffix}</span>
          </Link>
        ))}
      </div>
      <div className="charts">
        <section>
          <h2>DSA solved per week</h2>
          <Chart data={weeks} />
        </section>
        <section>
          <h2>DSA by topic</h2>
          <div className="donut">
            <div className="relative w-[49%]">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    isAnimationActive={false}
                    data={
                      parts.length
                        ? parts.map(([name, value]) => ({ name, value }))
                        : [{ name: "No problems", value: 1 }]
                    }
                    dataKey="value"
                    innerRadius="72%"
                    outerRadius="98%"
                    startAngle={90}
                    endAngle={-270}
                    stroke="none"
                    paddingAngle={2}
                  >
                    {(parts.length ? parts : [0]).map((_, i) => (
                      <Cell
                        key={i}
                        fill={parts.length ? palette[i] : "var(--border)"}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="center">
                <strong>{solved.length}</strong>Solved
              </div>
            </div>
            <div className="flex-1">
              {parts.map(([t, n], i) => (
                <header key={t}>
                  <em style={{ background: palette[i] }} />
                  {t === "Dynamic Programming" ? "DP" : t}
                  <b className="ml-auto">{n}</b>
                </header>
              ))}
              {!parts.length && "No solves yet"}
            </div>
          </div>
        </section>
        <section>
          <header>
            <h2>Applications over time</h2>
            <select
              aria-label="Application period"
              value={range}
              onChange={(e) => setRange(+e.target.value)}
            >
              {[7, 14, 30].map((n) => (
                <option key={n} value={n}>
                  Last {n} days
                </option>
              ))}
            </select>
          </header>
          <Chart line data={apps} />
        </section>
      </div>
      <div className="pair">
        {[tasks, routine].map((rows, i) =>
          i && db.routineEnabled === false ? (
            <section className="checklist" key={i}>
              <h2>
                <ListChecks />
                Today’s checklist
              </h2>
              <p className="my-4">No daily routine set.</p>
              <button onClick={() => update({ routineEnabled: true })}>
                Enable daily checklist
              </button>
            </section>
          ) : (
            <section key={i} className="checklist">
              <header>
                <h2>
                  {i ? <ListChecks /> : <CalendarDays />}
                  {i ? "Today’s checklist" : "This week"}
                  <small>
                    {i
                      ? checks.filter(Boolean).length
                      : tasks.filter((x) => x.done).length}
                    /{rows.length}
                  </small>
                </h2>
                {!i && (
                  <Link to="/plan">
                    View plan <ArrowRight size={15} />
                  </Link>
                )}
              </header>
              <Progress
                value={i ? checks.filter(Boolean).length * 20 : pct(rows)}
              />
              {rows.slice(0, 5).map((t, j) => (
                <header key={j}>
                  <Tick
                    done={i ? checks[j] : t.done}
                    onClick={() => {
                      if (!i) return save("tasks", { ...t, done: !t.done });
                      let a = [...(db.daily[date()] || [])];
                      a[j] = !checks[j];
                      update({ daily: { ...db.daily, [date()]: a } });
                    }}
                  >
                    {i ? t : t.title}
                  </Tick>
                  {i ? (
                    <span>
                      {
                        [
                          db.goals[0] + " problems",
                          "60 min",
                          db.goals[1] + " applications",
                          "45 min",
                          db.goals[3] + " min",
                        ][j]
                      }
                    </span>
                  ) : (
                    <small className={"c" + j}>{t.area}</small>
                  )}
                </header>
              ))}
              {!rows.length && <p>No tasks this week.</p>}
              {!i && rows.length > 5 && (
                <Link to="/plan">+ {rows.length - 5} more tasks</Link>
              )}
            </section>
          ),
        )}
      </div>
    </>
  );
}
