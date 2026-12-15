const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {client: {hidden: true}, a: {hidden: true}, b: {hidden: true}, store: {hidden: true}};
const viaA = ["client", "a", "store"];
const viaB = ["client", "b", "store"];
const white = "#ffffff";
const okFill = "#d9f7ea";

const lamport = d => {
  d.text("each server keeps one counter c", 400, 150, idle);
  if (d.t > 0.4) d.box(190, 205, 200, 38, {fill: white, stroke: violet, text: "A write Ann c=1"});
  if (d.t > 1.4) {
    d.line(190, 224, 400, 311, amber, 3);
    d.text("message carries c=1", 330, 250, amber);
  }
  if (d.t > 2) d.box(400, 330, 230, 38, {fill: white, stroke: cyan, text: "B recv max(0,1)+1=2"});
  if (d.t > 3) {
    d.line(515, 330, 560, 330, cyan, 3);
    d.box(650, 330, 180, 38, {fill: okFill, stroke: green, text: "B write Anna c=3"});
  }
  if (d.t > 3.8) d.text("3 > 1: Anna is ordered after Ann", 400, 395, green);
};

const vectors = d => {
  d.text("a vector: one counter per server", 400, 150, idle);
  if (d.t > 0.4) d.box(190, 205, 220, 38, {fill: white, stroke: violet, text: "Ann  [A:1 B:0]"});
  if (d.t > 1) d.box(190, 330, 220, 38, {fill: white, stroke: cyan, text: "Anna [A:0 B:1]"});
  if (d.t > 2.2) {
    d.line(300, 205, 430, 258, amber, 3);
    d.line(300, 330, 430, 272, amber, 3);
    d.box(570, 265, 270, 38, {fill: white, stroke: amber, text: "neither is <= the other"});
  }
  if (d.t > 3) d.text("concurrent", 570, 232, amber);
  if (d.t > 3.6) d.box(570, 345, 270, 38, {fill: okFill, stroke: green, text: "merged [A:1 B:1]"});
  if (d.t > 4.4) d.text("[1,1] is after both", 570, 388, green);
};

const price = d => {
  d.text("the store keeps both versions", 400, 150, idle);
  d.box(400, 195, 300, 38, {fill: white, stroke: amber, text: "Ann  [A:1 B:0]"});
  d.box(400, 245, 300, 38, {fill: white, stroke: amber, text: "Anna [A:0 B:1]"});
  if (d.t > 1.2) d.box(400, 305, 440, 38, {fill: white, stroke: red, text: "your merge rule must pick one"});
  if (d.t > 2.6) d.box(400, 375, 480, 38, {fill: white, stroke: red, text: "1000 writers = 1000 counters per value"});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A vector holds one counter per writer, so it grows with the number of writers.",
    "Concurrent writes are only detected: a merge rule must still choose the result.",
    "NTP keeps clocks close, not equal: a stamp never proves which write came first."
  ]},
  nodes: {
    client: {kind: "clients", at: [110, 300], caption: "Client", color: violet},
    a: {kind: "service", at: [350, 160], caption: "Server A", color: green, metric: "clock +200 ms"},
    b: {kind: "service", at: [350, 320], caption: "Server B", color: green, metric: "clock +0 ms"},
    store: {kind: "database", at: [650, 250], caption: "Store", color: cyan, metric: "name empty"}
  },
  links: [["client", "a"], ["client", "b"], ["a", "store"], ["b", "store"]],
  monitor: {title: "LOST UPDATES", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 5,
      title: "Two servers, two clocks",
      note: "Server A runs 200 ms ahead of B. Each server stamps writes with its own clock.",
      nodes: t => ({store: t > 3.2 ? {metric: "Ann t=200"} : {}}),
      traffic: d => d.flow(viaA, [0.3], 3.4, {color: violet, back: green, label: "Ann", backLabel: "ok"})
    },
    {
      seconds: 6,
      title: "Last write wins",
      note: "Anna was written 100 ms later, but her stamp is lower. The store drops her.",
      alarm: true,
      monitor: t => t > 2.6 ? 1 : 0,
      nodes: t => ({
        a: {metric: "stamp t=200"},
        b: {metric: "stamp t=100"},
        store: t > 2.6 ? {color: red, metric: "Ann t=200"} : {metric: "Ann t=200"}
      }),
      traffic: d => {
        d.flow(viaB, [0.3], 3.4, {color: amber, back: red, label: "Anna t=100", backLabel: "ok?"});
        if (d.t > 2.6) d.text("older stamp, dropped", 650, 165, red);
      }
    },
    {
      seconds: 6.5,
      title: "Lamport counter",
      note: "Each message carries a counter. The receiver takes the max, plus one.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: lamport
    },
    {
      seconds: 7,
      title: "Vector clocks",
      note: "Compare two vectors: one before the other, or concurrent. Both are visible.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: vectors
    },
    {
      seconds: 7,
      title: "The price",
      note: "Concurrent writes are kept as two versions, and the vector grows with writers.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: price
    }
  ]
});
