const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, gateway: {hidden: true}, orders: {hidden: true}, products: {hidden: true}};
const noGateway = {gateway: {hidden: true}};
const direct = [["clients", "orders"], ["clients", "products"]];
const behind = [["clients", "gateway"], ["gateway", "orders"], ["gateway", "products"]];
const get = {color: violet, back: green, label: "GET"};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 2,
  route: true,
  risk: {items: [
    "Single point of failure: run at least two and keep it stateless.",
    "Business logic creeps into the gateway and every team waits on it.",
    "One slow service delays the whole response without per-call timeouts."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 290], caption: "Mobile client", color: violet, metric: "high latency"},
    gateway: {kind: "service", at: [400, 270], caption: "API gateway", color: green, metric: "auth + aggregate"},
    orders: {kind: "service", at: [650, 178], caption: "Orders", color: cyan, metric: "own auth", scale: 0.85},
    products: {kind: "service", at: [650, 326], caption: "Products", color: cyan, metric: "own auth", scale: 0.85}
  },
  links: [["clients", "orders"]],
  monitor: {title: "ROUND TRIPS", rest: 1, max: 6, alarmAbove: 2},
  steps: [
    {
      seconds: 3.5,
      title: "One service",
      note: "A screen needs data, so the client makes one call.",
      nodes: () => ({gateway: {hidden: true}, products: {hidden: true}}),
      traffic: d => d.flow(["clients", "orders"], [0.2], 3, get)
    },
    {
      seconds: 6,
      title: "Services split up",
      note: "Now the same screen needs six calls, one after the other.",
      alarm: true,
      links: direct,
      monitor: t => Math.min(6, 1 + Math.floor(t / 0.9)),
      nodes: () => ({gateway: {hidden: true}, clients: {color: red}}),
      traffic: d => [0, 1, 2, 3, 4, 5].forEach(i => d.trip(["clients", i % 2 ? "products" : "orders"], (d.t - i * 0.9) / 0.9, {color: red, label: `${i + 1}`}))
    },
    {
      seconds: 5,
      title: "Add an API gateway",
      note: "One call from the client. The gateway fans out on the fast internal network.",
      links: behind,
      monitor: t => lerp(6, 1, ease(t / 0.8)),
      nodes: t => ({gateway: {scale: lerp(0.3, 1, ease(t / 0.6))}, orders: {metric: "trusts token"}, products: {metric: "trusts token"}}),
      traffic: d => {
        d.hop(["clients", "gateway"], [0.7], 1.2, {color: violet, label: "GET /screen"});
        d.flow(["gateway", "orders"], [1.9], 1.1, get);
        d.flow(["gateway", "products"], [1.9], 1.1, get);
        d.hop(["gateway", "clients"], [3], 1.3, {color: green, label: "200"});
      }
    },
    {
      seconds: 5,
      title: "Why it is faster",
      note: "Slow mobile round trips happen once. Internal calls run in parallel.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        d.text("chatty: 6 calls in a row, 1,800 ms", 400, 165, red);
        for (let i = 0; i < 6; i++) if (d.t > i * 0.35) d.box(125 + i * 110, 200, 102, 34, {fill: "#fde3e8", stroke: red, text: `${i + 1}: 300ms`});
        if (d.t > 2.4) d.text("gateway: 1 call, fan out in parallel, 360 ms", 400, 265, green);
        if (d.t > 2.4) d.box(125, 345, 102, 120, {fill: "#d9f7ea", stroke: green, text: "300 ms"});
        if (d.t > 3) ["orders 60ms", "products 40ms", "stock 50ms"].forEach((name, i) => d.box(260, 302 + i * 43, 150, 34, {text: name}));
      }
    },
    {
      seconds: 4.5,
      title: "The gateway is down",
      note: "Every screen fails, even though every service behind it is healthy.",
      alarm: true,
      links: behind,
      nodes: () => ({gateway: {color: red, metric: "down", shake: true}, orders: {metric: "healthy"}, products: {metric: "healthy"}}),
      traffic: d => d.flow(["clients", "gateway"], [0.3, 1.2, 2.1], 1.8, {color: violet, back: red, label: "GET", backLabel: "503"})
    }
  ]
});
