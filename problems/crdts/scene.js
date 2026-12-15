const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {ca: {hidden: true}, cb: {hidden: true}, a: {hidden: true}, b: {hidden: true}};
const toA = ["ca", "a"];
const toB = ["cb", "b"];

const rows = (d, title, list) => {
  d.text(title, 400, 165, idle);
  list.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 460, 38, {fill, stroke, text});
  });
};

const count = (t, steps) => {
  let n = steps[0][1];
  steps.forEach(([at, value]) => {
    if (t > at) n = value;
  });
  return "count " + n;
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Metadata grows: one slot per replica, and removed items leave tombstones.",
    "Replicas converge, but no rule like balance >= 0 can be enforced globally.",
    "Last-write-wins registers still drop one of two concurrent writes."
  ]},
  nodes: {
    ca: {kind: "clients", at: [250, 175], caption: "User 1", color: violet},
    cb: {kind: "clients", at: [550, 175], caption: "User 2", color: violet},
    a: {kind: "service", at: [250, 305], caption: "Replica A", color: green, metric: "count 0"},
    b: {kind: "service", at: [550, 305], caption: "Replica B", color: cyan, metric: "count 0"}
  },
  links: [["ca", "a"], ["cb", "b"], ["a", "b"]],
  monitor: {title: "LOST INCREMENTS", rest: 0, max: 3, alarmAbove: 0},
  steps: [
    {
      seconds: 5,
      title: "Two replicas, one counter",
      note: "A page-view counter lives on two replicas. The link is up and they sync.",
      nodes: t => ({a: {metric: count(t, [[0, 0], [1.6, 1]])}, b: {metric: count(t, [[0, 0], [3.2, 1]])}}),
      traffic: d => {
        d.flow(toA, [0.3], 1.8, {color: violet, back: green, label: "+1", backLabel: "ok"});
        d.hop(["a", "b"], [2.2], 1.6, {color: amber, label: "count 1"});
      }
    },
    {
      seconds: 6.5,
      title: "The link goes down",
      note: "Both replicas keep accepting increments while they cannot talk.",
      nodes: t => ({
        a: {metric: count(t, [[0, 1], [1.6, 2], [2.9, 3]])},
        b: {metric: count(t, [[0, 1], [1.6, 2], [2.7, 3], [3.8, 4]])}
      }),
      traffic: d => {
        d.block("a", "b", red);
        d.text("link down", 400, 330, red);
        d.flow(toA, [0.3, 1.5], 1.4, {color: violet, back: green, label: "+1", backLabel: "ok"});
        d.flow(toB, [0.3, 1.2, 2.1], 1.4, {color: violet, back: green, label: "+1", backLabel: "ok"});
      }
    },
    {
      seconds: 6,
      title: "Last write wins",
      note: "On reconnect, the newest value overwrites the other. Two increments are gone.",
      alarm: true,
      monitor: t => t > 2.6 ? 2 : 0,
      nodes: t => ({
        a: {color: t > 2.6 ? red : green, metric: count(t, [[0, 3], [2.6, 4]])},
        b: {metric: "count 4"}
      }),
      traffic: d => {
        d.hop(["a", "b"], [0.4], 1.6, {color: amber, label: "count 3"});
        d.hop(["b", "a"], [0.9], 1.6, {color: amber, label: "count 4"});
        if (d.t > 2.6) d.text("true total is 6, not 4", 400, 345, red);
      }
    },
    {
      seconds: 6,
      title: "One slot per replica",
      note: "A grow-only counter: each replica raises only its own slot.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => rows(d, "G-counter, state of each replica", [
        [0.5, 215, "replica A: A=3 B=0 -> value 3", "#ffffff", green],
        [2, 265, "replica B: A=1 B=3 -> value 4", "#ffffff", cyan],
        [3.5, 325, "no two replicas write one slot", "#ffffff", amber]
      ])
    },
    {
      seconds: 6.5,
      title: "Merge by max",
      note: "Take the max per slot. Order and repeats do not change the result.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => rows(d, "merge = max per slot", [
        [0.4, 215, "slot A: max(3, 1) = 3", "#ffffff", violet],
        [1.6, 265, "slot B: max(0, 3) = 3", "#ffffff", violet],
        [2.8, 325, "both: A=3 B=3 -> value 6", "#d9f7ea", green],
        [4.4, 375, "merge again: same state, still 6", "#d9f7ea", green]
      ])
    },
    {
      seconds: 6.5,
      title: "The price",
      note: "State only grows, and a merge cannot enforce a rule across replicas.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => rows(d, "what a CRDT does not give you", [
        [0.4, 215, "slots stay, one per replica ever", "#ffffff", amber],
        [1.6, 265, "OR-set removes keep tombstones", "#ffffff", amber],
        [2.8, 325, "balance 100: A pays 80, B pays 80", "#ffffff", amber],
        [4.4, 375, "merged balance is -60, no veto", "#ffe3e3", red]
      ])
    }
  ]
});
