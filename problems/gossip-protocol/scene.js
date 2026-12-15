const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const members = ["n1", "n2", "n3", "n4"];
const hideAll = Object.fromEntries(["checker", ...members].map(name => [name, {hidden: true}]));
const noChecker = {checker: {hidden: true}};
const mesh = [["n1", "n2"], ["n1", "n3"], ["n1", "n4"], ["n2", "n3"], ["n2", "n4"], ["n3", "n4"]];
const white = "#ffffff";
const greenFill = "#d9f7ea";
const amberFill = "#fff1d6";
const redFill = "#fde2e2";

const rows = (d, x, values, from, fills) => {
  values.forEach(([name, count], i) => {
    if (d.t > from + i * 0.25) d.box(x, 200 + i * 45, 220, 36, {fill: fills[i] ?? white, stroke: fills[i] ? green : idle, text: `${name} | ${count}`});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "A slow node or a lossy link looks like a dead node: suspect first, let it answer.",
    "News spreads in about log n rounds, so two nodes can disagree for a while.",
    "Gossip carries node metadata with every message, so keep it small."
  ]},
  nodes: {
    checker: {kind: "service", at: [400, 160], caption: "Checker", color: violet, metric: "n beats / round"},
    n1: {kind: "database", at: [130, 300], caption: "Node 1", color: cyan, metric: ""},
    n2: {kind: "database", at: [270, 200], caption: "Node 2", color: cyan, metric: ""},
    n3: {kind: "database", at: [530, 200], caption: "Node 3", color: cyan, metric: ""},
    n4: {kind: "database", at: [670, 300], caption: "Node 4", color: cyan, metric: ""}
  },
  links: members.map(name => ["checker", name]),
  monitor: {title: "MESSAGES / ROUND", rest: 0, max: 1000000, alarmAbove: 5000},
  steps: [
    {
      seconds: 5.5,
      title: "One checker for all",
      note: "1,000 heartbeats hit one box. If it dies, nobody knows who is alive.",
      alarm: true,
      monitor: () => 1000,
      nodes: t => t > 4 ? {
        checker: {color: red, metric: "down", shake: true},
        n1: {metric: "blind"}, n2: {metric: "blind"}, n3: {metric: "blind"}, n4: {metric: "blind"}
      } : {},
      traffic: d => {
        members.forEach((name, i) => {
          d.hop([name, "checker"], [0.3 + i * 0.3, 1.7 + i * 0.3], 1.4, {color: cyan, label: "beat"});
        });
        if (d.t < 4) d.text("1,000 nodes beat into one box", 400, 350, idle);
        else d.text("box down: nobody knows who is alive", 400, 350, red);
      }
    },
    {
      seconds: 5.5,
      title: "Everyone tells everyone",
      note: "No central box, but n x (n-1) messages every round: 999,000 for 1,000 nodes.",
      alarm: true,
      links: mesh,
      monitor: t => t > 1.5 ? 999000 : 1000,
      nodes: () => ({
        ...noChecker,
        n1: {metric: "999 peers"}, n2: {metric: "999 peers"}, n3: {metric: "999 peers"}, n4: {metric: "999 peers"}
      }),
      traffic: d => {
        mesh.forEach(([a, b], i) => {
          d.hop([a, b], [0.4 + i * 0.1, 2.8 + i * 0.1], 1.6, {color: amber});
          d.hop([b, a], [0.5 + i * 0.1, 2.9 + i * 0.1], 1.6, {color: amber});
        });
        d.text("1,000 nodes x 999 = 999,000 messages per round", 400, 150, d.t > 2 ? red : idle);
      }
    },
    {
      seconds: 6,
      title: "Tell a few random peers",
      note: "Each round, a node tells a few peers. News reaches all in about log n rounds.",
      links: [["n1", "n2"], ["n1", "n4"], ["n2", "n3"]],
      monitor: () => 3000,
      nodes: t => {
        const known = {n1: true, n2: t > 2, n3: t > 4.2, n4: t > 4.2};
        return {
          ...noChecker,
          ...Object.fromEntries(members.map(name => [name, known[name] ? {color: green, metric: "knows"} : {metric: "unaware"}]))
        };
      },
      traffic: d => {
        d.hop(["n1", "n2"], [0.6], 1.4, {color: green, label: "news"});
        d.hop(["n1", "n4"], [2.8], 1.4, {color: green, label: "news"});
        d.hop(["n2", "n3"], [2.8], 1.4, {color: green, label: "news"});
        if (d.t > 2.8) d.text("round 2: both informed nodes tell one peer", 400, 150, idle);
        else if (d.t > 0.6) d.text("round 1: n1 tells one peer", 400, 150, idle);
        if (d.t > 4.8) d.text("all 4 informed. For n nodes: about log n rounds", 400, 350, green);
      }
    },
    {
      seconds: 6.5,
      title: "Heartbeat counters",
      note: "Each node keeps a table of counters. Merge by taking the higher number.",
      links: [],
      monitor: () => 3000,
      nodes: () => hideAll,
      traffic: d => {
        d.text("table at n2", 150, 160, idle);
        d.text("table received from n1", 400, 160, idle);
        d.text("merged: higher wins", 650, 160, idle);
        rows(d, 150, [["n1", 41], ["n2", 40], ["n3", 38], ["n4", 17]], 0.3, []);
        rows(d, 400, [["n1", 42], ["n2", 39], ["n3", 41], ["n4", 17]], 1.4, []);
        if (d.t > 2.8) {
          rows(d, 650, [["n1", 42], ["n2", 40], ["n3", 41], ["n4", 17]], 2.8, [greenFill, null, greenFill, null]);
        }
        if (d.t > 4.6) d.box(400, 385, 440, 36, {fill: amberFill, stroke: amber, text: "n4 stuck at 17 for long: suspect"});
      }
    },
    {
      seconds: 6.5,
      title: "Ask others before judging",
      note: "No ack? Ask other nodes to probe n4. A lossy link alone does not kill it.",
      links: [["n1", "n4"], ["n1", "n2"], ["n2", "n4"]],
      monitor: () => 3000,
      nodes: t => ({
        checker: {hidden: true},
        n3: {hidden: true},
        n2: {metric: "helper"},
        n4: {color: amber, metric: "slow, alive"},
        n1: t > 6 ? {color: green, metric: "n4 is alive"} : {metric: t > 1.6 ? "no ack" : "ping n4"}
      }),
      traffic: d => {
        d.hop(["n1", "n4"], [0.4], 1.4, {color: violet, label: "ping"});
        if (d.t > 1.4 && d.t < 2.8) {
          d.block("n1", "n4", red);
          d.text("no ack in time", 400, 345, red);
        }
        d.flow(["n1", "n2", "n4"], [2.8], 3.2, {color: amber, back: green, label: "ping n4 for me", backLabel: "ack"});
      }
    },
    {
      seconds: 6.5,
      title: "Suspect, then dead",
      note: "n4 may refute. Price: dead is declared later, and views differ for a while.",
      links: [],
      monitor: () => 3000,
      nodes: () => hideAll,
      traffic: d => {
        if (d.t > 0.4) d.box(160, 185, 170, 40, {fill: greenFill, stroke: green, text: "alive (inc 1)"});
        if (d.t > 1.4) {
          d.line(245, 185, 305, 185, idle, 2);
          d.box(400, 185, 190, 40, {fill: amberFill, stroke: amber, text: "suspect (inc 1)"});
        }
        if (d.t > 2.6) {
          d.line(380, 205, 250, 265, idle, 2);
          d.box(250, 285, 230, 40, {fill: greenFill, stroke: green, text: "alive (inc 2) wins"});
          d.text("n4 hears the rumor, raises its number", 250, 330, idle);
        }
        if (d.t > 3.6) {
          d.line(420, 205, 560, 265, idle, 2);
          d.box(560, 285, 170, 40, {fill: redFill, stroke: red, text: "no answer: dead"});
          d.text("no refutation in time", 560, 330, idle);
        }
        if (d.t > 5) d.box(400, 385, 440, 36, {fill: white, stroke: amber, text: "e.g. 1 s probe + 5 s timeout: dead after 6 s"});
      }
    }
  ]
});
