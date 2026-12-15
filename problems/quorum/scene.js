const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const part = (d, from, to) => (d.t - from) / (to - from);
const toA = ["clients", "a"];
const toB = ["clients", "b"];
const toC = ["clients", "c"];
const onlyA = {b: {hidden: true}, c: {hidden: true}};
const looks = {
  new: {fill: "#d9f7ea", stroke: green},
  old: {fill: "#fff3cc", stroke: amber}
};
const copy = (name, version, color) => ({caption: `${name}: ${version}`, color});

const overlap = d => {
  d.text("N=3, W=2, R=2: 2 + 2 > 3", 400, 150, idle);
  d.text("write set: A and B (C was down)", 400, 178, idle);
  const readSets = [["A", "B"], ["A", "C"], ["B", "C"]];
  const holds = {A: "v2", B: "v2", C: "v1"};
  readSets.forEach((set, row) => {
    const y = 220 + row * 62;
    if (d.t < 0.4 + row * 1.2) return;
    d.box(110, y, 130, 34, {text: `read ${set.join("+")}`});
    ["A", "B", "C"].forEach((name, column) => {
      const picked = set.includes(name);
      d.box(280 + column * 85, y, 70, 38, {...(holds[name] === "v2" ? looks.new : looks.old), stroke: picked ? violet : holds[name] === "v2" ? green : amber, text: `${name} ${holds[name]}`});
    });
    if (d.t > 1.2 + row * 1.2) {
      const shared = set.filter(name => holds[name] === "v2");
      d.box(600, y, 190, 38, {...looks.new, text: `${shared.join("+")} has v2`});
    }
  });
  if (d.t > 4.8) d.text("every read set contains a node with v2", 400, 405, green);
};

const delay = {A: 20, B: 90, C: 250};

const waiting = d => {
  const elapsed = Math.max(0, (d.t - 0.4) * 50);
  d.text("time until each replica answers the write, ms", 400, 160, idle);
  Object.entries(delay).forEach(([name, value], row) => {
    const y = 210 + row * 55;
    const length = Math.min(elapsed, value) * 2;
    d.box(90, y, 60, 34, {text: name});
    if (length > 6) d.box(150 + length / 2, y, length, 30, {...(name === "C" ? looks.old : looks.new)});
    if (elapsed >= value) d.text(`${value} ms`, 150 + length + 38, y, idle);
  });
  if (elapsed >= delay.B) {
    d.line(330, 185, 330, 365, green, 3);
    d.text("W=2: ok at 90 ms", 330, 385, green);
  }
  if (elapsed >= delay.C) {
    d.line(650, 185, 650, 365, red, 3);
    d.text("W=3: 250 ms", 650, 385, red);
  }
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 2,
  route: true,
  risk: {items: [
    "Each operation waits for the W-th or R-th fastest node, and fails if fewer are up.",
    "A sloppy quorum accepts writes on other nodes when home nodes are down: no overlap guarantee.",
    "Concurrent writes can both succeed: you still need versions and conflict resolution."
  ]},
  nodes: {
    clients: {kind: "clients", at: [140, 262], caption: "Client", color: violet, metric: ""},
    a: {kind: "database", at: [580, 175], caption: "A: v1", color: cyan, scale: 0.72},
    b: {kind: "database", at: [580, 265], caption: "B: v1", color: cyan, scale: 0.72},
    c: {kind: "database", at: [580, 355], caption: "C: v1", color: cyan, scale: 0.72}
  },
  links: [["clients", "a"], ["clients", "b"], ["clients", "c"]],
  monitor: {title: "STALE READS", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 5.5,
      title: "One copy, one failure",
      note: "With one copy, a failed node means no reads and no writes.",
      alarm: true,
      links: [toA],
      nodes: t => ({...onlyA, a: t > 3 ? copy("A", "down", red) : t > 2.5 ? copy("A", "v2", green) : copy("A", "v1", cyan)}),
      traffic: d => {
        d.trip(toA, part(d, 0.3, 2.5), {color: violet, back: green, label: "x=v2", backLabel: "ack"});
        if (d.t > 3.2) d.trip(toA, Math.min(0.5, part(d, 3.2, 5.2)), {color: violet, label: "read x"});
        if (d.t > 4.4) d.text("no answer", 360, 190, red);
      }
    },
    {
      seconds: 6,
      title: "Write to 2 of 3",
      note: "Two of three copies acknowledge, so the write succeeds while C is down.",
      nodes: t => ({
        clients: {metric: "N=3 W=2"},
        a: t > 2.5 ? copy("A", "v2", green) : copy("A", "v1", cyan),
        b: t > 2.5 ? copy("B", "v2", green) : copy("B", "v1", cyan),
        c: copy("C", "down", red)
      }),
      traffic: d => {
        d.trip(toA, part(d, 0.3, 2.7), {color: violet, back: green, label: "x=v2", backLabel: "ack"});
        d.trip(toB, part(d, 0.3, 2.7), {color: violet, back: green, label: "x=v2", backLabel: "ack"});
        if (d.t < 4.4) d.trip(toC, Math.min(0.4, part(d, 0.3, 2.7)), {color: red, label: "x=v2"});
        if (d.t > 2.9) d.text("2 acks = W: write ok", 330, 160, green);
      }
    },
    {
      seconds: 6,
      title: "Read from 2 of 3",
      note: "C is back with old data, yet any 2 nodes include a v2 copy: newest wins.",
      monitor: () => 0,
      nodes: () => ({
        clients: {metric: "N=3 R=2"},
        a: copy("A", "v2", green),
        b: copy("B", "v2", green),
        c: copy("C", "v1", amber)
      }),
      traffic: d => {
        d.trip(toB, part(d, 0.3, 2.8), {color: violet, back: green, label: "read x", backLabel: "v2"});
        d.trip(toC, part(d, 0.3, 2.8), {color: violet, back: amber, label: "read x", backLabel: "v1"});
        if (d.t > 3.2) d.text("newest version wins: v2", 330, 160, green);
      }
    },
    {
      seconds: 6.5,
      title: "Why R + W > N works",
      note: "With N=3, a write set of 2 and a read set of 2 always share a node.",
      links: [],
      nodes: () => ({clients: {hidden: true}, a: {hidden: true}, b: {hidden: true}, c: {hidden: true}}),
      traffic: overlap
    },
    {
      seconds: 6,
      title: "R=1 can miss the write",
      note: "With R=1 the answer depends on who replies: C still has v1, with no error.",
      alarm: true,
      monitor: t => t > 2.8 ? 1 : 0,
      nodes: t => ({
        clients: {metric: "N=3 R=1"},
        a: copy("A", "v2", green),
        b: copy("B", "v2", green),
        c: t > 2.8 ? copy("C", "v1", red) : copy("C", "v1", amber)
      }),
      traffic: d => {
        d.trip(toC, part(d, 0.3, 2.8), {color: violet, back: red, label: "read x", backLabel: "v1"});
        if (d.t > 3) d.text("R + W = 3, not above N=3", 330, 160, red);
        d.trip(toA, part(d, 3.4, 5.6), {color: violet, back: green, label: "read x", backLabel: "v2"});
      }
    },
    {
      seconds: 6.5,
      title: "Write waits for W acks",
      note: "A write is as slow as its W-th fastest node. W=3 would wait for the slowest.",
      links: [],
      monitor: () => 0,
      nodes: () => ({clients: {hidden: true}, a: {hidden: true}, b: {hidden: true}, c: {hidden: true}}),
      traffic: waiting
    }
  ]
});
