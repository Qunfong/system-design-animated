const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const apps = ["a", "b", "c", "d", "e"];
const front = ["clients", "balancer"];
const through = app => ["clients", "balancer", app];
const links = running => [front, ...apps.slice(0, running).map(app => ["balancer", app])];
const gone = Object.fromEntries(["clients", "balancer", "scaler", ...apps].map(name => [name, {hidden: true}]));
const fleet = (running, state, extra = {}) => ({
  ...Object.fromEntries(apps.map((app, i) => [app, i < running ? state : {hidden: true}])),
  ...extra
});
const serve = (d, running, delays, options = {color: violet, back: green}) =>
  apps.slice(0, running).forEach((app, i) => d.flow(through(app), delays.map(delay => delay + i * 0.23), 1.7, options));

const app = (at, caption) => ({kind: "service", at, caption, color: green, metric: ""});

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "New capacity takes time: keep headroom and a high enough minimum.",
    "Without a maximum, a bug or an attack scales your bill.",
    "Waiting on a slow dependency keeps CPU low while requests pile up."
  ]},
  nodes: {
    clients: {kind: "clients", at: [80, 302], caption: "Clients", color: violet},
    balancer: {kind: "service", at: [225, 314], caption: "Load balancer", color: cyan},
    scaler: {kind: "service", at: [140, 170], caption: "Autoscaler", color: violet, metric: "target 60%"},
    a: app([430, 178], "App 1"),
    b: app([430, 314], "App 2"),
    c: app([545, 178], "App 3"),
    d: app([545, 314], "App 4"),
    e: app([660, 178], "App 5")
  },
  links: links(2),
  monitor: {title: "CPU %", rest: 50, max: 100, alarmAbove: 80},
  steps: [
    {
      seconds: 4,
      title: "A fixed fleet",
      note: "Two instances behind a load balancer, each about half busy.",
      nodes: () => fleet(2, {metric: "50%"}, {scaler: {hidden: true}}),
      traffic: d => serve(d, 2, [0.1, 1.8])
    },
    {
      seconds: 4.5,
      title: "Traffic triples",
      note: "Each needs 150% CPU but shows 100%. Requests queue up and time out.",
      alarm: true,
      monitor: t => lerp(50, 100, ease(t / 1.5)),
      nodes: () => fleet(2, {color: red, metric: "100%", shake: true}, {scaler: {hidden: true}}),
      traffic: d => serve(d, 2, [0, 0.55, 1.1, 1.65, 2.2, 2.75], {color: violet, back: red})
    },
    {
      seconds: 6,
      title: "Add an autoscaler",
      note: "ceil(2 × 100% / 60%) = 4. CPU is capped at 100%, so real load is hidden.",
      links: links(4),
      monitor: () => 100,
      nodes: t => fleet(2, {color: red, metric: "100%"}, {
        scaler: {scale: lerp(0.3, 1, ease(t / 0.6))},
        ...(t > 2.6 ? {c: {color: idle, metric: "booting"}, d: {color: idle, metric: "booting"}} : {})
      }),
      traffic: d => {
        d.trip(["scaler", "a"], (d.t - 0.7) / 1.8, {color: violet, back: red, label: "cpu?", backLabel: "100%"});
        serve(d, 2, [0, 1.8, 3.6], {color: violet, back: red});
      }
    },
    {
      seconds: 6,
      title: "Scale out in rounds",
      note: "Real load is 300% CPU. Four run at 75%, so it adds a fifth.",
      links: links(5),
      monitor: t => t < 3 ? lerp(100, 75, ease(t / 0.8)) : lerp(75, 60, ease((t - 3) / 0.8)),
      nodes: t => {
        const load = t < 3.4 ? {color: amber, metric: "75%"} : {color: green, metric: "60%"};
        return {
          ...fleet(4, load),
          e: t < 1.8 ? {hidden: true} : t < 3.4 ? {color: idle, metric: "booting"} : load
        };
      },
      traffic: d => {
        serve(d, 4, [0.2, 2.2]);
        serve(d, 5, [3.9]);
      }
    },
    {
      seconds: 5.5,
      title: "Scale in, slowly",
      note: "Load drops. Wait a few minutes, then drain and remove, so it does not flap.",
      links: links(2),
      monitor: t => t < 2.5 ? lerp(60, 20, ease(t / 0.8)) : lerp(20, 50, ease((t - 2.5) / 1.5)),
      nodes: t => {
        if (t < 2.2) return fleet(5, {metric: "20%"});
        if (t < 3.6) return fleet(2, {metric: "33%"}, {c: {metric: "33%"}, d: {color: idle, metric: "draining"}, e: {color: idle, metric: "draining"}});
        return fleet(2, {metric: "50%"});
      },
      traffic: d => serve(d, 2, [0.3, 2.4])
    },
    {
      seconds: 6.5,
      title: "The next limit",
      note: "Trade-off: each new instance also loads what is behind it.",
      alarm: true,
      links: [],
      monitor: () => 60,
      nodes: () => gone,
      traffic: d => {
        const open = Math.min(5, 2 + Math.floor(d.t / 0.8));
        apps.slice(0, open).forEach((_, i) => {
          const y = 165 + i * 47, full = i === 4;
          d.line(300, y, 530, 270, full ? red : "#c9cee3", 3);
          d.box(185, y, 230, 34, {
            fill: full ? "#fde3e8" : "#ffffff",
            stroke: full ? red : green,
            text: `App ${i + 1}: pool of 25`
          });
        });
        d.box(630, 270, 200, 70, {fill: open === 5 ? "#fde3e8" : "#ffffff", stroke: open === 5 ? red : cyan});
        d.text("Database", 630, 254, "#0b1020");
        d.text(`${Math.min(100, open * 25)} of 100 used`, 630, 282, open === 5 ? red : "#687089");
        if (open === 5) d.text("connection refused", 440, 372, red);
      }
    }
  ]
});
