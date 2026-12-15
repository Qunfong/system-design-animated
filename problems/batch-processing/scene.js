const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const mappers = ["mapA", "mapB", "mapC"];
const gone = {input: {hidden: true}, worker: {hidden: true}, mapA: {hidden: true}, mapB: {hidden: true}, mapC: {hidden: true}};
const solo = {mapA: {hidden: true}, mapB: {hidden: true}, mapC: {hidden: true}};
const parallel = {worker: {hidden: true}};
const spread = mappers.map(name => ["input", name]);
const progress = (t, over) => ease(Math.min(1, t / over));

const keyColor = {u1: violet, u2: cyan, u3: amber};

const shuffle = d => {
  d.text("map output", 170, 170, idle);
  d.text("reducer 1", 620, 175, idle);
  d.text("reducer 2", 620, 305, idle);
  const maps = [[215, "map 1: u1 u2 u1"], [275, "map 2: u2 u1 u3"], [335, "map 3: u1 u3 u3"]];
  maps.forEach(([y, text], i) => {
    if (d.t > 0.3 + i * 0.3) d.box(170, y, 260, 40, {text});
  });
  const rows = {u1: 215, u3: 265, u2: 345};
  const sends = [[215, "u1"], [215, "u2"], [275, "u2"], [275, "u1"], [275, "u3"], [335, "u1"], [335, "u3"]];
  sends.forEach(([from, key], i) => {
    if (d.t > 1.4 + i * 0.35) d.line(300, from, 495, rows[key], keyColor[key], 3);
  });
  if (d.t > 1.4) d.text("the shuffle moves data over the network", 400, 405, amber);
  if (d.t > 4.2) {
    d.box(620, 215, 250, 40, {fill: "#ffffff", stroke: violet, text: "u1: 1,1,1,1"});
    d.box(620, 265, 250, 40, {fill: "#ffffff", stroke: amber, text: "u3: 1,1,1"});
    d.box(620, 345, 250, 40, {fill: "#ffffff", stroke: cyan, text: "u2: 1,1"});
  }
};

const reduce = d => {
  d.text("reducer 1", 110, 240, idle);
  d.text("reducer 2", 110, 345, idle);
  const sums = [[215, "u1: 1+1+1+1 = 4", violet, 0.4], [265, "u3: 1+1+1 = 3", amber, 1.2], [345, "u2: 1+1 = 2", cyan, 2.2]];
  sums.forEach(([y, text, stroke, at]) => {
    if (d.t > at) d.box(380, y, 240, 40, {fill: "#d9f7ea", stroke, text});
  });
  if (d.t > 3) {
    d.line(500, 240, 600, 240, green, 3);
    d.box(680, 240, 150, 40, {fill: "#ffffff", stroke: green, text: "part-0"});
  }
  if (d.t > 3.6) {
    d.line(500, 345, 600, 345, green, 3);
    d.box(680, 345, 150, 40, {fill: "#ffffff", stroke: green, text: "part-1"});
  }
};

const skew = d => {
  const p = progress(d.t, 4.5);
  const rows = [[215, "reducer 1", 40 + 500 * p], [275, "reducer 2", 40 + 60 * Math.min(1, p * 3)], [335, "reducer 3", 40 + 80 * Math.min(1, p * 3)]];
  rows.forEach(([y, name, width], i) => {
    d.text(name, 110, y, idle);
    const done = i > 0 && p > 0.4;
    d.box(190 + width / 2, y, width, 34, {
      fill: i === 0 ? "#fde3e8" : done ? "#d9f7ea" : "#ffffff",
      stroke: i === 0 ? red : done ? green : idle,
      text: i === 0 && width > 330 ? "hot key: most rows" : done ? "done" : undefined
    });
  });
  if (d.t > 3.4) d.text("the job ends when reducer 1 ends", 400, 165, red);
  if (d.t > 5) d.text("output is only as fresh as the last run", 400, 400, amber);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "One hot key sends most rows to one reducer, and the whole job waits for it.",
    "The shuffle moves almost all map output over the network and through disk.",
    "The result is only as fresh as the last run: it never shows today's events."
  ]},
  nodes: {
    input: {kind: "database", at: [150, 260], caption: "Log, 5 TB", color: violet, metric: "5 TB"},
    worker: {kind: "service", at: [450, 260], caption: "One machine", color: green, metric: "50 MB/s"},
    mapA: {kind: "service", at: [380, 180], caption: "Map 1", color: green, metric: "chunk 1"},
    mapB: {kind: "service", at: [510, 250], caption: "Map 2", color: green, metric: "chunk 2"},
    mapC: {kind: "service", at: [640, 320], caption: "Map 3", color: green, metric: "chunk 3"}
  },
  links: [["input", "worker"]],
  monitor: {title: "JOB HOURS", rest: 1, max: 30, alarmAbove: 12},
  steps: [
    {
      seconds: 5,
      title: "One machine, 5 TB",
      note: "One machine reads 5 TB at 50 MB/s. That is over 27 hours, just to read.",
      alarm: true,
      links: [["input", "worker"]],
      monitor: () => 28,
      nodes: () => solo,
      traffic: d => d.flow(["input", "worker"], [0.3, 1.8], 3, {color: violet, back: green, label: "block", backLabel: "count"})
    },
    {
      seconds: 6,
      title: "Split and map in parallel",
      note: "The input is split into chunks. Many map tasks run at once, one per chunk.",
      links: spread,
      monitor: t => lerp(28, 1.5, progress(t, 5)),
      nodes: () => parallel,
      traffic: d => {
        d.flow(["input", "mapA"], [0.3], 4.5, {color: violet, back: green, label: "chunk 1", backLabel: "pairs"});
        d.flow(["input", "mapB"], [0.6], 4.5, {color: violet, back: green, label: "chunk 2", backLabel: "pairs"});
        d.flow(["input", "mapC"], [0.9], 4.5, {color: violet, back: green, label: "chunk 3", backLabel: "pairs"});
      }
    },
    {
      seconds: 6.5,
      title: "Shuffle: group by key",
      note: "Every pair moves over the network to the reducer that owns its key.",
      links: [],
      monitor: () => 1.5,
      nodes: () => gone,
      traffic: shuffle
    },
    {
      seconds: 5.5,
      title: "Reduce and write",
      note: "Each reducer sums the values of its keys and writes its own output file.",
      links: [],
      monitor: () => 1.5,
      nodes: () => gone,
      traffic: reduce
    },
    {
      seconds: 6,
      title: "A task fails, runs again",
      note: "A crashed task is simply rerun. The same input gives the same pairs.",
      links: spread,
      monitor: () => 1.5,
      nodes: t => ({
        worker: {hidden: true},
        mapB: t < 2.2 ? {} : t < 3.2 ? {color: red, metric: "crashed"} : {color: amber, metric: t > 5 ? "same pairs" : "rerun"}
      }),
      traffic: d => {
        d.flow(["input", "mapA"], [0.3], 3.6, {color: violet, back: green, label: "chunk 1", backLabel: "pairs"});
        d.flow(["input", "mapC"], [0.3], 3.6, {color: violet, back: green, label: "chunk 3", backLabel: "pairs"});
        d.hop(["input", "mapB"], [0.3], 3.6, {color: violet, label: "chunk 2"});
        if (d.t > 2.2 && d.t < 3.4) {
          d.block("input", "mapB", red);
          d.text("task lost", 400, 300, red);
        }
        d.flow(["input", "mapB"], [3.4], 2.4, {color: amber, back: green, label: "chunk 2", backLabel: "same pairs"});
      }
    },
    {
      seconds: 7,
      title: "The price: skew and age",
      note: "One hot key makes one reducer last. The output is only as old as the run.",
      alarm: true,
      links: [],
      monitor: t => lerp(3, 14, progress(t, 5)),
      nodes: () => gone,
      traffic: skew
    }
  ]
});
