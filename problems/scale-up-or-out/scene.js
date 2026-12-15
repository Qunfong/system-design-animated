const {violet, cyan, green, red, amber} = Diagram.colors;
const {ease, lerp} = Diagram;

const single = {lb: {hidden: true}, app2: {hidden: true}, store: {hidden: true}};
const pair = {store: {hidden: true}};
const grow = (t, start) => ({scale: lerp(0.3, 1, ease((t - start) / 0.6))});

const toApp = ["clients", "app1"];
const viaA = ["clients", "lb", "app1"];
const viaB = ["clients", "lb", "app2"];
const viaAStore = ["clients", "lb", "app1", "store"];
const viaBStore = ["clients", "lb", "app2", "store"];

const balanced = [["clients", "lb"], ["lb", "app1"], ["lb", "app2"]];
const shared = [...balanced, ["app1", "store"], ["app2", "store"]];

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "The session store is a new dependency: replicate it, or its outage logs everyone out.",
    "Sticky sessions are a shortcut: a crash or a deploy still loses that instance's sessions.",
    "Files, caches and jobs kept in one instance break the same way as the session."
  ]},
  nodes: {
    clients: {kind: "clients", at: [100, 305], caption: "Clients", color: violet},
    lb: {kind: "service", at: [275, 255], caption: "Load balancer", color: cyan},
    app1: {kind: "service", at: [475, 168], caption: "App 1", color: green},
    app2: {kind: "service", at: [475, 315], caption: "App 2", color: green},
    store: {kind: "cache", at: [685, 250], caption: "Session store", color: amber}
  },
  links: [["clients", "app1"]],
  monitor: {title: "FAILED REQUESTS %", rest: 0, max: 100, alarmAbove: 5},
  steps: [
    {
      seconds: 4.5,
      title: "One server",
      note: "One machine serves everything. The user session lives in its memory.",
      nodes: () => ({...single, app1: {metric: "sessions in RAM", scale: 1}}),
      traffic: d => d.flow(toApp, [0.3, 2.3], 2, {color: violet, back: green, label: "login", backLabel: "200"})
    },
    {
      seconds: 6,
      title: "Scale up first",
      note: "A bigger machine helps. It has a ceiling, and it is still one point of failure.",
      nodes: t => ({...single, app1: t < 3.2 ? {color: amber, metric: "CPU 95%"} : {scale: 1.3, metric: "CPU 48%"}}),
      traffic: d => d.flow(toApp, [0.2, 0.8, 1.4, 2, 2.6, 3.2, 3.8, 4.4], 1.6, {color: violet, back: green})
    },
    {
      seconds: 5.5,
      title: "Scale out",
      note: "Or add a second instance. The load balancer sends half of the requests to each.",
      links: balanced,
      nodes: t => ({
        ...pair,
        lb: {...grow(t, 0), metric: "round robin"},
        app1: {metric: "CPU 48%"},
        app2: {...grow(t, 0.2), metric: "CPU 48%"}
      }),
      traffic: d => {
        d.flow(viaA, [0.8, 3], 1.8, {color: violet, back: green, label: "GET", backLabel: "200"});
        d.flow(viaB, [1.9, 4.1], 1.8, {color: violet, back: green, label: "GET", backLabel: "200"});
      }
    },
    {
      seconds: 7,
      title: "Session on one instance",
      note: "Login lands on App 1. The next request goes to App 2, which has no session.",
      alarm: true,
      links: balanced,
      monitor: t => lerp(0, 50, ease((t - 4.5) / 1.5)),
      nodes: t => ({
        ...pair,
        lb: {metric: "round robin"},
        app1: {metric: t > 1.5 ? "session s1" : "no sessions"},
        app2: t > 4.5 ? {color: red, metric: "no session s1"} : {metric: "no sessions"}
      }),
      traffic: d => {
        d.trip(viaA, (d.t - 0.2) / 2.6, {color: violet, back: green, label: "login", backLabel: "200"});
        d.trip(viaB, (d.t - 3) / 3, {color: violet, back: red, label: "cookie s1", backLabel: "401"});
      }
    },
    {
      seconds: 6.8,
      title: "Shared session store",
      note: "Sessions live in a shared store. Any instance can serve any request.",
      links: shared,
      monitor: t => lerp(50, 0, ease((t - 4.7) / 1.2)),
      nodes: t => ({
        lb: {metric: "round robin"},
        app1: {metric: "stateless"},
        app2: {metric: "stateless"},
        store: {...grow(t, 0), metric: t > 1.9 ? "s1 saved" : "empty"}
      }),
      traffic: d => {
        d.trip(viaAStore, (d.t - 0.4) / 3, {color: violet, back: green, label: "login", backLabel: "200"});
        d.trip(viaBStore, (d.t - 3.2) / 3, {color: violet, back: green, label: "cookie s1", backLabel: "200"});
      }
    },
    {
      seconds: 6,
      title: "The price",
      note: "A new dependency: if the store is down, every logged-in request fails.",
      alarm: true,
      links: shared,
      monitor: t => lerp(0, 100, ease((t - 1.5) / 1.5)),
      nodes: () => ({
        lb: {metric: "round robin"},
        app1: {metric: "stateless"},
        app2: {metric: "stateless"},
        store: {color: red, metric: "down", shake: true}
      }),
      traffic: d => {
        d.trip(viaBStore, (d.t - 0.3) / 3, {color: violet, back: red, label: "cookie s1", backLabel: "503"});
        d.trip(viaAStore, (d.t - 2.8) / 3, {color: violet, back: red, label: "cookie s1", backLabel: "503"});
      }
    }
  ]
});
