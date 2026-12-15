const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, service: {hidden: true}, store: {hidden: true}};
const full = ["clients", "service", "store"];

const zeroRows = [
  ["u-4821", "0010 1101", 2, "zeros: 2"],
  ["u-0007", "1011 0010", 0, "zeros: 0"],
  ["u-9930", "0000 1011", 4, "zeros: 4"],
  ["u-4821", "0010 1101", 2, "same: no change"]
];

const longestRun = d => {
  d.text("hash each id, count leading zeros", 400, 160, idle);
  zeroRows.forEach(([id, hash, zeros, result], i) => {
    if (d.t < 0.4 + i * 1.1) return;
    const y = 200 + i * 45;
    d.box(120, y, 110, 34, {stroke: violet, text: id});
    d.line(175, y, 325, y, violet, 2);
    d.box(330, y, 150, 34, {text: hash});
    d.line(405, y, 500, y, violet, 2);
    d.box(590, y, 180, 34, {
      fill: zeros >= 4 ? "#d9f7ea" : "#ffffff",
      stroke: zeros >= 4 ? green : "#c9cee3",
      text: result
    });
  });
  if (d.t > 5) d.box(400, 385, 360, 34, {fill: "#d9f7ea", stroke: green, text: "longest run 4: about 2^4 = 16 ids"});
};

const regsA = [3, 5, 2, 6, 4, 3, 7, 2];
const regsB = [4, 2, 2, 5, 6, 3, 5, 3];

const registers = d => {
  d.text("each hash picks a register and keeps the larger count", 400, 160, idle);
  const row = (label, values, y, stroke, fill) => {
    d.text(label, 85, y, idle);
    values.forEach((v, i) => d.box(170 + i * 54, y, 46, 34, {fill, stroke, text: String(v)}));
  };
  if (d.t > 0.3) row("A", regsA, 205, violet, "#ffffff");
  if (d.t > 1.6) row("B", regsB, 255, violet, "#ffffff");
  if (d.t > 3) d.text("merge: keep the larger value per register", 400, 305, amber);
  if (d.t > 4) row("merged", regsA.map((v, i) => Math.max(v, regsB[i])), 355, green, "#d9f7ea");
};

const cols = {cat: [1, 4, 2], dog: [1, 3, 5]};
const events = [[1, "cat"], [1.9, "cat"], [2.8, "cat"], [3.9, "dog"], [4.8, "dog"]];

const countsAt = t => {
  const grid = [0, 1, 2].map(() => Array(6).fill(0));
  events.filter(([at]) => t >= at).forEach(([, item]) => cols[item].forEach((c, r) => grid[r][c]++));
  return grid;
};

const estimate = (grid, item) => Math.min(...cols[item].map((c, r) => grid[r][c]));

const grid = (d, counts, marked = []) => {
  counts.forEach((row, r) => {
    d.text(`h${r + 1}`, 205, 215 + r * 50, idle);
    row.forEach((v, c) => {
      const hit = marked.some(([mr, mc]) => mr === r && mc === c);
      d.box(250 + c * 52, 215 + r * 50, 46, 34, {
        fill: hit ? "#fff3cc" : v ? "#d9f7ea" : "#ffffff",
        stroke: hit ? amber : v ? green : "#c9cee3",
        text: String(v)
      });
    });
  });
};

const addCells = d => {
  d.text("3 rows, 6 cells each: one cell per row per event", 400, 160, idle);
  const counts = countsAt(d.t);
  const latest = events.filter(([at]) => d.t >= at).pop();
  const recent = latest && d.t - latest[0] < 0.7;
  grid(d, counts, recent ? cols[latest[1]].map((c, r) => [r, c]) : []);
  if (latest) d.box(95, 265, 130, 34, {stroke: violet, text: `search: ${latest[1]}`});
  d.text("top-K heap", 665, 190, idle);
  ["cat", "dog"].forEach((item, i) => {
    if (d.t >= events.find(([, name]) => name === item)[0]) {
      d.box(665, 225 + i * 45, 130, 34, {stroke: green, text: `${item} ${estimate(counts, item)}`});
    }
  });
};

const readMin = d => {
  const counts = countsAt(99);
  const asked = d.t > 0.6;
  grid(d, counts, asked ? cols.dog.map((c, r) => [r, c]) : []);
  d.box(100, 265, 160, 34, {stroke: violet, text: "how often: dog"});
  if (d.t > 2.2) d.text("h1 shared with cat: 5", 665, 215, amber);
  if (d.t > 3.4) d.box(665, 265, 150, 34, {fill: "#d9f7ea", stroke: green, text: "answer: 2"});
  if (d.t > 4.4) d.box(400, 385, 340, 34, {fill: "#fff3cc", stroke: amber, text: "min(5, 2, 2) = 2, never below true"});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 5,
  route: true,
  risk: {items: [
    "Count-min error is the same size for every term, so rare terms look big.",
    "Count-min only over-counts: an answer is never below the true count.",
    "Merge only sketches with the same hashes and size. Nothing can be un-added."
  ]},
  nodes: {
    clients: {kind: "clients", at: [110, 300], caption: "Page views", color: violet, metric: "billions"},
    service: {kind: "service", at: [380, 300], caption: "Counter", color: green, metric: ""},
    store: {kind: "database", at: [650, 300], caption: "Counters", color: cyan, metric: "set of ids"}
  },
  links: [["clients", "service"], ["service", "store"]],
  monitor: {title: "MEMORY, GB", rest: 0, max: 8, alarmAbove: 2},
  steps: [
    {
      seconds: 5.5,
      title: "Exact sets per page",
      note: "One set of ids per page. Memory grows with every new visitor.",
      alarm: true,
      monitor: t => lerp(0.1, 6, ease(t / 4)),
      nodes: t => ({store: {color: t > 3 ? red : amber, metric: t > 3 ? "800 MB / page" : "set of ids"}}),
      traffic: d => {
        d.flow(full, [0.3], 2.4, {color: violet, back: green, label: "u-4821", backLabel: "ok"});
        d.flow(full, [1.8], 2.4, {color: violet, back: green, label: "u-9930", backLabel: "ok"});
      }
    },
    {
      seconds: 6.5,
      title: "Count leading zeros",
      note: "Long zero runs are rare, so a long run means many ids. Repeats change nothing.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: longestRun
    },
    {
      seconds: 6,
      title: "Registers, merge by max",
      note: "Many registers cut the noise. Two servers merge by taking the larger values.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: registers
    },
    {
      seconds: 6.5,
      title: "Add: one cell per row",
      note: "Each event adds 1 to one cell in every row. A small heap keeps the top K.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: addCells
    },
    {
      seconds: 6.5,
      title: "Read the smallest cell",
      note: "A cell can be shared, so it can only be too high. The smallest is closest.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: readMin
    },
    {
      seconds: 6,
      title: "Tiny, but approximate",
      note: "12 KB per counter. Small counts are off a lot, and nothing can be removed.",
      monitor: () => 0,
      nodes: () => ({store: {color: green, metric: "12 KB"}}),
      traffic: d => {
        d.flow(full, [0.3], 2.4, {color: violet, back: green, label: "u-4821", backLabel: "ok"});
        if (d.t > 1) d.box(400, 160, 300, 34, {fill: "#d9f7ea", stroke: green, text: "distinct: 12 KB, about 1% off"});
        if (d.t > 2.4) d.box(400, 205, 370, 34, {fill: "#fff3cc", stroke: amber, text: "rare term: true 3, count-min says 410"});
        if (d.t > 3.8) d.box(400, 250, 400, 34, {fill: "#fde3e8", stroke: red, text: "an id seen once stays counted: no delete"});
      }
    }
  ]
});
