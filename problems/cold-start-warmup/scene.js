const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const front = ["clients", "balancer"];
const toOld = ["clients", "balancer", "old"];
const toFresh = ["clients", "balancer", "fresh"];
const oldOnly = [front, ["balancer", "old"]];
const both = [front, ["balancer", "old"], ["balancer", "fresh"]];
const gone = {clients: {hidden: true}, balancer: {hidden: true}, old: {hidden: true}, fresh: {hidden: true}};

const rows = (d, title, items) => {
  d.text(title, 400, 160, idle);
  items.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 480, 38, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Warm-up requests must be safe: no real orders, no side effects.",
    "Ready must mean warm: check the pool is filled, not only that the port is open.",
    "The ramp must be longer than the JIT warm-up, or the slow part is still full."
  ]},
  nodes: {
    clients: {kind: "clients", at: [80, 302], caption: "Clients", color: violet},
    balancer: {kind: "service", at: [250, 314], caption: "Load balancer", color: cyan},
    old: {kind: "service", at: [480, 160], caption: "Instance A", color: green, metric: "40%"},
    fresh: {kind: "service", at: [480, 322], caption: "Instance B", color: idle, metric: "booting"}
  },
  links: oldOnly,
  monitor: {title: "P95 LATENCY ms", rest: 60, max: 3000, alarmAbove: 500},
  steps: [
    {
      seconds: 4.5,
      title: "One warm instance",
      note: "Instance A has served for hours. Caches are full, requests take 60 ms.",
      monitor: () => 60,
      nodes: () => ({fresh: {hidden: true}}),
      traffic: d => d.flow(toOld, [0.2, 1.6, 3], 1.3, {color: violet, back: green, label: "GET", backLabel: "60 ms"})
    },
    {
      seconds: 5,
      title: "A spike, a new instance",
      note: "Load doubles. The autoscaler starts instance B. It is not ready yet.",
      monitor: t => lerp(60, 140, ease(t / 2)),
      nodes: t => ({old: {color: amber, metric: "95%"}, fresh: t > 1.2 ? {color: idle, metric: "booting"} : {hidden: true}}),
      traffic: d => d.flow(toOld, [0.1, 0.8, 1.5, 2.2, 2.9, 3.6], 1.3, {color: violet, back: green, label: "GET", backLabel: "140 ms"})
    },
    {
      seconds: 6,
      title: "B joins with a full share",
      note: "The process is up, so the balancer sends it half the traffic at once.",
      alarm: true,
      links: both,
      monitor: t => lerp(140, 2600, ease(t / 3)),
      nodes: t => ({old: {color: green, metric: "60%"}, fresh: {color: red, metric: t > 1 ? "3000 ms" : "joined", shake: t > 1}}),
      traffic: d => {
        d.flow(toOld, [0.2, 1.4, 2.6], 1.3, {color: violet, back: green, label: "GET", backLabel: "70 ms"});
        d.flow(toFresh, [0.5, 1.9, 3.3], 3, {color: violet, back: red, label: "GET", backLabel: "3 s"});
      }
    },
    {
      seconds: 6.5,
      title: "Why B is slow",
      note: "Four things are cold. The first requests pay for all of them.",
      alarm: true,
      links: [],
      monitor: () => 2600,
      nodes: () => gone,
      traffic: d => rows(d, "instance B, first minute", [
        [0.4, 205, "cache: empty, reads go to the database", "#ffffff", red],
        [1.7, 255, "pool: 0 of 20 connections open", "#ffffff", red],
        [3, 305, "JIT: hot code still runs interpreted", "#ffffff", amber],
        [4.3, 355, "classes: loaded on first use, lazily", "#ffffff", amber]
      ])
    },
    {
      seconds: 7.5,
      title: "Warm up, then ramp",
      note: "B warms up first with safe synthetic requests, then its share grows slowly.",
      links: both,
      monitor: t => t < 3 ? 2600 - 1000 * ease(t / 3) : lerp(1600, 90, ease((t - 3) / 3.5)),
      nodes: t => ({
        old: {color: green, metric: "70%"},
        fresh: t < 2.8 ? {color: idle, metric: "warming"} : t < 5 ? {color: amber, metric: "ramp 20%"} : {color: green, metric: "ramp 50%"}
      }),
      traffic: d => {
        d.flow(["balancer", "fresh"], [0.2, 1.2], 1.4, {color: cyan, back: green, label: "synthetic", backLabel: "ok"});
        d.flow(toOld, [3, 4, 5, 6], 1.3, {color: violet, back: green, label: "GET", backLabel: "70 ms"});
        d.flow(toFresh, [3.4, 5.4], 1.5, {color: violet, back: green, label: "GET", backLabel: "120 ms"});
      }
    },
    {
      seconds: 6.5,
      title: "The price",
      note: "Warm-up and ramp take minutes. Scaling at the spike is always late.",
      alarm: true,
      links: [],
      monitor: () => 140,
      nodes: () => gone,
      traffic: d => rows(d, "example timeline after the spike", [
        [0.4, 205, "0 s: load rises, the scaler reacts", "#ffffff", violet],
        [1.7, 255, "30 s: B boots; 90 s: B is warm", "#ffffff", amber],
        [3, 305, "90 s to 210 s: ramp, B takes more", "#ffffff", amber],
        [4.3, 355, "known peak: pre-scale or set a minimum", "#d9f7ea", green]
      ])
    }
  ]
});
