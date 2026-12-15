const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, cache: {hidden: true}, database: {hidden: true}};
const read = ["clients", "cache"];
const miss = ["clients", "cache", "database"];
const write = ["database", "cache"];
const get = {color: violet, back: green, label: "GET"};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A slow read can put the old value back after the delete: keep a TTL.",
    "If the delete fails, the cache stays wrong: retry it, or use the change log.",
    "Deleting a very popular key sends every reader to the database at once."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: ""},
    cache: {kind: "cache", at: [400, 256], caption: "Cache", color: green, metric: "price €10"},
    database: {kind: "database", at: [650, 204], caption: "Database", color: cyan, metric: "price €10"}
  },
  links: [["clients", "cache"], ["cache", "database"]],
  monitor: {title: "STALE READS/S", rest: 0, max: 500, alarmAbove: 50},
  steps: [
    {
      seconds: 3.5,
      title: "Reads hit the cache",
      note: "Cache and database agree, so reads are cheap and correct.",
      traffic: d => d.flow(read, [0.2, 1.6], 1.6, {...get, backLabel: "€10"})
    },
    {
      seconds: 4,
      title: "The price changes",
      note: "The new price is written to the database. Nobody tells the cache.",
      nodes: t => ({database: t > 1.6 ? {color: amber, metric: "price €12"} : {}}),
      traffic: d => d.hop(["clients", "cache", "database"], [0.2], 1.8, {color: amber, label: "UPDATE €12"})
    },
    {
      seconds: 4,
      title: "Stale reads",
      note: "Every reader still gets the old price, until the TTL runs out.",
      alarm: true,
      monitor: t => lerp(0, 500, ease(t / 2)),
      nodes: () => ({cache: {color: red, metric: "price €10", shake: true}, database: {metric: "price €12"}}),
      traffic: d => d.flow(read, [0.2, 0.9, 1.6, 2.3], 1.5, {color: violet, back: red, backLabel: "€10"})
    },
    {
      seconds: 6,
      title: "Delete on write",
      note: "After the database commit, delete the key. The next read refills it.",
      monitor: t => lerp(500, 0, ease(t / 1)),
      nodes: t => ({database: {metric: "price €12"}, cache: t < 1.6 ? {color: red} : t < 4 ? {color: amber, metric: "empty"} : {metric: "price €12"}}),
      traffic: d => {
        d.hop(write, [0.3], 1.3, {color: amber, label: "DEL"});
        d.flow(miss, [2.2], 3, {...get, backLabel: "€12"});
      }
    },
    {
      seconds: 9,
      title: "The race that remains",
      note: "A slow reader can write the old value back after the delete.",
      alarm: true,
      links: [],
      nodes: () => gone,
      monitor: t => t > 7 ? 500 : 0,
      traffic: d => {
        d.text("reader", 230, 160, violet);
        d.text("writer", 570, 160, amber);
        d.line(400, 150, 400, 345, "#c9cee3", 2);
        const events = [
          [0.4, 230, 190, "miss in cache", violet],
          [1.6, 230, 225, "read database: €10", violet],
          [3, 570, 260, "write €12, commit", amber],
          [4.4, 570, 295, "delete the key", amber],
          [5.8, 230, 330, "set cache: €10", red]
        ];
        events.forEach(([at, x, y, name, color]) => {
          if (d.t > at) d.box(x, y, 240, 30, {fill: color === red ? "#fde3e8" : "#ffffff", stroke: color, text: name});
        });
        if (d.t > 7) d.box(400, 383, 380, 32, {fill: "#fde3e8", stroke: red, text: "cache says €10, database says €12"});
      }
    }
  ]
});
