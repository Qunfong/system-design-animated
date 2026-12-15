const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {writer: {hidden: true}, reader: {hidden: true}, leader: {hidden: true}, follower: {hidden: true}};
const near = ["reader", "follower"];
const far = ["reader", "follower", "leader"];
const sell = ["writer", "leader"];

const column = (d, x, color, fill, title, rows) => {
  d.box(x, 162, 340, 36, {fill, stroke: color, text: title});
  rows.forEach((text, i) => {
    if (d.t > 0.4 + i * 0.6) d.box(x, 215 + i * 48, 340, 34, {stroke: color, text});
  });
};

Diagram.run({
  risk: {items: [
    "Strong: writes and reads slow down or fail when replicas are cut off.",
    "Eventual: users can miss their own change right after saving.",
    "Decide per operation: a balance and a like counter differ."
  ]},
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  nodes: {
    writer: {kind: "clients", at: [125, 185], caption: "Buyer", color: violet},
    reader: {kind: "clients", at: [220, 340], caption: "Reader", color: amber},
    leader: {kind: "database", at: [390, 185], caption: "Leader", color: cyan, metric: "stock 0"},
    follower: {kind: "database", at: [640, 320], caption: "Follower", color: cyan, metric: "stock 1"}
  },
  links: [["writer", "leader"], ["leader", "follower"], ["reader", "follower"]],
  monitor: {title: "READ MS", rest: 2, max: 100, alarmAbove: 50},
  steps: [
    {
      seconds: 5,
      title: "Two copies of the stock",
      note: "The last item is sold. The copy near the reader has not heard of it yet.",
      nodes: t => ({leader: {metric: t > 1.2 ? "stock 0" : "stock 1"}}),
      traffic: d => {
        d.flow(sell, [0.2], 2, {color: violet, back: green, label: "buy", backLabel: "ok"});
        d.hop(["reader", "follower"], [2.4], 1.6, {color: amber, label: "stock?"});
        if (d.t > 3.8) d.text("what may the reader see?", 640, 160, amber);
      }
    },
    {
      seconds: 5,
      title: "Strong: ask the leader",
      note: "Read goes to the leader, which confirms with a quorum. 80 ms, not 2.",
      monitor: t => lerp(2, 80, ease((t - 0.8) / 2)),
      traffic: d => {
        d.flow(far, [0.3], 3.6, {color: violet, back: green, label: "stock?", backLabel: "0"});
        if (d.t > 1.4) d.text("leader confirms with quorum", 640, 160, idle);
        if (d.t > 3.9) d.text("reader sees 0", 640, 184, green);
      }
    },
    {
      seconds: 6,
      title: "Eventual: answer nearby",
      note: "Answered in 2 ms, with 1 until replication arrives. After that with 0.",
      nodes: t => ({follower: {metric: t > 3.2 ? "stock 0" : "stock 1"}}),
      traffic: d => {
        d.flow(near, [0.2], 1.4, {color: violet, back: red, label: "stock?", backLabel: "1"});
        d.hop(["leader", "follower"], [1.8], 1.4, {color: cyan, label: "stock 0"});
        d.flow(near, [3.6], 1.4, {color: violet, back: green, label: "stock?", backLabel: "0"});
        if (d.t > 1.6) d.text("first read: 1, old", 640, 160, red);
        if (d.t > 5) d.text("later read: 0", 640, 184, green);
      }
    },
    {
      seconds: 7,
      title: "The network splits",
      note: "Strong refuses to answer. Eventual answers with the last value it has.",
      alarm: true,
      monitor: t => t < 3.4 ? lerp(2, 100, ease((t - 0.4) / 2)) : 2,
      traffic: d => {
        d.block("leader", "follower", red);
        d.flow(near, [0.2], 2.8, {color: violet, back: red, label: "stock?", backLabel: "error"});
        d.flow(near, [3.6], 1.8, {color: violet, back: amber, label: "stock?", backLabel: "1"});
        if (d.t > 3) d.text("strong: error, no answer", 640, 160, red);
        if (d.t > 5.4) d.text("eventual: answers 1, old", 640, 184, amber);
      }
    },
    {
      seconds: 6,
      title: "The price",
      note: "Strong pays in latency and availability. Eventual pays in your code.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        column(d, 215, violet, "#eeecff", "Strong", ["waits for other nodes", "errors during a network split", "a far leader is a slow request"]);
        column(d, 585, amber, "#fff3cc", "Eventual", ["users can see old values", "concurrent writes can conflict", "your code must reconcile them"]);
      }
    },
    {
      seconds: 6,
      title: "How to choose",
      note: "Decide per piece of data, not per system.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        column(d, 215, violet, "#eeecff", "Choose strong when", ["old data costs money or safety", "balances, the last item", "a uniqueness rule must hold"]);
        column(d, 585, amber, "#fff3cc", "Choose eventual when", ["a short delay is harmless", "likes, search results", "staying available matters more"]);
      }
    }
  ]
});
