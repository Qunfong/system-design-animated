const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, orchestrator: {hidden: true}, payments: {hidden: true}, inventory: {hidden: true}};
const order = ["clients", "orchestrator"];
const pay = ["orchestrator", "payments"];
const stock = ["orchestrator", "inventory"];

const log = (d, rows) => {
  d.text("saga log for order 42", 400, 160, idle);
  rows.forEach(([at, text, fill, stroke], i) => {
    if (d.t > at) d.box(400, 193 + i * 40, 440, 32, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Others see the half-finished state, such as stock reserved for no order.",
    "A compensation can fail too: it must be retried and safe to repeat.",
    "Some steps cannot be undone, such as a sent email: put them last."
  ]},
  nodes: {
    clients: {kind: "clients", at: [140, 308], caption: "Clients", color: violet, metric: "order 42"},
    orchestrator: {kind: "service", at: [390, 256], caption: "Orders", color: green, metric: ""},
    payments: {kind: "service", at: [650, 174], caption: "Payments", color: cyan, metric: "own database", scale: 0.85},
    inventory: {kind: "service", at: [650, 322], caption: "Inventory", color: cyan, metric: "own database", scale: 0.85}
  },
  links: [["clients", "orchestrator"], ["orchestrator", "payments"], ["orchestrator", "inventory"]],
  monitor: {title: "LEAKED HOLDS", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 6,
      title: "One order, two services",
      note: "Each service has its own database: first reserve, then charge.",
      traffic: d => {
        d.hop(order, [0.2], 0.9, {color: violet, label: "order"});
        d.flow(stock, [1.1], 1.8, {color: violet, back: green, label: "reserve", backLabel: "ok"});
        d.flow(pay, [3], 1.8, {color: violet, back: green, label: "charge", backLabel: "ok"});
        d.hop(["orchestrator", "clients"], [4.9], 0.9, {color: green, label: "placed"});
      }
    },
    {
      seconds: 6,
      title: "Stuck halfway",
      note: "The card is declined, but the item stays reserved.",
      alarm: true,
      monitor: t => t > 3.6 ? 1 : 0,
      nodes: t => ({inventory: t > 2 ? {color: red, metric: "still reserved"} : {}, payments: t > 3 ? {color: amber, metric: "declined"} : {}}),
      traffic: d => {
        d.flow(stock, [0.3], 1.8, {color: violet, back: green, label: "reserve", backLabel: "ok"});
        d.flow(pay, [2.2], 1.8, {color: violet, back: red, label: "charge", backLabel: "declined"});
        d.hop(["orchestrator", "clients"], [4.2], 1, {color: red, label: "failed"});
      }
    },
    {
      seconds: 5.5,
      title: "Give each step an undo",
      note: "No transaction spans both, so every step gets a compensating action.",
      links: [],
      monitor: () => 1,
      nodes: () => gone,
      traffic: d => {
        d.text("do", 230, 170, violet);
        d.text("undo", 570, 170, amber);
        [["reserve stock", "release stock"], ["charge card", "refund card"], ["send email", "cannot undo: last"]].forEach(([forward, back], i) => {
          if (d.t > i) d.box(230, 215 + i * 56, 240, 38, {stroke: violet, text: forward});
          if (d.t > i + 0.4) {
            d.line(352, 215 + i * 56, 448, 215 + i * 56, "#c9cee3", 3);
            d.box(570, 215 + i * 56, 240, 38, {stroke: i < 2 ? amber : red, text: back});
          }
        });
      }
    },
    {
      seconds: 6,
      title: "Compensate",
      note: "The orchestrator records each step and undoes the finished ones.",
      monitor: t => t > 4 ? 0 : 1,
      nodes: t => ({orchestrator: {metric: "orchestrator"}, payments: {color: amber, metric: "declined"}, inventory: t > 4 ? {metric: "released"} : {color: amber, metric: "reserved"}}),
      traffic: d => {
        d.flow(pay, [0.3], 1.8, {color: violet, back: red, label: "charge", backLabel: "declined"});
        d.flow(stock, [2.4], 2.4, {color: amber, back: green, label: "release", backLabel: "ok"});
      }
    },
    {
      seconds: 6,
      title: "It survives a crash",
      note: "After a restart, the log says where to continue.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => log(d, [
        [0.4, "reserve stock: done", "#d9f7ea", green],
        [1.4, "charge card: declined", "#fde3e8", red],
        [2.4, "orchestrator crashes and restarts", "#eef0f7", idle],
        [3.6, "release stock: done", "#d9f7ea", green],
        [4.6, "order 42: cancelled", "#ffffff", green]
      ])
    }
  ]
});
