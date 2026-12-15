const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const view = ["clients", "page", "recommendations"];
const near = ["clients", "page"];
const probeRoute = ["page", "recommendations"];
const dead = {color: idle, metric: "down"};
const open = [["clients", "page"]];

const states = {
  closed: {color: green, fill: "#d9f7ea", tip: [555, 224]},
  open: {color: red, fill: "#fde3e8", tip: [538, 190]},
  "half-open": {color: amber, fill: "#fff3cc", tip: [550, 206]}
};

const breaker = (d, state, failures) => {
  Object.entries(states).forEach(([name, look], i) => d.box(125 + i * 132, 152, 120, 34, {
    fill: name === state ? look.fill : "#ffffff",
    stroke: name === state ? look.color : "#e3e6f1",
    ink: name === state ? "#0b1020" : idle,
    text: name
  }));
  d.text("failures", 100, 194, idle);
  for (let i = 0; i < 5; i++) d.box(160 + i * 28, 194, 22, 22, {fill: i < failures ? red : "#ffffff", stroke: i < failures ? red : "#c9cee3"});
  const look = states[state];
  d.line(450, 246, 505, 235, look.color, 4);
  d.line(505, 235, ...look.tip, look.color, 6);
  d.line(555, 224, 602, 214, state === "closed" ? look.color : "#c9cee3", 4);
  d.box(505, 235, 12, 12, {fill: look.color, stroke: look.color});
  d.box(555, 224, 12, 12, {fill: "#ffffff", stroke: look.color});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 2,
  route: true,
  risk: {items: [
    "A good fallback hides the outage: alert when the breaker opens.",
    "A threshold on a handful of calls makes it flap open and closed.",
    "One breaker for many hosts opens for all of them when one is bad."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "shop page"},
    page: {kind: "service", at: [400, 256], caption: "Product page", color: green, metric: "calls tips service"},
    recommendations: {kind: "service", at: [650, 204], caption: "Recommendations", color: cyan, metric: "up"}
  },
  links: open,
  monitor: {title: "P99 LATENCY MS", rest: 80, max: 2000, alarmAbove: 500},
  steps: [
    {
      seconds: 4.5,
      title: "The service is down",
      note: "Every page view waits 2 s for tips that never come.",
      alarm: true,
      monitor: t => lerp(80, 2000, ease(t / 2.5)),
      nodes: () => ({recommendations: dead, page: {color: red, shake: true}}),
      traffic: d => {
        breaker(d, "closed", 0);
        [0.2, 1.1, 2].forEach(delay => {
          if (d.t > delay) d.trip(view, Math.min(0.5, (d.t - delay) / 2), {color: red, label: "waiting"});
        });
      }
    },
    {
      seconds: 6,
      title: "Closed: count failures",
      note: "Calls still go through. The breaker counts how many of them fail.",
      monitor: () => 2000,
      nodes: () => ({recommendations: dead, page: {color: amber}}),
      traffic: d => {
        breaker(d, "closed", Math.min(5, Math.floor(d.t)));
        d.flow(probeRoute, [0, 1, 2, 3, 4], 1, {color: violet, back: red, backLabel: "fail"});
        if (d.t > 5) d.text("limit reached", 340, 194, red);
      }
    },
    {
      seconds: 6,
      title: "Open: stop calling",
      note: "The switch is off. The page answers at once, without tips.",
      monitor: t => lerp(2000, 40, ease(t / 1)),
      nodes: () => ({recommendations: dead, page: {metric: "fallback"}}),
      traffic: d => {
        breaker(d, "open", 5);
        d.flow(near, [0.4, 1.7, 3, 4.3], 1.5, {color: violet, back: green, label: "GET", backLabel: "no tips"});
        d.text(`probe in ${Math.max(0, Math.ceil(30 - d.t * 5))} s`, 590, 326, amber);
      }
    },
    {
      seconds: 6,
      title: "Half-open: one probe",
      note: "After 30 s one call may try. It fails, so the breaker opens again.",
      monitor: () => 40,
      nodes: t => ({recommendations: dead, page: {metric: t > 3.4 ? "fallback" : "trying once"}}),
      traffic: d => {
        breaker(d, d.t < 3.4 ? "half-open" : "open", 5);
        d.flow(probeRoute, [0.6], 2.8, {color: amber, back: red, label: "probe", backLabel: "fail"});
        d.flow(near, [1.5, 3.8], 1.5, {color: violet, back: green, backLabel: "no tips"});
      }
    },
    {
      seconds: 6,
      title: "The probe succeeds",
      note: "The next probe works, so the breaker closes and calls flow again.",
      monitor: t => lerp(40, 80, ease(t / 1)),
      nodes: t => ({page: {metric: t > 3 ? "calls tips service" : "trying once"}}),
      traffic: d => {
        breaker(d, d.t < 3 ? "half-open" : "closed", d.t < 3 ? 5 : 0);
        d.flow(probeRoute, [0.4], 2.6, {color: amber, back: green, label: "probe", backLabel: "ok"});
        d.flow(view, [3.3], 2.2, {color: violet, back: green});
      }
    }
  ]
});
