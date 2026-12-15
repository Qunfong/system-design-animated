const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, queue: {hidden: true}, service: {hidden: true}, database: {hidden: true}};
const path = ["clients", "queue", "service", "database"];
const served = ["queue", "service", "database"];
const ink = "#0b1020";
const every = (start, gap, count) => Array.from({length: count}, (_, i) => start + i * gap);

const workers = d => {
  d.text("10 workers, each busy 0.1 s per request", 400, 160, idle);
  for (let i = 0; i < 10; i++) {
    const done = (d.t + i * 0.1) % 1 > 0.8;
    d.box(103 + i * 66, 235, 56, 44, {fill: done ? "#d9f7ea" : "#eceafe", stroke: done ? green : violet, text: "0.1s"});
  }
  if (d.t > 1) d.text("one worker: 1 / 0.1 s = 10 requests per second", 400, 300, idle);
  if (d.t > 3) d.text("10 workers: 10 x 10 = 100 requests per second", 400, 340, green);
  if (d.t > 5) d.text("latency of one request is still 100 ms", 400, 385, ink);
};

const pile = (d, arrivals, finishes, slow) => {
  d.hop(["clients", "queue"], every(0.2, arrivals, 14), 0.8, {color: amber});
  d.flow(served, every(0.3, finishes, 5), 2.4, {color: violet, back: slow ? amber : green, backLabel: slow ? "200 ms" : undefined});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 5,
  route: true,
  risk: {items: [
    "Real traffic is bursty, so queues and latency build up well before the average load reaches capacity.",
    "More workers raise throughput but put more concurrent calls on the database.",
    "An unbounded queue turns overload into long waits: cap it and refuse the rest."
  ]},
  nodes: {
    clients: {kind: "clients", at: [100, 312], caption: "Clients", color: violet},
    queue: {kind: "queue", at: [290, 282], caption: "Queue", color: amber, fill: 0, metric: "empty"},
    service: {kind: "service", at: [490, 242], caption: "Service", color: green, metric: "10 workers"},
    database: {kind: "database", at: [690, 202], caption: "Database", color: cyan, metric: "100 ms"}
  },
  links: [["clients", "queue"], ["queue", "service"], ["service", "database"]],
  monitor: {title: "LATENCY ms", rest: 100, max: 6200, alarmAbove: 1000},
  steps: [
    {
      seconds: 5,
      title: "One request: 100 ms",
      note: "Latency is the time one request takes. This one waits 100 ms for the database.",
      traffic: d => d.flow(path, [0.2, 2.4], 2.6, {color: violet, back: green, label: "GET", backLabel: "100 ms"})
    },
    {
      seconds: 7,
      title: "Throughput is a rate",
      note: "10 workers, each finishing a request every 0.1 s, serve 100 requests a second.",
      links: [],
      nodes: () => gone,
      traffic: workers
    },
    {
      seconds: 6,
      title: "80/s in, 100/s capacity",
      note: "Workers keep up: the queue stays short and latency stays near 100 ms.",
      nodes: () => ({queue: {fill: 0.2, metric: "80/s in"}, service: {metric: "100/s max"}}),
      traffic: d => d.flow(path, every(0.2, 0.8, 6), 1.8, {color: violet, back: green})
    },
    {
      seconds: 7,
      title: "120/s in, 100/s capacity",
      note: "20 extra requests a second pile up. The queue only grows, and so does latency.",
      alarm: true,
      monitor: t => lerp(100, 2100, ease(t / 5)),
      nodes: t => ({queue: {fill: ease(t / 5), color: red, metric: "120/s in"}, service: {metric: "100/s done"}}),
      traffic: d => {
        pile(d, 0.45, 1, false);
        if (d.t > 4.5) d.text("10 s later (sped up): 200 queued, ~2.1 s", 400, 160, red);
      }
    },
    {
      seconds: 7,
      title: "The database gets slower",
      note: "Same 80 requests/s, but each takes 200 ms: capacity falls to 50/s.",
      alarm: true,
      monitor: t => lerp(100, 6200, ease(t / 5.5)),
      nodes: t => ({queue: {fill: ease(t / 5.5), color: red, metric: "80/s in"}, service: {metric: "50/s max"}, database: {color: amber, metric: "200 ms"}}),
      traffic: d => {
        pile(d, 0.7, 1.5, true);
        if (d.t > 5) d.text("10 s later (sped up): 300 queued, ~6.2 s", 400, 160, red);
      }
    },
    {
      seconds: 7,
      title: "More workers, short queue",
      note: "20 workers give 100/s at 200 ms. The database may see 20 calls at once.",
      monitor: t => lerp(6200, 200, ease(t / 4)),
      nodes: t => ({queue: {fill: lerp(1, 0.2, ease(t / 4)), metric: "capped"}, service: {metric: "20 workers"}, database: {color: amber, metric: "20 in flight"}}),
      traffic: d => {
        d.flow(path, every(0.2, 0.9, 6), 2.2, {color: violet, back: green});
        if (d.t > 2) d.text("backlog drains at 20/s; cap the queue, refuse the rest", 400, 160, ink);
      }
    }
  ]
});
