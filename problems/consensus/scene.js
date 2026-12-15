const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const part = (d, from, to) => (d.t - from) / (to - from);
const toLeader = ["clients", "n1"];
const gone = {clients: {hidden: true}, n1: {hidden: true}, n2: {hidden: true}, n3: {hidden: true}};
const write = {color: violet, back: green, label: "x=1", backLabel: "ok"};
const replicate = {color: violet, back: green, label: "x=1", backLabel: "ack"};
const after = [["clients", "n3"], ["n3", "n2"]];
const columns = [240, 335, 430, 525, 620];
const values = ["a=4", "b=7", "a=9", "c=1", "x=1"];
const logRows = [{y: 200, name: "n1 leader"}, {y: 265, name: "n2 slow"}, {y: 330, name: "n3"}];

const cell = (d, column, row, state) => {
  const look = {
    committed: {fill: "#d9f7ea", stroke: green, text: values[column]},
    pending: {fill: "#fff3cc", stroke: amber, text: values[column]},
    missing: {fill: "#f7f8fc", stroke: "#c9cee3", text: "-"}
  }[state];
  d.box(columns[column], logRows[row].y, 86, 34, look);
};

const logs = d => {
  const onThird = d.t > 2.6;
  columns.forEach((x, i) => d.text(`${i + 1}`, x, 160, idle));
  d.text("index", 110, 160, idle);
  logRows.forEach(({y, name}) => d.box(110, y, 130, 34, {text: name}));
  [0, 1, 2, 3].forEach(i => {
    cell(d, i, 0, "committed");
    cell(d, i, 2, "committed");
    cell(d, i, 1, i < 2 || (i === 2 && d.t > 4.6) ? "committed" : "missing");
  });
  cell(d, 4, 0, d.t < 0.8 ? "missing" : onThird ? "committed" : "pending");
  cell(d, 4, 2, onThird ? "committed" : "missing");
  cell(d, 4, 1, "missing");
  const edge = onThird ? 668 : 573;
  d.line(edge, 176, edge, 354, green, 3);
  d.text("committed up to here", edge - 85, 382, green);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Every write waits for a network round trip and a disk sync.",
    "A 3 node cluster stops writing when 2 nodes are lost.",
    "A cut off old leader can serve stale reads unless it confirms it still leads."
  ]},
  nodes: {
    clients: {kind: "clients", at: [110, 322], caption: "Client", color: violet, metric: ""},
    n1: {kind: "database", at: [360, 182], caption: "Node 1", color: green, metric: "leader"},
    n2: {kind: "database", at: [660, 222], caption: "Node 2", color: cyan, metric: "follower"},
    n3: {kind: "database", at: [500, 320], caption: "Node 3", color: cyan, metric: "follower"}
  },
  links: [["clients", "n1"], ["n1", "n2"], ["n1", "n3"]],
  monitor: {title: "LOST WRITES", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 4,
      title: "One node",
      note: "It holds the data. When it dies, reads and writes stop.",
      links: [toLeader],
      nodes: () => ({n1: {metric: ""}, n2: {hidden: true}, n3: {hidden: true}}),
      traffic: d => d.trip(toLeader, part(d, 0.4, 3.4), write)
    },
    {
      seconds: 5.5,
      title: "Copy it later",
      note: "The leader says ok first, dies before copying, and x=1 is gone.",
      alarm: true,
      monitor: t => t > 3 ? 1 : 0,
      nodes: t => ({
        n1: t > 3 ? {color: red, metric: "crashed"} : {metric: t > 1.3 ? "leader, x=1" : "leader"},
        n2: {metric: t > 3 ? "no x=1" : "follower"},
        n3: {metric: t > 3 ? "no x=1" : "follower"}
      }),
      traffic: d => d.trip(toLeader, part(d, 0.4, 2.8), write)
    },
    {
      seconds: 6.5,
      title: "Wait for a majority",
      note: "Ok to the client only when 2 of 3 nodes have the entry on disk.",
      nodes: t => ({
        n1: {metric: t > 3.8 ? "committed" : "leader"},
        n3: {metric: t > 2.6 ? "has x=1" : "follower"},
        n2: {color: amber, metric: "slow"}
      }),
      traffic: d => {
        d.trip(toLeader, Math.min(0.5, part(d, 0.2, 2.6)), write);
        d.trip(["n1", "n3"], part(d, 1.5, 3.9), replicate);
        d.trip(["n1", "n2"], Math.min(0.42, part(d, 1.5, 6.5)), replicate);
        if (d.t > 3.9) d.trip(toLeader, 0.5 + part(d, 3.9, 5.1) / 2, write);
      }
    },
    {
      seconds: 6.5,
      title: "Inside: a replicated log",
      note: "Entries keep one order. An entry on a majority is committed.",
      links: [],
      nodes: () => gone,
      traffic: logs
    },
    {
      seconds: 6.5,
      title: "The leader dies",
      note: "Node 3 has every committed entry, so it wins the vote. Nothing is lost.",
      links: after,
      nodes: t => ({
        n1: {color: red, metric: "crashed"},
        n3: {color: t > 2.2 ? green : amber, metric: t > 2.2 ? "leader, term 2" : "candidate"},
        n2: {metric: t > 5 ? "caught up" : "behind"}
      }),
      traffic: d => {
        d.trip(["n3", "n2"], part(d, 0.4, 2.2), {color: amber, back: green, label: "vote?", backLabel: "yes"});
        d.trip(["clients", "n3"], Math.min(0.5, part(d, 2.4, 4)), {...write, label: "y=2"});
        d.trip(["n3", "n2"], part(d, 3.2, 5), {...replicate, label: "x=1, y=2"});
        if (d.t > 5) d.trip(["clients", "n3"], 0.5 + part(d, 5, 6.2) / 2, write);
      }
    },
    {
      seconds: 5.5,
      title: "Two of three are down",
      note: "No majority, so no commit: the cluster refuses writes rather than fork.",
      alarm: true,
      links: after,
      nodes: t => ({
        n1: {color: red, metric: "crashed"},
        n2: {color: red, metric: "crashed"},
        n3: {color: amber, metric: t > 3 ? "no majority" : "leader, term 2"}
      }),
      traffic: d => {
        d.trip(["clients", "n3"], part(d, 0.4, 4.6), {color: violet, back: red, label: "z=3", backLabel: "timeout"});
        d.trip(["n3", "n2"], Math.min(0.45, part(d, 1.6, 4)), {...replicate, color: amber, label: "z=3"});
      }
    }
  ]
});
