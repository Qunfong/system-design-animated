const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, service: {hidden: true}, database: {hidden: true}};
const down = ["service", "database"];
const call = ["clients", "service", "database"];

const attempts = (d, times, succeeds) => {
  const now = d.t * 1.7;
  const left = 190, perSecond = 68;
  const load = Array(16).fill(0);
  for (let client = 0; client < 6; client++) {
    const y = 152 + client * 23;
    d.text(`client ${client + 1}`, 110, y, idle);
    d.line(left, y, 720, y, "#e3e6f1", 2);
    times(client).forEach(second => {
      if (second > now) return;
      load[Math.floor(second * 2)]++;
      const ok = succeeds(second);
      d.box(left + second * perSecond + 10, y, 16, 16, {fill: ok ? green : red, stroke: ok ? green : red});
    });
  }
  d.text("database load", 110, 355, idle);
  load.forEach((count, slot) => {
    if (!count) return;
    const height = count * 12, over = count > 2;
    d.box(left + slot * perSecond / 2 + 17, 402 - height / 2, 26, height, {fill: over ? "#fde3e8" : "#d9f7ea", stroke: over ? red : green});
  });
  d.line(left, 376, 720, 376, amber, 2);
  d.text("limit", 742, 376, amber);
  const cursor = left + Math.min(now, 7.8) * perSecond;
  d.line(cursor, 140, cursor, 402, "#8b7bff", 2);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 6,
  route: true,
  risk: {items: [
    "Retrying a write that is not idempotent applies it twice.",
    "Retries in several layers multiply: 3 times 3 is 9 calls.",
    "In a long outage retries only add load: use a retry budget or a breaker."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "100 requests/s"},
    service: {kind: "service", at: [400, 256], caption: "Service", color: green, metric: "tries once"},
    database: {kind: "database", at: [650, 204], caption: "Database", color: cyan, metric: "100 QPS"}
  },
  links: [["clients", "service"], ["service", "database"]],
  monitor: {title: "DB QUERIES/S", rest: 100, max: 900, alarmAbove: 200},
  steps: [
    {
      seconds: 3.5,
      title: "Healthy",
      note: "Every request reaches the database once.",
      traffic: d => d.flow(call, [0.2, 1.6], 1.8, {color: violet, back: green})
    },
    {
      seconds: 3.5,
      title: "The database hiccups",
      note: "One call fails for a moment.",
      nodes: () => ({database: {color: amber, metric: "errors"}}),
      traffic: d => d.flow(call, [0.2], 3, {color: violet, back: amber, backLabel: "500"})
    },
    {
      seconds: 6,
      title: "Retry storm",
      note: "Client and service each try 3 times: 9 database calls for 1 request.",
      alarm: true,
      monitor: t => lerp(100, 900, ease(t / 4)),
      nodes: () => ({clients: {metric: "3 tries"}, service: {metric: "3 tries"}, database: {color: red, metric: "900 QPS", shake: true}}),
      traffic: d => {
        d.hop(["clients", "service"], [0, 1.9, 3.8], 0.7, {color: red, label: "try"});
        [0, 1, 2].forEach(outer => [0, 1, 2].forEach(inner => d.flow(down, [0.6 + outer * 1.9 + inner * 0.45], 0.8, {color: red, label: `${outer * 3 + inner + 1}`})));
      }
    },
    {
      seconds: 5,
      title: "Wait 1 s, try again",
      note: "Every client failed together, so every client comes back together.",
      alarm: true,
      links: [],
      monitor: () => 900,
      nodes: () => gone,
      traffic: d => attempts(d, () => [0, 1, 2, 3, 4, 5, 6, 7], () => false)
    },
    {
      seconds: 5,
      title: "Backoff: wait longer",
      note: "1 s, 2 s, 4 s. Fewer spikes, but each one is just as high.",
      links: [],
      monitor: () => 900,
      nodes: () => gone,
      traffic: d => attempts(d, () => [0, 1, 3, 7], () => false)
    },
    {
      seconds: 6,
      title: "Jitter: add randomness",
      note: "Each client picks its own moment, and the load stays under the limit.",
      links: [],
      monitor: t => lerp(900, 110, ease(t / 3)),
      nodes: () => gone,
      traffic: d => attempts(d, client => [0, [1.6, 3.6, 0.6, 2.6, 4.6, 5.6][client]], second => second > 0)
    },
    {
      seconds: 4.5,
      title: "Retry once, later",
      note: "Retry in one layer only, with at most 10% extra traffic.",
      monitor: t => lerp(900, 110, ease(t / 1.2)),
      nodes: t => ({service: {metric: "budget 10%"}, database: {color: t > 2.6 ? cyan : amber, metric: "110 QPS"}}),
      traffic: d => {
        d.flow(down, [0.2], 1.2, {color: violet, back: amber, backLabel: "500"});
        if (d.t > 1.4 && d.t < 2.6) d.text("waits a random 1.3 s", 525, 180, amber);
        d.flow(down, [2.6], 1.4, {color: violet, back: green, backLabel: "ok"});
      }
    }
  ]
});
