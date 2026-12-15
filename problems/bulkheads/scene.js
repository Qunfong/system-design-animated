const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, api: {hidden: true}, reports: {hidden: true}, catalog: {hidden: true}};
const toCatalog = ["clients", "api", "catalog"];
const toReports = ["clients", "api", "reports"];
const rejected = ["clients", "api"];

const rep = ["rep", "#fde3e8", red];
const cat = ["cat", "#d9f7ea", green];
const free = ["free", "#ffffff", "#c9cee3"];

const slot = i => 107 + i * 66;
const pool = (d, cells) => cells.forEach(([text, fill, stroke], i) => d.box(slot(i), 205, 56, 40, {fill, stroke, text}));
const flicker = (d, i) => Math.floor(d.t * 2 + i) % 2 ? cat : free;

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Pool sizes are guesses: too small rejects healthy load, too big brings the outage back.",
    "Idle threads in one pool cannot serve another dependency.",
    "Failing fast needs a fallback or a clear error for the caller."
  ]},
  nodes: {
    clients: {kind: "clients", at: [110, 308], caption: "Clients", color: violet, metric: "traffic"},
    api: {kind: "service", at: [350, 256], caption: "API", color: green, metric: "shared pool: 10"},
    reports: {kind: "service", at: [640, 168], caption: "Reports", color: cyan, metric: "ok", scale: 0.85},
    catalog: {kind: "service", at: [640, 322], caption: "Catalog", color: cyan, metric: "ok", scale: 0.85}
  },
  links: [["clients", "api"], ["api", "reports"], ["api", "catalog"]],
  monitor: {title: "CATALOG P99 MS", rest: 40, max: 3000, alarmAbove: 500},
  steps: [
    {
      seconds: 5,
      title: "One shared pool",
      note: "Every request takes a thread from one pool of 10, whatever it calls.",
      traffic: d => {
        d.flow(toCatalog, [0.2, 2.6], 2, {color: violet, back: green, label: "catalog", backLabel: "200"});
        d.flow(toReports, [1.4, 3.6], 2, {color: violet, back: green, label: "report", backLabel: "200"});
      }
    },
    {
      seconds: 5,
      title: "Reports stops answering",
      note: "Each report call now waits 30 s for its timeout and keeps its thread.",
      alarm: true,
      nodes: () => ({reports: {color: red, metric: "no answer"}, api: {color: amber}}),
      traffic: d => {
        [0.2, 1.2, 2.2, 3.2].forEach(delay => {
          if (d.t > delay) d.trip(toReports, Math.min(0.4, (d.t - delay) / 3), {color: red, label: "waiting"});
        });
      }
    },
    {
      seconds: 6.5,
      title: "All threads are stuck",
      note: "Catalog is healthy, but its requests wait for a thread that never frees.",
      alarm: true,
      links: [],
      monitor: t => lerp(40, 3000, ease((t - 3) / 3)),
      nodes: () => gone,
      traffic: d => {
        const blocked = Math.min(10, Math.floor(d.t * 3));
        const waiting = Math.max(0, Math.min(6, Math.floor((d.t - 3.4) * 2.5)));
        d.text("shared pool: 10 threads", 400, 163, idle);
        pool(d, Array.from({length: 10}, (_, i) => i < blocked ? rep : flicker(d, i)));
        d.text("each report call holds a thread for its full timeout", 400, 250, idle);
        if (waiting > 0) d.text("catalog requests waiting for a thread", 400, 292, amber);
        for (let i = 0; i < waiting; i++) d.box(slot(i + 2), 330, 56, 40, {fill: "#fff3cc", stroke: amber, text: "cat"});
        if (blocked >= 10) d.text("catalog is healthy and still times out", 400, 388, red);
      }
    },
    {
      seconds: 6,
      title: "A pool per dependency",
      note: "Each dependency gets its own pool, so reports cannot take all threads.",
      links: [],
      monitor: t => lerp(3000, 40, ease(t / 3)),
      nodes: () => gone,
      traffic: d => {
        d.text("reports pool: 4", 206, 163, amber);
        d.text("catalog pool: 6", 536, 163, green);
        d.line(338, 183, 338, 227, "#c9cee3", 3);
        pool(d, Array.from({length: 10}, (_, i) => i < 4 ? rep : flicker(d, i)));
        if (d.t > 1) d.text("reports pool is full: new report calls fail at once", 400, 262, red);
        if (d.t > 2.4) d.text("catalog calls still get a free thread", 400, 305, green);
      }
    },
    {
      seconds: 6,
      title: "Catalog keeps working",
      note: "Report calls fail fast while their pool is full. Catalog is untouched.",
      monitor: () => 40,
      nodes: () => ({api: {metric: "pool per dependency"}, reports: {color: red, metric: "no answer"}}),
      traffic: d => {
        d.flow(toCatalog, [0, 1.5, 3, 4.5], 1.8, {color: violet, back: green, label: "catalog", backLabel: "200"});
        d.flow(rejected, [0.7, 2.5, 4.2], 1.3, {color: violet, back: red, label: "report", backLabel: "rejected"});
      }
    },
    {
      seconds: 5.5,
      title: "Price: idle capacity",
      note: "Free catalog threads cannot help reports, and the sizes need load data.",
      links: [],
      monitor: () => 40,
      nodes: () => gone,
      traffic: d => {
        d.text("reports pool: 4", 206, 163, amber);
        d.text("catalog pool: 6", 536, 163, green);
        d.line(338, 183, 338, 227, "#c9cee3", 3);
        pool(d, Array.from({length: 10}, (_, i) => i < 4 ? rep : i < 6 ? cat : free));
        if (d.t > 0.8) d.text("reports needs 6 threads, has 4: calls rejected", 400, 262, red);
        if (d.t > 2) d.text("4 catalog threads sit idle at the same time", 400, 305, amber);
        if (d.t > 3.4) d.text("4 and 6 are a guess: measure real load", 400, 348, idle);
      }
    }
  ]
});
