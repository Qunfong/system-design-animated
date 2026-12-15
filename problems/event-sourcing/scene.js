const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, service: {hidden: true}, database: {hidden: true}};
const call = ["clients", "service", "database"];
const events = ["1  AccountOpened", "2  Deposited €100", "3  Withdrew  €30", "4  Withdrew  €20"];
const totals = ["€0", "€100", "€70", "€50"];
const soft = "#687089";

const stream = (d, count, x, active) => {
  d.text("stream: account-7, append only", x, 160, soft);
  events.slice(0, count).forEach((text, i) => d.box(x, 200 + i * 48, 260, 36, {
    fill: i === active ? "#d9f7ea" : "#ffffff",
    stroke: i === active ? green : "#c9cee3",
    text
  }));
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Events live for years: new code must still read every old shape.",
    "Personal data in an append-only log is hard to erase. Plan for it first.",
    "Queries across many accounts need a projection, and it lags."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Client", color: violet},
    service: {kind: "service", at: [400, 256], caption: "Account service", color: green},
    database: {kind: "database", at: [650, 204], caption: "Database", color: cyan, metric: "balance €100"}
  },
  links: [["clients", "service"], ["service", "database"]],
  monitor: {title: "LOST CHANGES", rest: 0, max: 4, alarmAbove: 0.5},
  steps: [
    {
      seconds: 4.5,
      title: "Store the current state",
      note: "A withdrawal updates the row: balance 100 becomes 70.",
      nodes: t => ({database: {metric: t < 2.1 ? "balance €100" : "balance €70"}}),
      traffic: d => d.trip(call, d.t / 4.2, {color: violet, back: green, label: "-€30", backLabel: "ok"})
    },
    {
      seconds: 6,
      title: "History is overwritten",
      note: "Support asks why the balance is €50. The row cannot say.",
      alarm: true,
      monitor: t => t < 1.2 ? 1 : 2,
      nodes: t => ({database: {color: t > 3 ? red : cyan, metric: t < 1.2 ? "balance €70" : "balance €50"}}),
      traffic: d => {
        d.trip(call, d.t / 2.4, {color: violet, back: green, label: "-€20", backLabel: "ok"});
        d.trip(call, (d.t - 2.7) / 3, {color: violet, back: red, label: "why?", backLabel: "€50"});
      }
    },
    {
      seconds: 5.5,
      title: "Append events",
      note: "Store each change as an immutable event. Never update or delete one.",
      links: [],
      nodes: () => gone,
      traffic: d => stream(d, Math.min(4, Math.floor(d.t / 0.9) + 1), 400, Math.min(3, Math.floor(d.t / 0.9)))
    },
    {
      seconds: 5.5,
      title: "Replay to get state",
      note: "Apply the events in order. You get the balance and the reason for it.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        const current = Math.min(3, Math.floor(d.t));
        stream(d, 4, 250, current);
        d.text("balance after", 570, 160, soft);
        totals.slice(0, current + 1).forEach((total, i) => d.box(570, 200 + i * 48, 120, 36, {
          fill: i === current ? "#d9f7ea" : "#ffffff",
          stroke: i === current ? green : "#c9cee3",
          text: total
        }));
      }
    },
    {
      seconds: 5,
      title: "Snapshot long streams",
      note: "Save the state now and then, and replay only the events after it.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        d.box(400, 165, 340, 34, {fill: "#eef0f7", text: "events 1 to 5,000: kept", ink: idle});
        d.box(400, 215, 340, 36, {fill: "#fff3cc", stroke: amber, text: "snapshot at 5,000: €820"});
        if (d.t > 1) d.box(400, 265, 340, 36, {stroke: green, text: "5001  Withdrew  €20"});
        if (d.t > 2) d.box(400, 315, 340, 36, {stroke: green, text: "5002  Deposited €50"});
        if (d.t > 3) d.box(400, 385, 340, 38, {fill: "#d9f7ea", stroke: green, text: "balance €850: 2 replayed"});
      }
    },
    {
      seconds: 6.5,
      title: "Old events stay",
      note: "Trade-off: the log is not rewritten, so code upcasts old shapes on every read.",
      alarm: true,
      links: [],
      nodes: () => gone,
      traffic: d => {
        d.text("stored years ago", 180, 205, soft);
        d.box(180, 250, 250, 40, {text: "v1 {amount: 30}"});
        if (d.t > 1.2) {
          d.line(310, 250, 450, 250, amber, 3);
          d.text("upcast", 380, 228, amber);
        }
        if (d.t > 2.2) {
          d.text("what the code reads today", 600, 205, soft);
          d.box(600, 250, 290, 40, {fill: "#d9f7ea", stroke: green, text: "v2 {amount: 30, cur: EUR}"});
        }
        if (d.t > 3.4) d.text("every old version needs this path, for as long as the log lives", 400, 340, red);
      }
    }
  ]
});
