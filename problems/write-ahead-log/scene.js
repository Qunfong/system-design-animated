const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const base = [["client", "db"], ["db", "datafile"]];
const withLog = [["client", "db"], ["db", "datafile"], ["db", "wal"]];
const gone = {client: {hidden: true}, db: {hidden: true}, datafile: {hidden: true}};
const toLog = ["client", "db", "wal"];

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
    "Every commit waits for an fsync, so disk latency becomes commit latency.",
    "A disk or cache that lies about fsync breaks the promise silently.",
    "Without checkpoints the log grows and recovery gets slower and slower."
  ]},
  nodes: {
    client: {kind: "clients", at: [150, 308], caption: "Client", color: violet, metric: "transfer €10"},
    db: {kind: "service", at: [400, 256], caption: "Database", color: green, metric: "pages in RAM"},
    datafile: {kind: "database", at: [650, 172], caption: "Data file", color: cyan, metric: "A=50, B=50"},
    wal: {kind: "database", at: [650, 322], caption: "Log", color: amber, metric: "empty", hidden: true}
  },
  links: base,
  monitor: {title: "LOST WORK", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 5,
      title: "Change two pages",
      note: "A transfer changes page A and page B in the data file.",
      nodes: t => ({datafile: t > 3.4 ? {metric: "A=40, B=60"} : {}}),
      traffic: d => {
        d.flow(["client", "db"], [0.3], 2.4, {color: violet, back: green, label: "move €10", backLabel: "ok"});
        d.hop(["db", "datafile"], [1.2], 1.4, {color: cyan, label: "page A"});
        d.hop(["db", "datafile"], [2.4], 1.4, {color: cyan, label: "page B"});
      }
    },
    {
      seconds: 6,
      title: "Crash halfway",
      note: "Page A is written, page B is not. The file is half updated.",
      alarm: true,
      monitor: t => t > 3.4 ? 1 : 0,
      nodes: t => ({
        db: t > 3 ? {color: red, shake: true, metric: "crashed"} : {},
        datafile: t > 3 ? {color: red, metric: "A=40, B=50"} : {metric: "A=50, B=50"}
      }),
      traffic: d => {
        d.hop(["db", "datafile"], [0.4], 1.6, {color: cyan, label: "page A"});
        if (d.t > 2.8) {
          d.block("db", "datafile", red);
          d.text("page B never written", 525, 165, red);
        }
      }
    },
    {
      seconds: 6,
      title: "Log first, then ok",
      note: "The change is appended to a log and fsynced before the client gets ok.",
      links: withLog,
      monitor: () => 0,
      nodes: t => ({db: {metric: "pages in RAM"}, datafile: {metric: "A=50, B=50"}, wal: {hidden: false, metric: t > 3 ? "T1 commit" : "empty"}}),
      traffic: d => d.flow(toLog, [0.4], 5, {color: violet, back: green, label: "A-10, B+10, commit", backLabel: "ok after fsync"})
    },
    {
      seconds: 5.5,
      title: "Pages are written later",
      note: "The data pages go to disk in the background. The log already holds the truth.",
      links: withLog,
      monitor: () => 0,
      nodes: t => ({db: {metric: "dirty pages"}, wal: {hidden: false, metric: "T1 commit"}, datafile: t > 3.6 ? {metric: "A=40, B=60"} : {metric: "A=50, B=50"}}),
      traffic: d => {
        d.flow(["db", "datafile"], [0.4], 4.2, {color: cyan, label: "dirty pages"});
        d.text("no client waits for this", 450, 190, idle);
      }
    },
    {
      seconds: 7,
      title: "Recovery replays the log",
      note: "After a crash, committed work is redone and unfinished work is undone.",
      links: [],
      monitor: () => 0,
      nodes: () => ({...gone, wal: {hidden: true}}),
      traffic: d => rows(d, "log, read from the last checkpoint", [
        [0.5, 215, "checkpoint: older pages are on disk", "#ffffff", amber],
        [2, 265, "T1: A=40, B=60, commit -> redo", "#d9f7ea", green],
        [3.8, 325, "T2: C=9, no commit -> undo", "#fde8e8", red],
        [5.4, 375, "then the database opens again", "#d9f7ea", green]
      ])
    },
    {
      seconds: 7,
      title: "The price",
      note: "Waiting for fsync costs time, and a loose flush rule can lose commits.",
      links: [],
      monitor: () => 0,
      nodes: () => ({...gone, wal: {hidden: true}}),
      traffic: d => rows(d, "what the log costs", [
        [0.5, 215, "every commit: wait for one fsync", "#ffffff", amber],
        [2, 265, "group commit: one fsync, many commits", "#d9f7ea", green],
        [3.6, 325, "flush each second: lose the last second", "#fde8e8", red],
        [5.2, 375, "no checkpoint: log grows, replay is long", "#fde8e8", red]
      ])
    }
  ]
});
