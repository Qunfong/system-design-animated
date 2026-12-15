const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, checkout: {hidden: true}, inventory: {hidden: true}};
const buy = ["clients", "checkout", "inventory"];

const timeline = (d, events, result, good) => {
  d.text("buyer 1", 230, 160, violet);
  d.text("buyer 2", 570, 160, amber);
  d.line(400, 150, 400, 345, "#c9cee3", 2);
  events.forEach(([at, side, row, name]) => {
    if (d.t > at) d.box(side ? 570 : 230, 190 + row * 34, 280, 28, {stroke: side ? amber : violet, text: name});
  });
  const last = events[events.length - 1][0] + 0.9;
  if (d.t > last) d.box(400, 383, 360, 32, {fill: good ? "#d9f7ea" : "#fde3e8", stroke: good ? green : red, text: result});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "You must check the affected row count: 0 rows means sold out.",
    "Every buyer of one item now waits on the same row lock.",
    "Locking rows in different orders causes deadlocks: keep one order."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "last item"},
    checkout: {kind: "service", at: [400, 256], caption: "Checkout", color: green, metric: "read, then write"},
    inventory: {kind: "database", at: [650, 204], caption: "Inventory", color: cyan, metric: "stock 1"}
  },
  links: [["clients", "checkout"], ["checkout", "inventory"]],
  monitor: {title: "ITEMS OVERSOLD", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 4.5,
      title: "One buyer",
      note: "The service reads the stock, then writes the new value.",
      nodes: t => ({inventory: t > 3.6 ? {metric: "stock 0"} : {}}),
      traffic: d => {
        d.flow(["checkout", "inventory"], [0.4], 1.6, {color: violet, back: green, label: "read", backLabel: "1"});
        d.hop(["checkout", "inventory"], [2.4], 1.2, {color: violet, label: "write 0"});
      }
    },
    {
      seconds: 6,
      title: "Two at the same moment",
      note: "Both read 1 before either of them writes.",
      alarm: true,
      links: [],
      monitor: t => t > 4.4 ? 1 : 0,
      nodes: () => gone,
      traffic: d => timeline(d, [
        [0.4, 0, 0, "SELECT stock → 1"],
        [1.2, 1, 1, "SELECT stock → 1"],
        [2.2, 0, 2, "UPDATE stock = 0"],
        [3, 1, 3, "UPDATE stock = 0"],
        [3.8, 0, 4, "confirm order"]
      ], "2 orders for 1 item", false)
    },
    {
      seconds: 4,
      title: "Sold twice",
      note: "Two customers paid for one item.",
      alarm: true,
      monitor: () => 1,
      nodes: () => ({inventory: {color: red, metric: "stock 0, 2 sold", shake: true}}),
      traffic: d => d.flow(["clients", "checkout"], [0.3, 1], 1.8, {color: violet, back: red, label: "buy", backLabel: "sold"})
    },
    {
      seconds: 6,
      title: "Check while writing",
      note: "update stock set n = n - 1 where id = 7 and n > 0",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => timeline(d, [
        [0.4, 0, 0, "UPDATE ... locks row"],
        [1.2, 1, 1, "UPDATE ... waits"],
        [2.2, 0, 2, "1 row changed, commit"],
        [3.2, 1, 3, "0 rows changed"],
        [4, 1, 4, "answer: sold out"]
      ], "1 order for 1 item", true)
    },
    {
      seconds: 5,
      title: "Hot row",
      note: "A flash sale makes every buyer queue for the same row lock.",
      alarm: true,
      nodes: () => ({inventory: {color: amber, metric: "row locked"}, checkout: {color: amber, metric: "waiting"}}),
      traffic: d => [0.2, 0.8, 1.4, 2, 2.6].forEach(delay => {
        if (d.t > delay) d.trip(buy, Math.min(0.5, (d.t - delay) / 1.8), {color: amber, label: "buy"});
      })
    }
  ]
});
