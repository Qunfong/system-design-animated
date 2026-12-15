const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {client: {hidden: true}, lb: {hidden: true}, a: {hidden: true}, b: {hidden: true}, store: {hidden: true}};
const base = [["client", "lb"], ["lb", "a"], ["lb", "b"]];
const toA = ["client", "lb", "a"];
const toB = ["client", "lb", "b"];
const viaStore = ["client", "lb", "b", "store"];
const viaStoreA = ["client", "lb", "a", "store"];

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Sticky: a deploy, a scale-in or a crash drops every session pinned there.",
    "Shared store: every request pays one more hop, and the store must not go down.",
    "Token: you cannot revoke it before it expires, and it travels with every request."
  ]},
  nodes: {
    client: {kind: "clients", at: [130, 256], caption: "Browser", color: violet, metric: "no session"},
    lb: {kind: "service", at: [370, 256], caption: "Load balancer", color: green, metric: "round robin"},
    a: {kind: "service", at: [670, 184], caption: "Server A", color: cyan, metric: "memory: empty", scale: 0.85},
    b: {kind: "service", at: [670, 322], caption: "Server B", color: cyan, metric: "memory: empty", scale: 0.85},
    store: {kind: "database", at: [480, 150], caption: "Session store", color: amber, metric: "s1 saved", scale: 0.85, hidden: true}
  },
  links: base,
  monitor: {title: "LOST LOGINS", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 4,
      title: "Login on server A",
      note: "A keeps the session in its own memory and sets cookie s1.",
      nodes: t => ({a: t > 2.2 ? {metric: "s1 in memory"} : {}, client: t > 3 ? {metric: "cookie s1"} : {}}),
      traffic: d => d.flow(toA, [0.3], 3.2, {color: violet, back: green, label: "login", backLabel: "cookie s1"})
    },
    {
      seconds: 5,
      title: "Next request hits B",
      note: "B has never seen s1, so the user is logged out.",
      alarm: true,
      monitor: t => (t > 2.8 ? 1 : 0),
      nodes: t => ({a: {metric: "s1 in memory"}, client: {metric: "cookie s1"}, b: t > 2.8 ? {color: red, metric: "unknown s1"} : {}}),
      traffic: d => d.flow(toB, [0.3], 4, {color: violet, back: red, label: "cookie s1", backLabel: "please log in"})
    },
    {
      seconds: 5,
      title: "Sticky: pin to A",
      note: "The balancer sends cookie s1 always to A. The session stays local.",
      monitor: () => 0,
      nodes: () => ({a: {metric: "s1 in memory"}, client: {metric: "cookie s1"}, lb: {color: amber, metric: "s1 pinned to A"}}),
      traffic: d => d.flow(toA, [0.3, 2.3], 2.4, {color: violet, back: green, label: "cookie s1", backLabel: "ok"})
    },
    {
      seconds: 6,
      title: "A is replaced",
      note: "A deploy, crash or scale-in kills A. Its sessions are gone.",
      alarm: true,
      monitor: t => (t > 3.4 ? 1 : 0),
      nodes: t => ({
        a: {color: idle, metric: t > 0.6 ? "stopped" : "s1 in memory"},
        client: {metric: "cookie s1"},
        lb: {color: amber, metric: t > 0.6 ? "A is down" : "s1 pinned to A"},
        b: t > 3.4 ? {color: red, metric: "unknown s1"} : {}
      }),
      traffic: d => {
        if (d.t > 0.6) d.flow(toB, [1.2], 4.2, {color: amber, back: red, label: "cookie s1", backLabel: "please log in"});
      }
    },
    {
      seconds: 6.5,
      title: "Shared session store",
      note: "Any server reads s1 from one store. The store is now critical.",
      links: [...base, ["a", "store"], ["b", "store"]],
      monitor: () => 0,
      nodes: t => ({store: {hidden: false, color: t > 4.4 ? red : amber, metric: t > 4.4 ? "down" : "s1 saved"}, client: {metric: "cookie s1"}, lb: {metric: "round robin"}}),
      traffic: d => {
        d.flow(viaStoreA, [0.2], 2.3, {color: violet, back: green, label: "cookie s1", backLabel: "ok"});
        d.flow(viaStore, [2.2], 2.3, {color: violet, back: green, label: "cookie s1", backLabel: "ok"});
        if (d.t > 4.6) {
          d.block("b", "store", red);
          d.text("store down: nobody can log in", 400, 395, red);
        }
      }
    },
    {
      seconds: 6.5,
      title: "Signed token instead",
      note: "No lookup: any server checks the signature. No quick revoke.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        d.box(400, 170, 560, 40, {fill: "#ebe8ff", stroke: violet, text: "token = payload.signature"});
        if (d.t > 0.8) d.box(250, 235, 280, 38, {text: "user 42, exp 15:30"});
        if (d.t > 0.8) d.box(560, 235, 260, 38, {text: "signed with key"});
        if (d.t > 2) d.box(400, 298, 560, 38, {fill: "#d9f7ea", stroke: green, text: "server B checks it: no lookup"});
        if (d.t > 3.6) d.box(250, 362, 320, 38, {fill: "#fde3e8", stroke: red, text: "logout: still valid"});
        if (d.t > 4.6) d.box(575, 362, 300, 38, {fill: "#fde3e8", stroke: red, text: "1 KB on every request"});
      }
    }
  ]
});
