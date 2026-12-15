const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {shop: {hidden: true}, analyst: {hidden: true}, db: {hidden: true}, wh: {hidden: true}};
const shown = {wh: {hidden: false}};
const white = "#ffffff";
const mint = "#d9f7ea";
const rose = "#fde4e4";

const rows = (d, rowsToDraw) => {
  rowsToDraw.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 380, 38, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "The copy is always a little behind: a report can miss the last seconds.",
    "Changing or reading one row is slow: it touches every column file.",
    "You run and watch a second system and the pipeline that feeds it."
  ]},
  nodes: {
    shop: {kind: "clients", at: [150, 166], caption: "Shop users", color: violet, metric: "orders"},
    analyst: {kind: "clients", at: [150, 322], caption: "Analyst", color: amber, metric: "report"},
    db: {kind: "database", at: [400, 204], caption: "Orders DB", color: cyan, metric: "row store"},
    wh: {kind: "database", at: [650, 308], caption: "Column store", color: green, metric: "", hidden: true}
  },
  links: [["shop", "db"], ["analyst", "db"]],
  monitor: {title: "CHECKOUT MS", rest: 20, max: 400, alarmAbove: 100},
  steps: [
    {
      seconds: 6,
      title: "A sum over all rows",
      note: "The report reads every row. Live orders wait behind it.",
      alarm: true,
      monitor: t => 20 + Math.min(t / 4, 1) * 330,
      nodes: t => ({db: {color: t > 1.5 ? amber : cyan, metric: t > 1.5 ? "scans all rows" : "row store"}}),
      traffic: d => {
        d.flow(["analyst", "db"], [0.3], 5.2, {color: amber, back: green, label: "SUM(amount)", backLabel: "total"});
        d.flow(["shop", "db"], [2, 3.4], 2.2, {color: violet, back: green, label: "order 7", backLabel: "slow"});
      }
    },
    {
      seconds: 6,
      title: "A row is stored together",
      note: "To add up one field, the disk still reads all fields of each row.",
      alarm: true,
      links: [],
      monitor: () => 350,
      nodes: () => gone,
      traffic: d => {
        d.text("row store: one row after the other", 400, 160, idle);
        rows(d, [
          [0.5, 205, "1 | ann | 9.50 | NL | 10:01", white, amber],
          [1.5, 255, "2 | bob | 12.00 | DE | 10:02", white, amber],
          [2.5, 305, "3 | eva | 7.25 | NL | 10:03", white, amber]
        ]);
        if (d.t > 3.5) d.box(400, 355, 380, 38, {fill: rose, stroke: red, text: "needs 1 field, reads all 5"});
        if (d.t > 4.5) d.text("times a billion rows", 400, 400, red);
      }
    },
    {
      seconds: 6,
      title: "Copy to a column store",
      note: "A separate store gets the data by CDC or a nightly batch job.",
      links: [["db", "wh"]],
      monitor: () => 350,
      alarm: true,
      nodes: t => ({...shown, wh: {hidden: false, metric: t > 3 ? "has the data" : "empty"}}),
      traffic: d => {
        d.flow(["db", "wh"], [0.5, 1.7, 2.9], 2, {color: cyan, label: "changes"});
      }
    },
    {
      seconds: 7,
      title: "Each column on its own",
      note: "The sum reads one column. Similar values pack small.",
      links: [],
      monitor: () => 350,
      alarm: true,
      nodes: () => gone,
      traffic: d => {
        d.text("column store: one column after the other", 400, 160, idle);
        rows(d, [
          [0.5, 205, "amount: 9.50 12.00 7.25 ...", mint, green],
          [1.5, 255, "user: ann bob eva ...", white, idle],
          [2.5, 305, "city: NL NL NL NL DE DE", white, idle]
        ]);
        if (d.t > 3.5) d.text("reads 1 of 5 columns", 400, 340, green);
        if (d.t > 4.5) d.box(400, 375, 380, 38, {fill: mint, stroke: green, text: "city: NL x4, DE x2"});
        if (d.t > 5.5) d.text("run-length: store value and count", 400, 410, green);
      }
    },
    {
      seconds: 6,
      title: "The same sum, far faster",
      note: "It reads one compressed column in batches, away from the shop.",
      links: [["analyst", "wh"], ["db", "wh"]],
      monitor: t => 350 - Math.min(t / 2, 1) * 330,
      nodes: t => ({...shown, wh: {hidden: false, color: green, metric: t > 3 ? "scan 1 column" : "has the data"}, db: {metric: "orders only"}}),
      traffic: d => {
        d.flow(["analyst", "wh"], [0.3], 3.4, {color: amber, back: green, label: "SUM(amount)", backLabel: "total"});
        d.flow(["shop", "db"], [0.6, 2.4], 1.6, {color: violet, back: green, label: "order 7", backLabel: "ok"});
      }
    },
    {
      seconds: 7,
      title: "The price",
      note: "The copy is behind, and one-row work is slow in a column store.",
      links: [["shop", "db"], ["db", "wh"]],
      monitor: () => 20,
      nodes: t => ({...shown, wh: {hidden: false, color: amber, metric: "30 s behind"}, analyst: {hidden: true}}),
      traffic: d => {
        d.flow(["shop", "db"], [0.3], 2.2, {color: violet, back: green, label: "order 8", backLabel: "ok"});
        d.flow(["db", "wh"], [2.4], 3, {color: cyan, label: "order 8"});
        if (d.t > 2) d.text("order 8 is not in the report yet", 400, 395, amber);
        if (d.t > 4) d.text("lookup by id: reads many chunks", 400, 415, red);
      }
    }
  ]
});
