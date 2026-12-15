const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, balancer: {hidden: true}, a: {hidden: true}, b: {hidden: true}};
const toA = ["clients", "balancer", "a"];
const toB = ["clients", "balancer", "b"];
const get = {color: violet, back: green};
const alternate = (d, delays, duration) => delays.forEach((delay, i) => d.flow(i % 2 ? toB : toA, [delay], duration, get));

const rows = (d, title, list, x = 400) => {
  d.text(title, x, 160, idle);
  list.forEach(([at, y, text, fill, stroke, w]) => {
    if (d.t > at) d.box(x, y, w || 380, 38, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "A concurrent collector costs CPU and memory headroom, so size the heap for it.",
    "Heap plus off-heap memory must fit the container limit, or the kernel kills it.",
    "Change one setting at a time and compare pause metrics before and after."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "average 20 ms"},
    balancer: {kind: "service", at: [400, 256], caption: "Load balancer", color: green, metric: "health checks"},
    a: {kind: "service", at: [650, 174], caption: "Instance A", color: cyan, metric: "heap 70%", scale: 0.85},
    b: {kind: "service", at: [650, 322], caption: "Instance B", color: cyan, metric: "heap 70%", scale: 0.85}
  },
  links: [["clients", "balancer"], ["balancer", "a"], ["balancer", "b"]],
  monitor: {title: "P99 LATENCY, MS", rest: 20, max: 800, alarmAbove: 200},
  steps: [
    {
      seconds: 4,
      title: "Healthy average",
      note: "The average is 20 ms. Both instances answer fast.",
      traffic: d => alternate(d, [0, 0.6, 1.2, 1.8], 1.6)
    },
    {
      seconds: 6,
      title: "Instance A freezes",
      note: "A stops all threads for 800 ms to clean old objects. Callers see a timeout.",
      alarm: true,
      monitor: t => lerp(20, 800, ease(t / 2)),
      nodes: t => ({a: t > 1.2 ? {color: red, metric: "paused 800 ms", shake: true} : {metric: "heap 98%"}}),
      traffic: d => {
        d.hop(toA, [0.3], 1.6, {color: amber, label: "get order"});
        if (d.t > 2) {
          d.block("balancer", "a", red);
          d.text("no answer", 525, 190, red);
        }
        d.flow(toB, [0.8, 2.4, 3.6], 1.6, get);
      }
    },
    {
      seconds: 6.5,
      title: "A is removed, B is next",
      note: "Health checks fail, so all load moves to B. Its heap fills twice as fast.",
      alarm: true,
      links: [["clients", "balancer"], ["balancer", "b"]],
      monitor: () => 800,
      nodes: t => ({
        a: {color: idle, metric: "removed"},
        b: t > 3.4 ? {color: red, metric: "paused 800 ms", shake: true} : {color: amber, metric: "2x load"}
      }),
      traffic: d => {
        d.flow(toB, [0, 0.5, 1, 1.5, 2, 2.5], 1.6, {color: amber, back: green});
        if (d.t > 3.6) {
          d.block("balancer", "b", red);
          d.text("no answer", 525, 340, red);
        }
      }
    },
    {
      seconds: 7,
      title: "Why it pauses",
      note: "Garbage that reaches the old generation forces a stop-the-world cleanup.",
      links: [],
      alarm: true,
      monitor: () => 800,
      nodes: () => gone,
      traffic: d => rows(d, "inside one instance", [
        [0.4, 195, "allocation: 600 MB/s of garbage", "#ffffff", violet],
        [1.6, 245, "young gen fills, cheap clean-up", "#d9f7ea", green],
        [2.9, 295, "some survivors move to old gen", "#ffffff", amber],
        [4.2, 345, "old gen full: stop the world", "#fde3e8", red],
        [5.4, 395, "all request threads wait 800 ms", "#fde3e8", red]
      ])
    },
    {
      seconds: 6,
      title: "Less garbage, low pause",
      note: "Reuse buffers, keep headroom, use a concurrent collector. Pauses stay short.",
      monitor: t => lerp(800, 25, ease(t / 2.5)),
      nodes: () => ({a: {metric: "pause 10 ms"}, b: {metric: "pause 10 ms"}, clients: {metric: "p99 25 ms"}}),
      traffic: d => alternate(d, [0, 0.6, 1.2, 1.8, 2.4, 3], 1.6)
    },
    {
      seconds: 7,
      title: "What it costs",
      note: "Cleanup runs beside the app, so you pay in CPU and memory.",
      links: [],
      monitor: () => 25,
      nodes: () => gone,
      traffic: d => rows(d, "price of low pauses", [
        [0.4, 195, "more CPU for collector threads", "#ffffff", violet],
        [1.8, 245, "slightly lower peak throughput", "#ffffff", amber],
        [3.2, 295, "heap above live data: more RAM", "#ffffff", amber],
        [4.6, 345, "heap + off-heap above limit: killed", "#fde3e8", red],
        [5.8, 395, "no baseline: tuning is guessing", "#fde3e8", red]
      ])
    }
  ]
});
