const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {report: {hidden: true}, checkout: {hidden: true}, db: {hidden: true}};
const toReport = ["report", "db"];
const toCheckout = ["checkout", "db"];

const rows = (d, title, list) => {
  d.text(title, 400, 165, idle);
  list.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 460, 38, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A long transaction pins old versions, so vacuum cannot clean and tables bloat.",
    "Two writers on the same row still wait or fail: only reads stopped blocking.",
    "Snapshot isolation allows write skew: use serializable or lock the rows."
  ]},
  nodes: {
    report: {kind: "clients", at: [150, 165], caption: "Report", color: violet, metric: "idle"},
    checkout: {kind: "clients", at: [150, 318], caption: "Checkout", color: green, metric: "idle"},
    db: {kind: "database", at: [600, 245], caption: "Orders DB", color: cyan, metric: "one version"}
  },
  links: [["report", "db"], ["checkout", "db"]],
  monitor: {title: "CHECKOUT WAIT", rest: 0, max: 10, alarmAbove: 2},
  steps: [
    {
      seconds: 4.5,
      title: "A long report starts",
      note: "It reads every order of the month and takes read locks as it goes.",
      monitor: () => 0,
      nodes: t => ({report: {metric: "reading"}, db: {metric: t > 1.5 ? "read locks" : "one version"}}),
      traffic: d => d.hop(toReport, [0.3], 3.6, {color: violet, label: "read all orders"})
    },
    {
      seconds: 6,
      title: "Checkout has to wait",
      note: "A write needs a lock on a row the report holds, so it stalls.",
      alarm: true,
      monitor: t => Math.min(t * 1.6, 10),
      nodes: t => ({report: {metric: "still reading"}, checkout: {color: t > 1.8 ? red : green, metric: t > 1.8 ? "waiting" : "paying"}, db: {color: t > 1.8 ? amber : cyan, metric: "read locks"}}),
      traffic: d => {
        d.hop(toReport, [0], 5.5, {color: violet, label: "read all orders"});
        d.hop(toCheckout, [0.4], 1.6, {color: green, label: "pay order 42"});
        if (d.t > 1.8) {
          d.block("checkout", "db", red);
          d.text("write waits for read lock", 375, 385, red);
        }
      }
    },
    {
      seconds: 6.5,
      title: "Keep old versions",
      note: "A write adds a new row version. Each version has a creator and a deleter id.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => rows(d, "row order 42, versions", [
        [0.4, 215, "v1 status new | made tx 10 | ended -", "#ffffff", violet],
        [1.8, 265, "tx 25 pays: v1 ended tx 25, v2 made tx 25", "#d9f7ea", green],
        [3.4, 320, "report snapshot tx 20 reads v1", "#ffffff", violet],
        [4.8, 375, "tx 30 reads v2: nobody takes a lock", "#d9f7ea", green]
      ])
    },
    {
      seconds: 6,
      title: "Nobody waits",
      note: "The report reads its snapshot. Checkout writes new versions at the same time.",
      monitor: () => 0,
      nodes: () => ({report: {metric: "snapshot tx 20"}, checkout: {metric: "paying"}, db: {color: green, metric: "2 versions"}}),
      traffic: d => {
        d.hop(toReport, [0], 5.5, {color: violet, label: "read all orders"});
        d.flow(toCheckout, [0.5, 3], 2.4, {color: green, back: green, label: "pay order 42", backLabel: "ok"});
      }
    },
    {
      seconds: 7,
      title: "Price: versions pile up",
      note: "While the report stays open, vacuum cannot remove old versions.",
      alarm: true,
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => rows(d, "report open for 3 hours, snapshot tx 20", [
        [0.4, 215, "report still open: pins snapshot tx 20", "#ffffff", violet],
        [1.8, 265, "50 000 updates = 50 000 old versions", "#d9f7ea", green],
        [3.4, 320, "vacuum: versions still needed, skipped", "#fff4d6", amber],
        [4.8, 375, "table and index bloat, scans get slower", "#ffe0e6", red]
      ])
    }
  ]
});
