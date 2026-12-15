const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, coord: {hidden: true}, a: {hidden: true}, b: {hidden: true}};
const order = ["clients", "coord"];
const toA = ["coord", "a"];
const toB = ["coord", "b"];

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A crashed coordinator leaves prepared rows locked until it recovers.",
    "Every extra participant adds a failure point and holds locks longer.",
    "Not everything can take part: many stores and external APIs have no prepare."
  ]},
  nodes: {
    clients: {kind: "clients", at: [110, 308], caption: "Clients", color: violet, metric: "move 50"},
    coord: {kind: "service", at: [360, 256], caption: "Coordinator", color: green, metric: "A to B"},
    a: {kind: "database", at: [640, 170], caption: "Wallet DB A", color: cyan, metric: "balance 100", scale: 0.85},
    b: {kind: "database", at: [640, 322], caption: "Wallet DB B", color: cyan, metric: "balance 20", scale: 0.85}
  },
  links: [["clients", "coord"], ["coord", "a"], ["coord", "b"]],
  monitor: {title: "ROWS AT RISK", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 6.5,
      title: "Two commits, one transfer",
      note: "Move 50 from A to B: two separate databases, so two separate commits.",
      nodes: t => ({a: {metric: t > 2.6 ? "balance 50" : "balance 100"}, b: {metric: t > 4.6 ? "balance 70" : "balance 20"}}),
      traffic: d => {
        d.hop(order, [0.2], 1, {color: violet, label: "move 50"});
        d.flow(toA, [1.4], 1.6, {color: violet, back: green, label: "commit -50", backLabel: "ok"});
        d.flow(toB, [3.4], 1.6, {color: violet, back: green, label: "commit +50", backLabel: "ok"});
      }
    },
    {
      seconds: 6,
      title: "Crash between commits",
      note: "No prepare, no coordinator log: A committed, it died, B never got the 50.",
      alarm: true,
      monitor: t => t > 3.2 ? 2 : 0,
      nodes: t => ({
        coord: t > 3.2 ? {color: idle, metric: "crashed"} : {},
        a: {metric: t > 2.6 ? "balance 50" : "balance 100", color: t > 3.2 ? amber : Diagram.colors.cyan},
        b: {metric: "balance 20", color: t > 3.2 ? amber : Diagram.colors.cyan}
      }),
      traffic: d => {
        d.hop(order, [0.2], 1, {color: violet, label: "move 50"});
        d.flow(toA, [1.2], 1.6, {color: violet, back: green, label: "commit -50", backLabel: "ok"});
        if (d.t > 4) d.text("50 vanished: A lost it, B never got it", 380, 395, red);
      }
    },
    {
      seconds: 6.5,
      title: "Phase 1: prepare",
      note: "Each database logs the change, keeps its locks and votes yes or no.",
      monitor: () => 0,
      nodes: t => ({
        coord: {metric: t > 3 ? "all voted yes" : "asking to prepare"},
        a: t > 2 ? {color: amber, metric: "locked, voted yes"} : {},
        b: t > 2.4 ? {color: amber, metric: "locked, voted yes"} : {}
      }),
      traffic: d => {
        d.hop(order, [0.1], 0.8, {color: violet, label: "move 50"});
        d.flow(toA, [0.8], 1.6, {color: amber, back: green, label: "prepare", backLabel: "yes"});
        d.flow(toB, [1.2], 1.6, {color: amber, back: green, label: "prepare", backLabel: "yes"});
      }
    },
    {
      seconds: 6.5,
      title: "Phase 2: commit",
      note: "With all votes yes, the coordinator logs the decision and tells both to commit.",
      monitor: () => 0,
      nodes: t => ({
        coord: {metric: t > 0.4 ? "decision logged" : "all voted yes"},
        a: t > 2.4 ? {metric: "balance 50"} : {color: amber, metric: "locked, voted yes"},
        b: t > 3 ? {metric: "balance 70"} : {color: amber, metric: "locked, voted yes"}
      }),
      traffic: d => {
        d.flow(toA, [0.9], 1.6, {color: violet, back: green, label: "commit", backLabel: "done"});
        d.flow(toB, [1.3], 1.6, {color: violet, back: green, label: "commit", backLabel: "done"});
        if (d.t > 4.4) d.text("a single no would mean: roll back both", 380, 395, idle);
      }
    },
    {
      seconds: 6.5,
      title: "Coordinator dies in doubt",
      note: "Both voted yes, so neither can decide alone. Locks stay until it returns.",
      alarm: true,
      monitor: () => 2,
      nodes: () => ({
        coord: {color: idle, metric: "down"},
        a: {color: amber, metric: "locked, waiting"},
        b: {color: amber, metric: "locked, waiting"}
      }),
      traffic: d => {
        d.hop(["a", "coord"], [0.2, 2.8], 3, {color: amber, label: "decision?"});
        d.hop(["b", "coord"], [1.5, 4.1], 3, {color: amber, label: "decision?"});
        if (d.t > 3.8) d.text("voted yes: no commit or abort alone", 380, 395, red);
      }
    },
    {
      seconds: 7,
      title: "Price: locks and latency",
      note: "Locks span both phases, and a dead coordinator makes them last longer.",
      alarm: true,
      links: [],
      monitor: () => 2,
      nodes: () => gone,
      traffic: d => {
        if (d.t > 0.3) d.box(400, 190, 520, 36, {fill: "#fff3cc", stroke: amber, text: "row locked: prepare, decision, commit"});
        if (d.t > 1.5) d.box(400, 240, 600, 36, {fill: "#fde3e8", stroke: red, text: "coordinator down: locked until it is back"});
        if (d.t > 2.8) d.text("cost: 2 round trips and forced log writes", 400, 295, amber);
        if (d.t > 4) d.text("so throughput drops and one failure blocks others", 400, 335, red);
        if (d.t > 5.2) d.text("saga: commit locally, undo with a compensating action", 400, 380, violet);
      }
    }
  ]
});
