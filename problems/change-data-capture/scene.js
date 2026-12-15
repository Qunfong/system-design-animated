const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {app: {hidden: true}, database: {hidden: true}, sync: {hidden: true}, search: {hidden: true}};
const write = ["app", "database"];
const poll = ["sync", "database"];
const index = ["sync", "search"];
const stream = ["app", "database", "sync", "search"];
const cdc = {caption: "CDC connector", color: green};

const log = d => {
  d.text("database log, in commit order", 260, 150, idle);
  ["101  insert #9", "102  update #3 €12", "103  delete #7", "104  update #9 €8"].forEach((text, i) => {
    if (d.t > 0.4 + i * 0.7) d.box(260, 185 + i * 48, 280, 36, {stroke: i === 2 ? red : "#c9cee3", text});
  });
  if (d.t < 3.2) return;
  const read = Math.min(3, Math.floor((d.t - 3.2) / 0.6));
  d.line(400, 185 + read * 48, 530, 260, green, 3);
  d.box(630, 260, 200, 44, {fill: "#d9f7ea", stroke: green, text: `read up to ${101 + read}`});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A stopped connector holding a PostgreSQL slot makes the disk fill with log.",
    "After a restart some changes arrive twice: apply them idempotently.",
    "Events mirror your tables, so a renamed column can break consumers."
  ]},
  nodes: {
    app: {kind: "service", at: [115, 312], caption: "Shop app", color: violet, metric: ""},
    database: {kind: "database", at: [325, 232], caption: "Database", color: cyan, metric: "products"},
    sync: {kind: "service", at: [505, 312], caption: "Sync job", color: amber, metric: "every 5 min"},
    search: {kind: "database", at: [685, 232], caption: "Search index", color: green, metric: ""}
  },
  links: [["app", "database"], ["database", "sync"], ["sync", "search"]],
  monitor: {title: "SEARCH LAG S", rest: 1, max: 300, alarmAbove: 60},
  steps: [
    {
      seconds: 6,
      title: "Poll every 5 minutes",
      note: "A job copies the rows whose updated_at changed since its last run.",
      monitor: t => lerp(1, 300, ease(t / 4.5)),
      nodes: t => ({database: {metric: t > 0.9 ? "price €12" : "price €10"}, search: t > 4.8 ? {metric: "price €12"} : {color: amber, metric: "price €10"}}),
      traffic: d => {
        d.flow(write, [0.2], 1.4, {color: violet, back: green, label: "€12", backLabel: "ok"});
        d.flow(poll, [2], 1.8, {color: amber, label: "changed?", backLabel: "€12"});
        d.flow(index, [4], 1.6, {color: amber, back: green, label: "€12", backLabel: "ok"});
      }
    },
    {
      seconds: 5,
      title: "Deletes are invisible",
      note: "A deleted row matches no query, so search keeps listing it.",
      alarm: true,
      monitor: () => 300,
      nodes: t => ({database: {metric: t > 0.9 ? "#7 deleted" : "has #7"}, search: {color: red, metric: "still lists #7"}}),
      traffic: d => {
        d.flow(write, [0.2], 1.4, {color: violet, back: green, label: "delete #7", backLabel: "ok"});
        d.flow(poll, [2], 2, {color: amber, back: red, label: "changed?", backLabel: "nothing"});
      }
    },
    {
      seconds: 6.5,
      title: "Read the database log",
      note: "Every insert, update and delete is already in the log.",
      links: [],
      monitor: () => 300,
      nodes: () => gone,
      traffic: log
    },
    {
      seconds: 6,
      title: "Stream the changes",
      note: "A connector follows the log and sends each change on to search.",
      monitor: t => lerp(300, 1, ease(t / 1.5)),
      nodes: t => ({sync: {...cdc, metric: "reads log"}, search: {metric: t > 2.6 ? "#7 removed" : "still lists #7", color: t > 2.6 ? green : red}}),
      traffic: d => {
        d.hop(stream, [0.3], 2.4, {color: amber, label: "delete #7"});
        d.hop(stream, [3], 2.4, {color: amber, label: "€8"});
      }
    },
    {
      seconds: 6,
      title: "The reader stops",
      note: "Postgres keeps unread log for a slot, so a dead connector fills the disk.",
      alarm: true,
      monitor: t => lerp(1, 300, ease(t / 4)),
      nodes: t => ({
        sync: {...cdc, color: red, metric: "down", shake: true},
        database: {color: t > 3 ? red : amber, metric: `disk ${Math.round(lerp(40, 95, ease(t / 5)))}%`}
      }),
      traffic: d => d.flow(write, [0.2, 1.5, 2.8, 4.1], 1.4, {color: violet, back: green, label: "write", backLabel: "ok"})
    }
  ]
});
