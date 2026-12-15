const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {app: {hidden: true}, cache: {hidden: true}, database: {hidden: true}};
const toCache = ["app", "cache"];
const toDatabase = ["app", "database"];
const full = ["app", "cache", "database"];
const flushRoute = ["cache", "database"];

const dirty = (t, times) => {
  const count = times.filter(at => t > at).length;
  return count ? count + " dirty" : "0 dirty";
};

const lane = (d, rows) => {
  d.text("refresh-ahead on one hot key", 400, 165, idle);
  rows.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 460, 34, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Writes the cache has acknowledged are lost if the node dies before the flush.",
    "Coalescing drops the steps in between: the database only sees the last value.",
    "Other readers of the database see old data until the flush has run."
  ]},
  nodes: {
    app: {kind: "service", at: [150, 308], caption: "App", color: violet, metric: "user 7"},
    cache: {kind: "cache", at: [400, 222], caption: "Cache", color: green, metric: "empty"},
    database: {kind: "database", at: [650, 308], caption: "Database", color: cyan, metric: "n=0"}
  },
  links: [["app", "cache"], ["app", "database"], ["cache", "database"]],
  monitor: {title: "WRITES AT RISK", rest: 0, max: 5, alarmAbove: 3},
  steps: [
    {
      seconds: 6,
      title: "The app loads it",
      note: "On a miss the app reads the database and fills the cache itself.",
      links: [["app", "cache"], ["app", "database"]],
      monitor: () => 0,
      nodes: t => ({cache: {metric: t > 4.6 ? "user 7" : "empty"}, app: {metric: "owns loading"}}),
      traffic: d => {
        d.hop(toCache, [0.3], 1.3, {color: violet, label: "GET user 7"});
        d.flow(toDatabase, [1.8], 2.6, {color: violet, back: green, label: "SELECT", backLabel: "row"});
        d.hop(toCache, [4.5], 1.2, {color: green, label: "SET"});
      }
    },
    {
      seconds: 6,
      title: "Read-through",
      note: "The app only asks the cache. The cache loads the row itself.",
      links: [["app", "cache"], ["cache", "database"]],
      monitor: () => 0,
      nodes: t => ({cache: {metric: t > 3.2 ? "user 7" : "has loader"}, app: {metric: "just asks"}}),
      traffic: d => {
        d.flow(full, [0.3], 3.6, {color: violet, back: green, label: "GET user 7", backLabel: "row"});
        d.flow(toCache, [4.2], 1.6, {color: violet, back: green, label: "GET user 7", backLabel: "row"});
      }
    },
    {
      seconds: 6.5,
      title: "Write-around",
      note: "Writes go to the database only, so the cache holds what is read.",
      monitor: () => 0,
      nodes: t => ({
        database: {metric: t > 2.4 ? "n=1" : "n=0"},
        cache: t > 2.6 ? {color: amber, metric: "old n=0"} : {metric: "user 7"},
        app: {metric: "write: skip"}
      }),
      traffic: d => {
        d.flow(toDatabase, [0.3], 2.4, {color: amber, back: green, label: "UPDATE n=1", backLabel: "ok"});
        if (d.t > 3.2) d.text("old value stays until TTL or delete", 400, 165, amber);
      }
    },
    {
      seconds: 7,
      title: "Write-behind",
      note: "The cache acknowledges at once and writes to the database later.",
      links: [["app", "cache"], ["cache", "database"]],
      monitor: t => t < 2.6 ? lerp(0, 3, ease(t / 2.6)) : t < 4.4 ? 3 : lerp(3, 0, ease((t - 4.4) / 0.8)),
      nodes: t => ({
        app: {metric: "3 writes"},
        cache: {color: t > 0.8 && t < 5 ? amber : green, metric: t > 5 ? "clean" : dirty(t, [0.8, 1.6, 2.4])},
        database: {metric: t > 5.4 ? "n=3" : "n=0"}
      }),
      traffic: d => {
        d.flow(toCache, [0.2, 1.0, 1.8], 1.2, {color: violet, back: green, label: "SET n", backLabel: "ack"});
        d.hop(flushRoute, [3.6], 1.8, {color: amber, label: "1 write n=3"});
      }
    },
    {
      seconds: 6.5,
      title: "Refresh-ahead",
      note: "The cache reloads a hot key before it expires, so no reader waits.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => lane(d, [
        [0.4, 205, "key is hot, ttl 60 s", "#ffffff", violet],
        [1.6, 252, "at 48 s: reload in the background", "#fff3d6", amber],
        [2.8, 299, "readers still get the old value, fast", "#d9f7ea", green],
        [4, 346, "new value stored, ttl starts again", "#d9f7ea", green],
        [5.2, 393, "cost: keys nobody reads again", "#fde3e8", red]
      ])
    },
    {
      seconds: 7,
      title: "The cache node dies",
      note: "Four writes were acknowledged. The database never received them.",
      alarm: true,
      links: [["app", "cache"], ["cache", "database"]],
      monitor: t => t < 3 ? lerp(0, 4, ease(t / 3)) : 4,
      nodes: t => ({
        app: {metric: "4 acked"},
        cache: t > 3.8 ? {color: red, metric: "node down", shake: true} : {color: amber, metric: dirty(t, [0.8, 1.5, 2.2, 2.9])},
        database: {color: t > 3.8 ? red : cyan, metric: "n=0"}
      }),
      traffic: d => {
        d.flow(toCache, [0.2, 0.9, 1.6, 2.3], 1.1, {color: violet, back: green, label: "SET n", backLabel: "ack"});
        if (d.t > 3.8) {
          d.block("cache", "database", red);
          d.text("4 acknowledged writes are gone", 400, 165, red);
        }
      }
    }
  ]
});
