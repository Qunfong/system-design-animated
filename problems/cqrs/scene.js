const {violet, cyan, green, red, amber} = Diagram.colors;
const {ease, lerp} = Diagram;

const write = ["clients", "commands", "writes"];
const read = ["clients", "queries", "reads"];
const project = ["writes", "reads"];
const single = [["clients", "commands"], ["commands", "writes"]];
const split = [...single, ["clients", "queries"], ["queries", "reads"], project];
const order = {color: violet, back: green, label: "order", backLabel: "ok"};
const list = {color: cyan, back: green, label: "list"};
const merged = (service = {}, store = {}) => ({
  commands: {at: [390, 256], caption: "Order service", ...service},
  writes: {at: [650, 204], caption: "Database", ...store},
  queries: {hidden: true},
  reads: {hidden: true}
});

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "A user saves, reloads and does not see the change yet.",
    "A lost or reordered event leaves the read model wrong until you rebuild it.",
    "Two models and a projector: every new field is changed in several places."
  ]},
  nodes: {
    clients: {kind: "clients", at: [100, 302], caption: "Client", color: violet},
    commands: {kind: "service", at: [290, 190], caption: "Commands", color: green},
    queries: {kind: "service", at: [395, 314], caption: "Queries", color: green},
    writes: {kind: "database", at: [555, 184], caption: "Write DB", color: cyan, metric: "normalized"},
    reads: {kind: "database", at: [695, 314], caption: "Read model", color: amber, metric: "per screen"}
  },
  links: single,
  monitor: {title: "WRITE P99 MS", rest: 20, max: 1000, alarmAbove: 200},
  steps: [
    {
      seconds: 4.5,
      title: "One model for both",
      note: "Placing and listing orders share one service and one schema.",
      nodes: () => merged({}, {metric: "6 tables"}),
      traffic: d => {
        d.trip(write, d.t / 2.2, order);
        d.trip(write, (d.t - 2.2) / 2.2, {...list, backLabel: "rows"});
      }
    },
    {
      seconds: 5,
      title: "Reads crowd out writes",
      note: "A list that joins six tables runs nonstop, and new orders wait.",
      alarm: true,
      monitor: t => lerp(20, 900, ease(t / 3)),
      nodes: () => merged({color: amber}, {color: red, metric: "CPU 100%", shake: true}),
      traffic: d => {
        d.flow(write, [0.1, 0.6, 1.1, 1.6, 2.1, 2.6, 3.1], 1.7, {color: cyan, back: cyan});
        const progress = d.t < 1.9 ? (d.t - 0.5) / 2.8 : d.t < 4 ? 0.5 : 0.5 + (d.t - 4) / 1.8;
        d.trip(write, progress, {color: red, label: "order"});
      }
    },
    {
      seconds: 5,
      title: "Split writes and reads",
      note: "Commands keep the strict schema. Queries read an event-fed model.",
      links: split,
      monitor: t => lerp(900, 20, ease(t / 1.2)),
      nodes: t => ({queries: {scale: lerp(0.3, 1, ease(t / 0.6))}, reads: {scale: lerp(0.3, 1, ease(t / 0.6))}}),
      traffic: d => {
        d.trip(write, (d.t - 0.8) / 3.6, order);
        d.trip(read, (d.t - 1.2) / 3.4, {...list, backLabel: "rows"});
      }
    },
    {
      seconds: 5,
      title: "Project each change",
      note: "After the commit, an event updates the rows that each screen needs.",
      links: split,
      nodes: t => ({reads: t > 3.7 ? {color: green, metric: "updated"} : {}}),
      traffic: d => {
        d.trip(write, d.t / 2.2, order);
        d.hop(project, [1.4], 2.3, {color: amber, label: "event"});
      }
    },
    {
      seconds: 4.5,
      title: "Read one ready row",
      note: "No joins at read time, and reads no longer load the write database.",
      links: split,
      nodes: () => ({reads: {color: green, metric: "1 lookup"}}),
      traffic: d => d.flow(read, [0, 1.1, 2.2], 2, {...list, backLabel: "rows"})
    },
    {
      seconds: 6.5,
      title: "The read model lags",
      note: "Trade-off: right after you save, the list can still miss your order.",
      alarm: true,
      links: split,
      nodes: t => ({writes: {metric: t > 1 ? "has #43" : "normalized"}, reads: t > 5.2 ? {color: green, metric: "has #43"} : {color: amber, metric: "up to #42"}}),
      traffic: d => {
        d.trip(write, d.t / 2, {...order, label: "#43"});
        d.hop(project, [1.1], 4.1, {color: amber, label: "#43"});
        d.trip(read, (d.t - 2.1) / 3.2, {color: cyan, back: red, label: "list", backLabel: "no #43"});
      }
    }
  ]
});
