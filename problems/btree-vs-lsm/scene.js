const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, service: {hidden: true}, database: {hidden: true}};
const call = ["clients", "service", "database"];
const pale = {green: "#d9f7ea", red: "#fde3e8", amber: "#fff3cc", grey: "#eef0f7"};

const ranges = ["0-16", "17-33", "34-49", "50-66", "67-83", "84-99"];
const order = [2, 5, 0, 3, 1, 4];
const keys = [47, 88, 12, 63, 30, 75];
const leafX = i => 110 + i * 116;

const randomWrites = d => {
  const slot = Math.min(5, Math.floor(d.t / 0.75));
  const written = order.slice(0, slot + 1);
  d.box(400, 168, 120, 30, {text: "root"});
  ranges.forEach((range, i) => d.line(400, 184, leafX(i), 243, "#c9cee3", 2));
  ranges.forEach((range, i) => {
    const hit = i === order[slot];
    d.box(leafX(i), 262, 100, 34, {
      fill: hit ? pale.red : written.includes(i) ? pale.amber : "#ffffff",
      stroke: hit ? red : written.includes(i) ? amber : "#c9cee3",
      text: range
    });
  });
  d.text(`insert ${keys[slot]}`, leafX(order[slot]), 302, red);
  d.text("page writes, worst case: no two inserts share a page", 400, 140, idle);
  d.text(`random page writes: up to ${slot + 1}`, 400, 360, red);
  d.text("a buffer pool may merge writes; log appends not counted", 400, 398, idle);
};

const splitting = d => {
  const split = d.t >= 1.6;
  d.box(400, 170, 150, 34, {text: split ? "root  43" : "root", fill: split && d.t < 3 ? pale.amber : "#ffffff", stroke: split && d.t < 3 ? amber : "#c9cee3"});
  if (!split) {
    d.line(400, 187, 400, 243, "#c9cee3", 2);
    d.box(400, 262, 160, 34, {fill: pale.red, stroke: red, text: "40 41 43 44"});
    d.text("leaf is full", 400, 300, red);
    d.box(130, 262, 120, 34, {fill: pale.amber, stroke: amber, text: "insert 42"});
    d.line(190, 262, 318, 262, amber, 2);
    return;
  }
  d.line(400, 187, 270, 243, "#c9cee3", 2);
  d.line(400, 187, 530, 243, "#c9cee3", 2);
  d.box(270, 262, 160, 34, {fill: pale.amber, stroke: amber, text: "40 41 42"});
  d.box(530, 262, 160, 34, {fill: pale.amber, stroke: amber, text: "43 44"});
  const writes = ["write old leaf", "write new leaf", "write parent"];
  const shown = writes.filter((text, i) => d.t > 2.2 + i * 0.7);
  shown.forEach((text, i) => d.box(200 + i * 200, 345, 180, 34, {fill: pale.red, stroke: red, text}));
  d.text(`page writes for this insert: at least ${shown.length}`, 400, 405, red);
};

const memtable = d => {
  const flushed = d.t > 4.4;
  const n = flushed ? 0 : Math.min(6, Math.floor(d.t / 0.6) + 1);
  const cursor = Math.min(5, Math.floor(d.t / 0.6));
  if (!flushed) d.text(`insert ${keys[cursor]}`, 110, 200, violet);
  d.box(330, 200, 300, 34, {text: "memtable in RAM", fill: pale.green, stroke: green});
  [...keys.slice(0, n)].sort((a, b) => a - b).forEach((key, i) => d.box(195 + i * 54, 252, 46, 28, {text: `${key}`}));
  d.box(330, 330, 300, 34, {text: "log on disk: append", fill: pale.grey});
  d.text("sequential write", 330, 365, idle);
  if (d.t > 3.6 && d.t < 4.4) d.text("memtable full: flush", 330, 160, amber);
  if (d.t > 3.6) d.line(490, 252, 570, 252, green, 3);
  if (flushed) {
    d.box(650, 252, 170, 34, {fill: pale.green, stroke: green, text: "sorted file 1"});
    d.text("one sequential write", 650, 290, green);
  }
};

const files = [["f1", "12 47"], ["f2", "30 88"], ["f3", "47 63"], ["f4", "12 75"]];

const compaction = d => {
  const old = d.t > 4.4;
  d.text("compaction rewrites the data it merges", 400, 152, amber);
  files.forEach(([name, content], i) => d.box(130 + i * 140, 200, 120, 34, {
    text: `${name}  ${content}`,
    fill: old ? "#f4f5fa" : "#ffffff",
    stroke: old ? "#e3e6f1" : "#c9cee3",
    ink: old ? "#b4bacf" : "#0b1020"
  }));
  if (d.t < 1.5) {
    d.text("4 small files, overlapping key ranges", 400, 262, idle);
    return;
  }
  files.forEach((file, i) => d.line(130 + i * 140, 218, 400, 312, d.t > 2.4 ? green : "#c9cee3", 2));
  d.box(400, 330, 250, 34, {fill: pale.green, stroke: green, text: "12 30 47 63 75 88"});
  if (d.t > 2.4) d.text("12 and 47 were in two files: the newest copy is kept", 400, 390, idle);
  if (old) d.text("old files deleted", 650, 262, idle);
};

const rows = [
  {name: "memtable", content: "30 88", bloom: null},
  {name: "file 3", content: "47 63", bloom: "bloom: no"},
  {name: "file 2", content: "75 88", bloom: "bloom: no"},
  {name: "file 1", content: "12 30", bloom: "bloom: maybe"}
];

const readPath = d => {
  const filtered = d.t >= 3.4;
  d.text("get 12", 130, 152, violet);
  d.text(filtered ? "with bloom filters" : "without bloom filters", 450, 152, filtered ? green : amber);
  rows.forEach((row, i) => {
    const y = 195 + i * 50;
    const checked = d.t >= 0.4 + i * 0.7;
    const last = i === 3;
    d.box(130, y, 120, 34, {text: row.name});
    d.box(280, y, 120, 34, {text: row.content});
    if (filtered && row.bloom) d.box(440, y, 150, 34, {text: row.bloom, fill: pale.grey, stroke: row.bloom === "bloom: no" ? idle : amber});
    let verdict = null;
    if (filtered) verdict = last ? (d.t >= 4.4 ? "found" : null) : (row.bloom ? "skipped" : "miss");
    else if (checked) verdict = last ? "found" : "miss";
    if (verdict) {
      const good = verdict === "found";
      d.box(620, y, 120, 34, {text: verdict, fill: good ? pale.green : verdict === "skipped" ? pale.grey : pale.red, stroke: good ? green : verdict === "skipped" ? "#c9cee3" : red});
    }
  });
  const reads = filtered ? (d.t >= 3.6 ? 1 : 3) : rows.slice(1).filter((row, i) => d.t >= 1.1 + i * 0.7).length;
  d.text(`disk reads: ${reads}`, 400, 398, filtered ? green : red);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A read may check the memtable and several files; bloom filters help point lookups, not range scans.",
    "Compaction rewrites the same data several times and can spike disk I/O and p99 latency.",
    "A delete is a marker: the space comes back only when compaction reaches it."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Producers", color: violet, metric: "5,000 rows/s"},
    service: {kind: "service", at: [400, 256], caption: "Ingest", color: green, metric: "writes only"},
    database: {kind: "database", at: [650, 204], caption: "Database", color: cyan, metric: "B-tree"}
  },
  links: [["clients", "service"], ["service", "database"]],
  monitor: {title: "RANDOM WRITES/S", rest: 100, max: 5000, alarmAbove: 1000},
  steps: [
    {
      seconds: 4,
      title: "Ingest 5,000 rows/s",
      note: "Small table, hot pages in RAM: few random writes reach the disk.",
      traffic: d => d.flow(call, [0.2, 1.6], 1.8, {color: violet, back: green, label: "row", backLabel: "ok"})
    },
    {
      seconds: 5.5,
      title: "B-tree: random page writes",
      note: "Bigger than RAM: random keys mean up to one random page write per insert.",
      alarm: true,
      links: [],
      monitor: t => lerp(100, 5000, ease(t / 3)),
      nodes: () => gone,
      traffic: randomWrites
    },
    {
      seconds: 5.5,
      title: "Splits add page writes",
      note: "A full leaf splits: old leaf, new leaf and parent are all written.",
      alarm: true,
      links: [],
      monitor: () => 5000,
      nodes: () => gone,
      traffic: splitting
    },
    {
      seconds: 6.5,
      title: "LSM: append, then flush",
      note: "Writes go to a log and a sorted memtable; a full memtable becomes one file.",
      links: [],
      monitor: t => lerp(5000, 100, ease(t / 1.5)),
      nodes: () => gone,
      traffic: memtable
    },
    {
      seconds: 6,
      title: "Compaction merges files",
      note: "Background merges keep the file count low and drop old versions.",
      links: [],
      nodes: () => gone,
      traffic: compaction
    },
    {
      seconds: 7,
      title: "The price: reads",
      note: "A read may check many files; bloom filters skip most without the key.",
      links: [],
      nodes: () => gone,
      traffic: readPath
    }
  ]
});
