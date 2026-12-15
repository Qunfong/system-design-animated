const {violet, cyan, green, red, amber} = Diagram.colors;
const {ease, lerp} = Diagram;

const plain = [["clients", "service"], ["service", "database"]];
const cached = [...plain, ["service", "cache"]];
const gone = {clients: {hidden: true}, service: {hidden: true}, cache: {hidden: true}, database: {hidden: true}};
const shown = {cache: {hidden: false}};
const write = ["clients", "service", "database"];

const column = (d, x, color, fill, title, rows) => {
  d.box(x, 162, 340, 36, {fill, stroke: color, text: title});
  rows.forEach((text, i) => {
    if (d.t > 0.4 + i * 0.6) d.box(x, 215 + i * 48, 340, 34, {stroke: color, text});
  });
};

Diagram.run({
  risk: {items: [
    "Cache-aside: the first read after a write or expiry is slow.",
    "Write-through: you pay to cache data that nobody reads.",
    "A failure between the two writes leaves a stale value, so keep a TTL."
  ]},
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 2,
  route: true,
  nodes: {
    clients: {kind: "clients", at: [110, 300], caption: "Client", color: violet},
    service: {kind: "service", at: [320, 262], caption: "Service", color: green},
    cache: {kind: "cache", at: [540, 190], caption: "Cache", color: amber, hidden: true},
    database: {kind: "database", at: [665, 320], caption: "Database", color: cyan}
  },
  links: cached,
  monitor: {title: "NEXT READ MS", rest: 22, max: 30, alarmAbove: 10},
  steps: [
    {
      seconds: 5,
      title: "Change, then reload",
      note: "A user renames and reloads. A database read costs about 20 ms.",
      links: plain,
      traffic: d => {
        d.flow(write, [0.2], 2, {color: violet, back: green, label: "name=Bo", backLabel: "ok"});
        d.flow(write, [2.5], 2, {color: violet, back: cyan, label: "get", backLabel: "Bo"});
      }
    },
    {
      seconds: 7,
      title: "Cache-aside",
      note: "The write deletes the key. The next read misses, then fills the cache.",
      nodes: () => shown,
      traffic: d => {
        d.flow(write, [0.1], 1.6, {color: violet, back: green, label: "name=Bo", backLabel: "ok"});
        d.hop(["service", "cache"], [1.8], 0.7, {color: red, label: "delete"});
        d.hop(["clients", "service"], [2.6], 0.6, {color: violet, label: "get"});
        d.flow(["service", "cache"], [3.2], 1.1, {color: violet, back: red, label: "get", backLabel: "miss"});
        d.flow(["service", "database"], [4.3], 1.2, {color: violet, back: cyan, label: "get", backLabel: "Bo"});
        d.hop(["service", "cache"], [5.5], 0.8, {color: amber, label: "set Bo"});
        d.hop(["service", "clients"], [5.6], 0.9, {color: cyan, label: "Bo"});
        if (d.t > 4.3) d.text("cache-aside: miss, 22 ms", 220, 150, red);
      }
    },
    {
      seconds: 6.5,
      title: "Write-through",
      note: "Service or cache layer writes both, then answers. The read hits.",
      monitor: t => t < 4.6 ? 22 : 2,
      nodes: () => shown,
      traffic: d => {
        d.hop(["clients", "service"], [0.1], 0.6, {color: violet, label: "name=Bo"});
        d.flow(["service", "database"], [0.7], 1.1, {color: violet, back: green, label: "Bo", backLabel: "ok"});
        d.flow(["service", "cache"], [1.8], 1.1, {color: amber, back: green, label: "set Bo", backLabel: "ok"});
        d.hop(["service", "clients"], [2.9], 0.6, {color: green, label: "ok"});
        d.flow(["clients", "service", "cache"], [3.6], 1.8, {color: violet, back: green, label: "get", backLabel: "Bo"});
        d.text("cache-aside: miss, 22 ms", 220, 150, red);
        if (d.t > 4.6) d.text("write-through: hit, 2 ms", 220, 174, green);
        if (d.t > 5.4) d.text("cache write fails: old value stays", 220, 198, amber);
      }
    },
    {
      seconds: 7,
      title: "The cache is down",
      note: "Cache-aside reads the database. Write-through needs a rule for the write.",
      alarm: true,
      nodes: () => ({cache: {hidden: false, color: red, caption: "Cache: down"}}),
      traffic: d => {
        d.flow(["service", "cache"], [0.2], 1, {color: violet, back: red, label: "get", backLabel: "error"});
        d.flow(["service", "database"], [1.2], 1.4, {color: violet, back: cyan, label: "get", backLabel: "Bo"});
        d.flow(["service", "database"], [3.2], 1.4, {color: violet, back: green, label: "Cy", backLabel: "ok"});
        d.flow(["service", "cache"], [4.6], 1.2, {color: amber, back: red, label: "set Cy", backLabel: "error"});
        if (d.t > 2.6) d.text("cache-aside: slower, still works", 220, 150, green);
        if (d.t > 5.6) d.text("write-through: fail or go on?", 220, 174, red);
      }
    },
    {
      seconds: 6,
      title: "The price",
      note: "Both are two writes. A failure between them leaves a stale cache.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        column(d, 215, violet, "#eeecff", "Cache-aside", ["miss after every write", "a slow read can cache old data", "cold cache loads the database"]);
        column(d, 585, amber, "#fff3cc", "Write-through", ["every write waits for both", "memory for data nobody reads", "writes need a cache fallback"]);
      }
    },
    {
      seconds: 6,
      title: "How to choose",
      note: "Cache-aside by default. Write-through if written data is read soon, often.",
      links: [],
      monitor: () => 2,
      nodes: () => gone,
      traffic: d => {
        column(d, 215, violet, "#eeecff", "Choose cache-aside when", ["reads far outnumber writes", "must work without the cache"]);
        column(d, 585, amber, "#fff3cc", "Choose write-through when", ["fresh values are read at once", "a miss after a write costs a lot"]);
      }
    }
  ]
});
