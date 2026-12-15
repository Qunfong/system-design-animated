const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, service: {hidden: true}, dependency: {hidden: true}};
const full = ["clients", "service", "dependency"];
const rejected = ["clients", "service"];

const busy = ["x20", "#fde3e8", red];
const spare = ["x20", "#ffffff", "#c9cee3"];

const slot = i => 107 + i * 66;
const pool = (d, cells, y) => cells.forEach(([text, fill, stroke], i) => d.box(slot(i), y, 56, 40, {fill, stroke, text}));
const row = (d, at, y, text, fill, stroke) => {
  if (d.t > at) d.box(400, y, 580, 38, {fill, stroke, text});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "A size that fits 50 ms calls is wrong when the same calls take 2 s.",
    "An unbounded queue turns overload into slow answers, then memory errors.",
    "Thousands of threads cost stack memory and context switches."
  ]},
  nodes: {
    clients: {kind: "clients", at: [110, 308], caption: "Clients", color: violet, metric: "1000 req/s"},
    service: {kind: "service", at: [400, 256], caption: "Service", color: green, metric: "50 of 200 busy"},
    dependency: {kind: "database", at: [660, 204], caption: "Dependency", color: cyan, metric: "50 ms"}
  },
  links: [["clients", "service"], ["service", "dependency"]],
  monitor: {title: "P99 LATENCY MS", rest: 80, max: 5000, alarmAbove: 500},
  steps: [
    {
      seconds: 4.5,
      title: "Normal load",
      note: "Each call takes 50 ms, so about 50 of the 200 threads are busy.",
      traffic: d => d.flow(full, [0.2, 1.6], 2.4, {color: violet, back: green, label: "GET /item", backLabel: "200"})
    },
    {
      seconds: 5.5,
      title: "The dependency slows down",
      note: "Calls now take 2 s. Every request keeps its thread while it waits.",
      alarm: true,
      monitor: t => lerp(80, 2500, ease(t / 5)),
      nodes: t => ({
        dependency: {color: amber, metric: "2 s per call"},
        service: {color: t > 3 ? red : amber, metric: t > 3 ? "200 of 200 busy" : "threads filling up"}
      }),
      traffic: d => {
        [0.2, 1.2, 2.2, 3.2].forEach(delay => {
          if (d.t > delay) d.trip(full, Math.min(0.62, (d.t - delay) / 3), {color: amber, label: "waiting"});
        });
      }
    },
    {
      seconds: 6.5,
      title: "Every thread is waiting",
      note: "The queue fills. Even /health waits in line and times out.",
      alarm: true,
      links: [],
      monitor: t => lerp(2500, 5000, ease(t / 6)),
      nodes: () => gone,
      traffic: d => {
        const stuck = Math.min(10, Math.floor(d.t * 2.5));
        const queued = Math.max(0, Math.min(6, Math.floor((d.t - 2.5) * 2)));
        d.text("worker pool: 200 threads, each box is 20", 400, 163, idle);
        pool(d, Array.from({length: 10}, (_, i) => i < stuck ? busy : spare), 205);
        if (stuck >= 10) d.text("needs 2000 threads, has 200", 400, 262, red);
        if (queued > 0) d.text("queue, no limit", 400, 300, amber);
        for (let i = 0; i < queued; i++) d.box(slot(i), 340, 56, 40, {fill: "#fff3cc", stroke: amber, text: "req"});
        if (d.t > 4.6) d.box(560, 340, 100, 40, {fill: "#fde3e8", stroke: red, text: "/health"});
        if (d.t > 5.2) d.text("health check times out too", 400, 400, red);
      }
    },
    {
      seconds: 6.5,
      title: "Size from the numbers",
      note: "Threads needed is about arrival rate times time in the system.",
      links: [],
      monitor: () => 5000,
      nodes: () => gone,
      traffic: d => {
        row(d, 0.3, 185, "threads = arrival rate x time in system", "#ffffff", violet);
        row(d, 1.4, 235, "1000/s x 0.05 s = 50 threads: 200 is plenty", "#d9f7ea", green);
        row(d, 2.5, 285, "1000/s x 2 s = 2000 threads: 200 is far too few", "#fde3e8", red);
        row(d, 3.6, 335, "CPU-bound pool: about the number of cores", "#ffffff", cyan);
        row(d, 4.7, 385, "I/O pool: cores x (1 + wait time / compute time)", "#ffffff", cyan);
      }
    },
    {
      seconds: 6.5,
      title: "Limit, queue, time out",
      note: "A pool for the dependency, a short queue, a timeout. Excess is refused.",
      links: [],
      monitor: t => lerp(5000, 120, ease(t / 3)),
      nodes: () => gone,
      traffic: d => {
        const queued = Math.min(5, Math.floor(d.t * 2));
        d.text("dependency pool: 40 threads, timeout 500 ms", 400, 163, green);
        pool(d, Array.from({length: 10}, () => ["x4", "#fde3e8", red]), 205);
        d.text("bounded queue: 5 slots", 400, 262, amber);
        for (let i = 0; i < queued; i++) d.box(slot(i + 2), 305, 56, 40, {fill: "#fff3cc", stroke: amber, text: "req"});
        if (d.t > 3) d.text("queue full: new calls get 503 at once", 400, 372, red);
        if (d.t > 4.4) d.text("other threads still answer /health", 400, 405, green);
      }
    },
    {
      seconds: 6.5,
      title: "Price: it is a guess",
      note: "The right size changes with latency, and more threads cost more.",
      links: [],
      monitor: () => 120,
      nodes: () => gone,
      traffic: d => {
        row(d, 0.3, 185, "40 threads at 50 ms: up to 800 calls/s", "#d9f7ea", green);
        row(d, 1.6, 235, "same 40 threads at 150 ms: only 267 calls/s", "#fff3cc", amber);
        row(d, 2.9, 285, "no queue limit: no errors, but waits grow without end", "#fde3e8", red);
        row(d, 4.2, 335, "5000 platform threads: stack memory, many switches", "#fde3e8", red);
        row(d, 5.4, 385, "virtual threads or async I/O: waiting holds no thread", "#ffffff", cyan);
      }
    }
  ]
});
