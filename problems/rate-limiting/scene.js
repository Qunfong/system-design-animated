const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, gateway: {hidden: true}, api: {hidden: true}};
const noGateway = {gateway: {hidden: true}};
const behind = [["clients", "gateway"], ["gateway", "api"]];
const script = {color: amber, metric: "1 script, 1,900/s"};
const burst = [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1];

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Counters per gateway instance multiply the limit: share them, e.g. in Redis.",
    "A limit per IP punishes everyone behind one NAT: key on the API key.",
    "The counter store is now a dependency: decide to fail open or closed."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "100 requests/s"},
    gateway: {kind: "service", at: [400, 256], caption: "API gateway", color: green, metric: "50/s per client"},
    api: {kind: "service", at: [650, 204], caption: "API", color: cyan, metric: "capacity 500/s"}
  },
  links: [["clients", "api"]],
  monitor: {title: "UPSTREAM RPS", rest: 100, max: 2000, alarmAbove: 500},
  steps: [
    {
      seconds: 3.5,
      title: "No limit",
      note: "The API can handle 500 requests per second and gets 100.",
      nodes: () => noGateway,
      traffic: d => d.flow(["clients", "api"], [0.2, 1.6], 1.8, {color: violet, back: green, label: "GET"})
    },
    {
      seconds: 3.5,
      title: "A script starts",
      note: "One client loops without any pause and sends 1,900 requests per second.",
      monitor: t => lerp(100, 2000, ease(t / 2.5)),
      nodes: () => ({...noGateway, clients: script}),
      traffic: d => d.flow(["clients", "api"], burst, 1.6, {color: amber})
    },
    {
      seconds: 4.5,
      title: "Everyone suffers",
      note: "The API is flooded, so a normal user gets an error too.",
      alarm: true,
      monitor: () => 2000,
      nodes: () => ({...noGateway, clients: script, api: {color: red, metric: "overloaded", shake: true}}),
      traffic: d => {
        d.flow(["clients", "api"], [0, 0.4, 0.8, 1.2], 1.4, {color: amber});
        d.flow(["clients", "api"], [1.8], 2.4, {color: violet, back: red, label: "GET", backLabel: "503"});
      }
    },
    {
      seconds: 5,
      title: "Add a limit at the edge",
      note: "The gateway rejects what is over the limit, before it costs anything.",
      links: behind,
      monitor: t => lerp(2000, 150, ease(t / 1)),
      nodes: t => ({clients: script, gateway: {scale: lerp(0.3, 1, ease(t / 0.6))}, api: {metric: "150/s"}}),
      traffic: d => {
        d.flow(["clients", "gateway"], [0.8, 1.2, 1.6, 2], 1.2, {color: amber, back: red, backLabel: "429"});
        d.flow(["clients", "gateway", "api"], [2.6], 2.2, {color: violet, back: green, label: "GET", backLabel: "200"});
      }
    },
    {
      seconds: 6,
      title: "Token bucket",
      note: "Each request takes a token. Tokens refill at a fixed rate.",
      links: [],
      monitor: () => 150,
      nodes: () => gone,
      traffic: d => {
        const tokens = d.t < 3.2 ? Math.max(0, 10 - Math.floor(d.t * 4)) : Math.min(10, Math.floor((d.t - 3.2) * 4));
        d.text("burst capacity: 10 tokens", 400, 170, idle);
        for (let i = 0; i < 10; i++) d.box(193 + i * 46, 210, 40, 46, {fill: i < tokens ? "#d9f7ea" : "#ffffff", stroke: i < tokens ? green : "#e3e6f1"});
        const rejected = d.t < 3.2 && tokens === 0;
        d.box(400, 300, 260, 40, {
          fill: rejected ? "#fde3e8" : "#ffffff",
          stroke: rejected ? red : "#e3e6f1",
          text: rejected ? "no token: 429" : d.t < 3.2 ? "burst: take a token" : "quiet: refilling"
        });
        d.text("refill 50 per second", 400, 365, green);
      }
    },
    {
      seconds: 4.5,
      title: "Honest users hit it too",
      note: "A real spike looks like abuse. Send Retry-After so clients can wait.",
      links: behind,
      monitor: () => 150,
      nodes: () => ({clients: {color: violet, metric: "page of 60 images"}, api: {metric: "150/s"}}),
      traffic: d => d.flow(["clients", "gateway"], [0.3, 1.3], 2.2, {color: violet, back: red, label: "GET", backLabel: "429"})
    }
  ]
});
