const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, orders: {hidden: true}, database: {hidden: true}, broker: {hidden: true}};
const toService = ["clients", "orders"];
const toDb = ["orders", "database"];
const toBroker = ["orders", "broker"];
const relay = ["database", "orders", "broker"];

const tables = (d, sent) => {
  d.text("one transaction", 250, 160, green);
  d.box(250, 215, 300, 40, {stroke: green, text: "orders: 42, €10"});
  if (d.t > 0.8) d.box(250, 265, 300, 40, {fill: sent ? "#eef0f7" : "#fff3cc", stroke: amber, text: sent ? "outbox: 42, sent" : "outbox: 42, to send"});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "The relay can send, then crash before marking: consumers see it twice.",
    "A stopped relay is silent: alert on the age of the oldest unsent row.",
    "The outbox table grows: delete or archive sent rows."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "placing orders"},
    orders: {kind: "service", at: [400, 256], caption: "Order service", color: green, metric: "dual write"},
    database: {kind: "database", at: [650, 174], caption: "Database", color: cyan, metric: "orders", scale: 0.85},
    broker: {kind: "queue", at: [650, 322], caption: "Broker", color: cyan, metric: "events", fill: 0.3, scale: 0.85}
  },
  links: [["clients", "orders"], ["orders", "database"], ["orders", "broker"]],
  monitor: {title: "LOST EVENTS", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 5,
      title: "Save and publish",
      note: "The service writes the order, then tells the others with an event.",
      traffic: d => {
        d.hop(toService, [0.2], 0.9, {color: violet, label: "order 42"});
        d.flow(toDb, [1.1], 1.6, {color: violet, back: green, label: "insert", backLabel: "ok"});
        d.hop(toBroker, [2.8], 1.2, {color: amber, label: "event"});
      }
    },
    {
      seconds: 5,
      title: "Crash in between",
      note: "The order is saved, then the process dies before publishing.",
      alarm: true,
      monitor: t => t > 2.6 ? 1 : 0,
      nodes: t => ({orders: t > 2.4 ? {color: red, metric: "crashed", shake: true} : {}, broker: t > 2.4 ? {color: red, metric: "nothing arrived", fill: 0} : {}, database: {metric: "order 42 saved"}}),
      traffic: d => {
        d.hop(toService, [0.2], 0.9, {color: violet, label: "order 42"});
        d.flow(toDb, [1.1], 1.3, {color: violet, back: green, label: "insert", backLabel: "ok"});
      }
    },
    {
      seconds: 6,
      title: "Write an outbox row",
      note: "Store the event as a row, in the same transaction as the order.",
      links: [],
      monitor: () => 1,
      nodes: () => gone,
      traffic: d => {
        tables(d, false);
        if (d.t > 2) d.box(610, 240, 190, 40, {stroke: green, text: "commit: both"});
        if (d.t > 3.2) d.box(610, 290, 190, 40, {stroke: red, text: "crash: neither"});
        if (d.t > 4.2) d.text("never one without the other", 400, 370, green);
      }
    },
    {
      seconds: 6,
      title: "A relay publishes",
      note: "A separate process reads unsent rows and sends them until it succeeds.",
      monitor: () => 0,
      nodes: () => ({orders: {metric: "relay"}, database: {metric: "outbox: 1 row"}, broker: {fill: 0.3}}),
      traffic: d => {
        d.hop(relay, [0.3], 2.2, {color: amber, label: "event 42"});
        d.flow(toDb, [3], 2, {color: green, back: green, label: "mark sent"});
      }
    },
    {
      seconds: 5.5,
      title: "Sent twice",
      note: "The relay crashes before marking the row, so it sends again.",
      alarm: true,
      monitor: () => 0,
      nodes: t => ({orders: t > 2 && t < 3 ? {color: red, metric: "relay crashed", shake: true} : {metric: "relay"}, broker: {color: amber, metric: t > 4.6 ? "42 twice" : "events", fill: t > 4.6 ? 0.6 : 0.3}}),
      traffic: d => {
        d.hop(relay, [0.2], 1.8, {color: amber, label: "event 42"});
        d.hop(relay, [3], 1.8, {color: amber, label: "event 42"});
      }
    }
  ]
});
