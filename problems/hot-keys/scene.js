const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const toA = ["clients", "router", "a"];
const toB = ["clients", "router", "b"];
const toC = ["clients", "router", "c"];
const gone = {clients: {hidden: true}, router: {hidden: true}, a: {hidden: true}, b: {hidden: true}, c: {hidden: true}};

const BASE = 395, UNIT = 1.6;

const bars = (d, values) => {
  d.line(60, BASE - 100 * UNIT, 740, BASE - 100 * UNIT, red, 2);
  d.text("capacity", 100,BASE - 100 * UNIT - 14, red);
  d.line(60, BASE + 2, 740, BASE + 2, "#c9cee3", 2);
  values.forEach((value, i) => {
    const height = Math.max(8, value * UNIT * ease(d.t / 1.2)), x = 170 + i * 160, hot = value > 100;
    d.box(x, BASE - height / 2, 90, height, {fill: hot ? "#fde3e8" : "#d9f7ea", stroke: hot ? red : green});
    d.text(`shard ${i + 1}`, x, 411, hot ? red : idle);
    if (hot && d.t > 1.2) d.text(`needs ${value}%`, x, BASE - height - 14, red);
  });
};

const example = d => d.text("example load, % of one shard", 250, 150, idle);

const part = (d, at, y, text, fill, stroke) => {
  if (d.t > at) d.box(210, y, 220, 38, {fill, stroke, text});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Split only keys you know are hot: you need detection, or a list kept by hand.",
    "A sum read from several shards is not an atomic snapshot of the count.",
    "Caching a hot key helps reads only. Writes to the same key still hit one shard."
  ]},
  nodes: {
    clients: {kind: "clients", at: [110, 308], caption: "Clients", color: violet, metric: "likes"},
    router: {kind: "service", at: [300, 256], caption: "Router", color: green, metric: "hash(key)"},
    a: {kind: "database", at: [480, 322], caption: "Shard 1", color: cyan, metric: "33%", scale: 0.8},
    b: {kind: "database", at: [600, 250], caption: "Shard 2", color: cyan, metric: "33%", scale: 0.8},
    c: {kind: "database", at: [720, 178], caption: "Shard 3", color: cyan, metric: "33%", scale: 0.8}
  },
  links: [["clients", "router"], ["router", "a"], ["router", "b"], ["router", "c"]],
  monitor: {title: "BUSIEST SHARD %", rest: 35, max: 150, alarmAbove: 80},
  steps: [
    {
      seconds: 5.5,
      title: "Keys spread evenly",
      note: "Hash sharding sends each key to one shard, so many keys give an even load.",
      traffic: d => {
        example(d);
        d.flow(toA, [0.2, 3.4], 2.1, {color: violet, back: green, label: "post:3", backLabel: "ok"});
        d.flow(toB, [1.3, 4.5], 2.1, {color: violet, back: green, label: "post:5", backLabel: "ok"});
        d.flow(toC, [2.4, 5.6], 2.1, {color: violet, back: green, label: "post:7", backLabel: "ok"});
      }
    },
    {
      seconds: 5.5,
      title: "One post goes viral",
      note: "Every like on post:9 hits one key, so one shard takes nearly all writes.",
      alarm: true,
      monitor: t => lerp(35, 140, ease(t / 2.5)),
      nodes: t => ({
        a: {metric: "5%"},
        b: {metric: "5%"},
        c: {color: red, metric: t > 1.5 ? "overloaded" : "70%", shake: t > 2}
      }),
      traffic: d => {
        example(d);
        d.flow(toC, [0, 0.7, 1.4, 2.1, 2.8, 3.5], 2.2, {color: violet, back: red, label: "post:9", backLabel: "slow"});
      }
    },
    {
      seconds: 5.5,
      title: "More shards do not help",
      note: "Resharding spreads the other keys. The hot key still lives on one shard.",
      alarm: true,
      links: [],
      monitor: () => 140,
      nodes: () => gone,
      traffic: d => {
        d.text("4 shards after resharding (example load)", 300, 160, idle);
        bars(d, [8, 8, 8, 150]);
      }
    },
    {
      seconds: 6,
      title: "Split the hot key",
      note: "Writes pick a random suffix, so post:9 becomes three keys spread over shards.",
      monitor: t => lerp(140, 40, ease(t / 2)),
      nodes: () => ({router: {metric: "key + suffix"}, a: {metric: "34%"}, b: {metric: "33%"}, c: {metric: "33%"}}),
      traffic: d => {
        example(d);
        d.flow(toA, [0.2, 3.4], 2.1, {color: violet, back: green, label: "post:9#0", backLabel: "ok"});
        d.flow(toB, [1.3, 4.5], 2.1, {color: violet, back: green, label: "post:9#1", backLabel: "ok"});
        d.flow(toC, [2.4, 5.6], 2.1, {color: violet, back: green, label: "post:9#2", backLabel: "ok"});
      }
    },
    {
      seconds: 6,
      title: "Reads sum the parts",
      note: "A read fetches every part and adds them up to get the count.",
      links: [],
      monitor: () => 40,
      nodes: () => gone,
      traffic: d => {
        d.text("read post:9 (example counts)", 210, 160, idle);
        part(d, 0.4, 195, "post:9#0 = 4,120", "#ffffff", "#c9cee3");
        part(d, 1.2, 245, "post:9#1 = 4,090", "#ffffff", "#c9cee3");
        part(d, 2, 295, "post:9#2 = 4,230", "#ffffff", "#c9cee3");
        if (d.t > 2.8) {
          [195, 245, 295].forEach(y => d.line(322, y, 450, 245, "#c9cee3", 3));
          d.box(570, 245, 230, 44, {fill: "#d9f7ea", stroke: green, text: "sum = 12,440"});
        }
        if (d.t > 4) d.text("3 lookups instead of 1", 400, 355, amber);
      }
    },
    {
      seconds: 6,
      title: "Price: reads fan out",
      note: "Writes spread, but every read touches all parts and gets a non-atomic sum.",
      links: [],
      monitor: () => 40,
      nodes: () => gone,
      traffic: d => {
        [
          [0.3, 185, "reads: 1 lookup becomes 3, wait for slowest", amber],
          [1.6, 245, "needs a hot key list: detect, then split", amber],
          [2.9, 305, "the sum is not one atomic snapshot", red]
        ].forEach(([at, y, text, stroke]) => {
          if (d.t > at) d.box(400, y, 520, 40, {stroke, text});
        });
        if (d.t > 4.2) d.text("read-hot key: local cache or replicas, no split", 400, 372, idle);
      }
    }
  ]
});
