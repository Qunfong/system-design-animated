const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {client: {hidden: true}, service: {hidden: true}, database: {hidden: true}, cache: {hidden: true}};
const viaDatabase = [["client", "service"], ["service", "database"]];
const viaCache = [["client", "service"], ["service", "cache"]];
const toDatabase = ["client", "service", "database"];
const toCache = ["client", "service", "cache"];

const board = (d, rows, note) => {
  d.text("sorted set: member and score", 400, 165, idle);
  rows.forEach(([y, text, fill, stroke]) => d.box(400, y, 460, 38, {fill, stroke, text}));
  if (note) d.box(400, 375, 460, 38, note);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "One slow O(n) command blocks every other client: use cursors, not full scans.",
    "Memory is the limit: choose an eviction policy, or writes start to fail.",
    "A snapshot or log can lose the last writes: keep the source of truth elsewhere."
  ]},
  nodes: {
    client: {kind: "clients", at: [150, 308], caption: "Players", color: violet, metric: "show top 10"},
    service: {kind: "service", at: [400, 256], caption: "Game API", color: green, metric: "no ranking"},
    database: {kind: "database", at: [650, 165], caption: "SQL", color: cyan, metric: "2M scores"},
    cache: {kind: "cache", at: [650, 312], caption: "Redis", color: amber, metric: "sorted set", hidden: true}
  },
  links: viaDatabase,
  monitor: {title: "TOP-10 TIME (ms)", rest: 0, max: 1000, alarmAbove: 300},
  steps: [
    {
      seconds: 4.5,
      title: "Sort on every request",
      note: "Each top 10 request sorts all rows: scan, sort, cut.",
      links: viaDatabase,
      monitor: t => 120 + t * 20,
      nodes: () => ({cache: {hidden: true}}),
      traffic: d => d.flow(toDatabase, [0.3], 3.8, {color: violet, back: green, label: "top 10?", backLabel: "10 rows"})
    },
    {
      seconds: 6,
      title: "More players, more sorts",
      note: "Every refresh repeats the full sort. The database is busy with one question.",
      links: viaDatabase,
      alarm: true,
      monitor: t => Math.min(950, 150 + t * 170),
      nodes: t => ({cache: {hidden: true}, database: {color: t > 2.4 ? red : amber, metric: t > 2.4 ? "sort per request" : "2M scores"}}),
      traffic: d => {
        d.flow(toDatabase, [0.2, 0.9, 1.6, 2.3], 3.4, {color: violet, back: amber, label: "top 10?", backLabel: "slow"});
        d.flow(toDatabase, [3.2, 3.8], 2.2, {color: violet, back: amber, label: "rank of ana?", backLabel: "slow"});
      }
    },
    {
      seconds: 6,
      title: "Keep it sorted at write",
      note: "A sorted set keeps order. Add a score and read the top N.",
      links: viaCache,
      monitor: t => t < 1.5 ? 900 : 4,
      nodes: t => ({cache: {hidden: false, metric: t > 1.5 ? "O(log n) add" : "sorted set"}, database: {color: idle, metric: "not asked"}, service: {metric: "add, top"}}),
      traffic: d => {
        d.flow(toCache, [0.5], 2.6, {color: violet, back: green, label: "add(ana, 9100)", backLabel: "ok"});
        d.flow(toCache, [3.4], 2.4, {color: violet, back: green, label: "top(10)", backLabel: "10 members"});
      }
    },
    {
      seconds: 5.5,
      title: "Rank of one player",
      note: "The same structure answers where one member stands, in O(log n).",
      links: viaCache,
      monitor: () => 4,
      nodes: () => ({cache: {hidden: false, metric: "rank in O(log n)"}, database: {color: idle, metric: "not asked"}, service: {metric: "add, top, rank"}}),
      traffic: d => d.flow(toCache, [0.4, 2.2], 2.8, {color: violet, back: green, label: "rank(ana)", backLabel: "rank 2"})
    },
    {
      seconds: 6.5,
      title: "Inside the sorted set",
      note: "A new score moves the member to the right place at once.",
      links: [],
      monitor: () => 4,
      nodes: () => gone,
      traffic: d => {
        const moved = d.t > 2.5;
        const keep = {fill: "#ffffff", stroke: violet};
        const hot = {fill: "#d9f7ea", stroke: green};
        const first = moved ? ["bo    9200", hot] : ["ana   9100", keep];
        const second = moved ? ["ana   9100", keep] : ["bo    8800", keep];
        const op = d.t < 2.5
          ? {fill: "#ffffff", stroke: amber, text: "add(bo, +400)"}
          : {fill: "#d9f7ea", stroke: green, text: d.t > 4 ? "top(2): bo, ana  rank(ana): 2" : "bo moved up"};
        board(d, [
          [215, "#1  " + first[0], first[1].fill, first[1].stroke],
          [265, "#2  " + second[0], second[1].fill, second[1].stroke],
          [315, "#3  cy    8450", "#ffffff", violet]
        ], op);
      }
    },
    {
      seconds: 7,
      title: "The price",
      note: "Redis is one thread, in memory. Each structure has a cost to watch.",
      links: [],
      monitor: () => 4,
      nodes: () => gone,
      traffic: d => {
        d.text("what to watch", 400, 165, idle);
        [
          [0.4, 215, "one O(n) command blocks all", "#ffffff", red],
          [2, 265, "memory full: evict or refuse writes", "#ffffff", amber],
          [3.6, 315, "crash: last writes may be lost", "#ffffff", amber],
          [5, 375, "keep the source of truth in SQL", "#d9f7ea", green]
        ].forEach(([at, y, text, fill, stroke]) => {
          if (d.t > at) d.box(400, y, 460, 38, {fill, stroke, text});
        });
      }
    }
  ]
});
