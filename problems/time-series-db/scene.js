const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {sensors: {hidden: true}, ingest: {hidden: true}, store: {hidden: true}};
const full = ["sensors", "ingest", "store"];

const chunk = (d, at, x, text, fill, stroke) => {
  if (d.t > at) d.box(x, 250, 170, 60, {fill, stroke, text});
};

const row = (d, at, y, text, fill, stroke, width = 460, x = 400) => {
  if (d.t > at) d.box(x, y, width, 38, {fill, stroke, text});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Every new label value makes a new series, and each series has its own index entry and open chunk.",
    "Never use an unbounded value, such as a user id or request id, as a label.",
    "Rollups lose detail: you cannot rebuild a raw point from a 1-hour average."
  ]},
  nodes: {
    sensors: {kind: "clients", at: [150, 308], caption: "Metrics agents", color: violet, metric: "1M points/s"},
    ingest: {kind: "service", at: [400, 256], caption: "Ingest", color: green, metric: "batches"},
    store: {kind: "database", at: [650, 204], caption: "General table", color: cyan, metric: "B-tree index"}
  },
  links: [["sensors", "ingest"], ["ingest", "store"]],
  monitor: {title: "WRITE LAG", rest: 0, max: 10, alarmAbove: 3},
  steps: [
    {
      seconds: 4.5,
      title: "Points flow in",
      note: "Every second, agents send a million metric points into one table.",
      traffic: d => d.flow(full, [0.3], 3.4, {color: violet, back: green, label: "cpu 0.42", backLabel: "ok"})
    },
    {
      seconds: 6,
      title: "Writes slow, disk grows",
      note: "Random B-tree updates cost I/O, and nothing ever deletes old rows.",
      alarm: true,
      monitor: t => Math.min(9, t * 1.8),
      nodes: t => ({
        store: {color: t > 2 ? red : amber, metric: t > 2 ? "disk 3 TB, +60 GB/day" : "index updates"},
        ingest: {metric: t > 2 ? "queue grows" : "batches"}
      }),
      traffic: d => {
        d.flow(full, [0.3, 1.8], 3.6, {color: amber, back: green, label: "cpu 0.42", backLabel: "slow ok"});
        if (d.t > 3) d.text("rows from last year still stored", 560, 150, red);
      }
    },
    {
      seconds: 6,
      title: "Chunks by time",
      note: "New points are only appended to the newest chunk, which is small.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        d.text("one chunk per day", 400, 165, idle);
        chunk(d, 0.4, 200, "day 1 (closed)", "#ffffff", idle);
        chunk(d, 1.2, 400, "day 2 (closed)", "#ffffff", idle);
        chunk(d, 2, 600, "day 3 (open)", "#d9f7ea", green);
        if (d.t > 3) {
          d.line(600, 360, 600, 285, green, 3);
          d.box(600, 380, 260, 38, {fill: "#d9f7ea", stroke: green, text: "append only, no rewrite"});
        }
        if (d.t > 4.2) d.text("a query for day 3 opens one chunk", 400, 315, idle);
      }
    },
    {
      seconds: 6.5,
      title: "Store the differences",
      note: "Steady timestamps become zeros, and zeros pack into very few bits.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        row(d, 0.3, 190, "timestamps: 1000 1010 1020 1030", "#ffffff", idle);
        row(d, 1.8, 250, "delta: 1000 +10 +10 +10", "#ffffff", violet);
        row(d, 3.3, 310, "delta of delta: 1000 +10 0 0", "#d9f7ea", green);
        row(d, 4.8, 370, "values: XOR with the last one", "#d9f7ea", green);
      }
    },
    {
      seconds: 7,
      title: "Rollups, then drop",
      note: "Coarser copies live longer. An old chunk is dropped whole, not row by row.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        d.text("retention tiers", 250, 165, idle);
        row(d, 0.4, 215, "raw 10 s: kept 7 days", "#ffffff", idle, 320, 250);
        row(d, 1.4, 275, "1 min avg: kept 30 days", "#ffffff", violet, 320, 250);
        row(d, 2.4, 335, "1 hour avg: kept 1 year", "#ffffff", green, 320, 250);
        if (d.t > 3.2) {
          const gonenow = d.t > 5.2;
          if (!gonenow) d.box(620, 255, 200, 38, {fill: d.t > 4.2 ? "#fde3e8" : "#ffffff", stroke: d.t > 4.2 ? red : idle, text: "raw day 8"});
          d.text(gonenow ? "chunk gone in one step" : "older than 7 days", 620, 310, gonenow ? green : red);
        }
      }
    },
    {
      seconds: 7,
      title: "The price: labels",
      note: "Each label combination is a series, and a user id label makes millions.",
      links: [],
      alarm: true,
      monitor: t => (t > 4 ? 9 : 0),
      nodes: () => gone,
      traffic: d => {
        d.text("series = product of label values, worst case", 400, 165, idle);
        row(d, 0.4, 215, "host (500): 500 series", "#d9f7ea", green);
        row(d, 1.6, 270, "host x endpoint (40): 20,000", "#ffffff", amber);
        row(d, 3, 325, "+ user_id (2M): 40 billion", "#fde3e8", red);
        if (d.t > 4.4) d.text("index and memory blow up", 400, 385, red);
      }
    }
  ]
});
