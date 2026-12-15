const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, balancer: {hidden: true}, a: {hidden: true}, b: {hidden: true}};
const toA = ["clients", "balancer", "a"];
const toB = ["clients", "balancer", "b"];
const get = {color: violet, back: green};
const alternate = (d, delays, duration) => delays.forEach((delay, i) => d.flow(i % 2 ? toB : toA, [delay], duration, get));

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Balancing per request means parsing every request: more CPU and latency.",
    "A shallow health check keeps sending traffic to a broken instance.",
    "Least-requests can flood an instance that fails fast, because it looks idle."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "200 requests/s"},
    balancer: {kind: "service", at: [400, 256], caption: "Load balancer", color: green, metric: "L4, per connection"},
    a: {kind: "service", at: [650, 174], caption: "Instance A", color: cyan, metric: "CPU 50%", scale: 0.85},
    b: {kind: "service", at: [650, 322], caption: "Instance B", color: cyan, metric: "CPU 50%", scale: 0.85}
  },
  links: [["clients", "balancer"], ["balancer", "a"], ["balancer", "b"]],
  monitor: {title: "INSTANCE A CPU", rest: 50, max: 100, alarmAbove: 80},
  steps: [
    {
      seconds: 3.5,
      title: "Two instances",
      note: "Each client connection goes to A or B, so both do half the work.",
      traffic: d => alternate(d, [0, 0.6, 1.2, 1.8], 1.6)
    },
    {
      seconds: 3.5,
      title: "Instance B restarts",
      note: "Its connections move to A, and long-lived connections stay open.",
      monitor: t => lerp(50, 98, ease(t / 2.5)),
      nodes: () => ({b: {color: idle, metric: "restarting"}}),
      traffic: d => d.flow(toA, [0, 0.5, 1, 1.5, 2], 1.4, {color: amber})
    },
    {
      seconds: 4,
      title: "B is back, but idle",
      note: "Nothing reconnects, so every request still lands on A.",
      alarm: true,
      monitor: () => 98,
      nodes: () => ({a: {color: red, metric: "CPU 98%", shake: true}, b: {color: idle, metric: "CPU 0%"}}),
      traffic: d => d.flow(toA, [0, 0.4, 0.8, 1.2, 1.6, 2], 1.6, {color: red})
    },
    {
      seconds: 5,
      title: "Why: L4 sees connections",
      note: "A layer 4 balancer chooses once per connection, never per request.",
      links: [],
      monitor: () => 98,
      nodes: () => gone,
      traffic: d => {
        d.box(620, 210, 190, 46, {fill: "#fde3e8", stroke: red, text: "instance A"});
        d.box(620, 350, 190, 46, {fill: "#eef0f7", stroke: idle, text: "instance B"});
        [180, 240, 300].forEach((y, i) => {
          d.box(140, y, 140, 34, {text: `client ${i + 1}`});
          d.line(212, y, 525, 210, "#c9cee3", 10);
          const p = (d.t * 0.7 + i * 0.33) % 1;
          d.box(lerp(230, 500, p), lerp(y, 210, p), 44, 24, {fill: "#ebe8ff", stroke: violet, text: "req"});
        });
        d.text("connection opened once, then reused", 340, 385, idle);
      }
    },
    {
      seconds: 4,
      title: "Balance per request",
      note: "A layer 7 balancer reads each request and picks an instance for it.",
      monitor: t => lerp(98, 50, ease(t / 1.5)),
      nodes: () => ({balancer: {metric: "L7, per request"}}),
      traffic: d => alternate(d, [0, 0.5, 1, 1.5, 2, 2.5], 1.5)
    },
    {
      seconds: 5,
      title: "Pick the least busy",
      note: "Count requests in flight and send the next one to the lowest.",
      links: [],
      monitor: () => 50,
      nodes: () => gone,
      traffic: d => {
        const sent = Math.min(8, Math.floor(d.t * 2));
        const load = [9, 3];
        for (let i = 0; i < sent; i++) load[load[0] <= load[1] ? 0 : 1]++;
        const next = load[0] <= load[1] ? 0 : 1;
        ["instance A", "instance B"].forEach((name, i) => {
          const y = 210 + i * 100;
          d.box(180, y, 170, 46, {fill: next === i ? "#d9f7ea" : "#ffffff", stroke: next === i ? green : "#e3e6f1", text: name});
          for (let slot = 0; slot < load[i]; slot++) d.box(300 + slot * 30, y, 24, 34, {fill: "#ebe8ff", stroke: violet});
          d.text(`${load[i]} in flight`, 320 + load[i] * 30 + 45, y, idle);
        });
        d.text(`next request goes to ${next ? "B" : "A"}`, 400, 385, green);
      }
    }
  ]
});
