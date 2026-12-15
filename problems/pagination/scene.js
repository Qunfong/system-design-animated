const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const call = ["clients", "service", "database"];
const gone = {clients: {hidden: true}, service: {hidden: true}, database: {hidden: true}};
const ask = {color: violet, back: green};

const offsetScan = d => {
  const read = ease((d.t - 0.4) / 3.2);
  d.box(400, 170, 500, 38, {text: "order by id desc limit 20 offset 99980"});
  d.text("index, newest first", 400, 222, idle);
  d.box(400, 270, 660, 46, {fill: "#ffffff"});
  if (read > 0) d.box(70 + 270 * read, 270, 540 * read, 46, {fill: "#fde3e8", stroke: red, text: read > 0.8 ? "99,980 rows read, then dropped" : ""});
  if (d.t > 3.7) {
    d.box(672, 270, 108, 46, {fill: "#d9f7ea", stroke: green, text: "20 rows"});
    d.text("returned", 672, 320, green);
  }
};

const list = (d, x, ids, marked, tone, fill) => ids.forEach((id, i) => d.box(x, 195 + i * 34, 140, 28, {
  fill: marked.includes(id) ? fill : "#ffffff",
  stroke: marked.includes(id) ? tone : "#e3e6f1",
  text: `order ${id}`
}));

const shifted = d => {
  const inserted = d.t > 2;
  d.text("table, newest first", 400, 160, idle);
  list(d, 400, inserted ? [109, 108, 107, 106, 105, 104] : [108, 107, 106, 105, 104], inserted ? [109] : [], amber, "#fff3cc");
  d.text("page 1 showed", 150, 215, violet);
  ["108", "107", "106"].forEach((id, i) => d.box(150, 250 + i * 34, 110, 28, {
    fill: inserted && id === "106" && d.t > 3.6 ? "#fde3e8" : "#e9e6ff",
    stroke: inserted && id === "106" && d.t > 3.6 ? red : violet,
    text: id
  }));
  if (d.t < 3.6) return;
  d.text("page 2: offset 3", 650, 215, red);
  ["106", "105", "104"].forEach((id, i) => d.box(650, 250 + i * 34, 110, 28, {
    fill: id === "106" ? "#fde3e8" : "#ffffff",
    stroke: id === "106" ? red : "#e3e6f1",
    text: id
  }));
  d.text("106 shown twice", 650, 362, red);
};

const seek = d => {
  d.box(400, 170, 560, 38, {text: "where id < :cursor order by id desc limit 20"});
  d.text("index, newest first", 400, 222, idle);
  d.box(400, 290, 660, 46, {fill: "#ffffff"});
  d.box(340, 290, 540, 46, {fill: "#eef0f7", text: "99,980 rows never read"});
  if (d.t < 1) return;
  const x = lerp(400, 640, ease((d.t - 1) / 1.2));
  d.line(x, 228, x, 262, green, 4);
  if (d.t > 2.2) {
    d.box(672, 290, 108, 46, {fill: "#d9f7ea", stroke: green, text: "20 rows"});
    d.text("seek to the cursor", 640, 340, green);
  }
  if (d.t > 3.2) d.text("new orders on top do not move your position", 400, 380, violet);
};

const limits = d => {
  const rows = [
    ["next page", "cheap at any depth", green, "#d9f7ea"],
    ["jump to page 5,000", "not possible", red, "#fde3e8"],
    ["sort by total instead", "new index, new cursor", amber, "#fff3cc"],
    ["show total pages", "needs a separate count", amber, "#fff3cc"]
  ];
  rows.forEach(([wish, answer, tone, fill], i) => {
    if (d.t < 0.3 + i * 1.1) return;
    d.box(235, 175 + i * 62, 250, 42, {text: wish});
    d.line(362, 175 + i * 62, 428, 175 + i * 62, "#c9cee3", 3);
    d.box(560, 175 + i * 62, 260, 42, {fill, stroke: tone, text: answer});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A sort key that is not unique skips or repeats rows: add the id.",
    "Clients that build or parse the cursor break when you change it.",
    "A cursor is user input: validate it and keep the permission check."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Client", color: violet, metric: "20 per page"},
    service: {kind: "service", at: [400, 256], caption: "Order API", color: green, metric: ""},
    database: {kind: "database", at: [650, 204], caption: "Database", color: cyan, metric: "2,000,000 orders"}
  },
  links: [["clients", "service"], ["service", "database"]],
  monitor: {title: "ROWS READ", rest: 20, max: 100000, alarmAbove: 1000},
  steps: [
    {
      seconds: 4,
      title: "Page 1 is fast",
      note: "The list uses page numbers. The database reads 20 rows and returns 20.",
      traffic: d => d.trip(call, (d.t - 0.2) / 3.4, {...ask, label: "page=1", backLabel: "20 rows"})
    },
    {
      seconds: 5,
      title: "Page 5,000 is slow",
      note: "OFFSET cannot jump: the database reads and drops every row before the page.",
      alarm: true,
      links: [],
      monitor: t => lerp(20, 100000, ease((t - 0.4) / 3.2)),
      nodes: () => gone,
      traffic: offsetScan
    },
    {
      seconds: 6,
      title: "The rows move",
      note: "A new order arrives between two calls. Every offset now points one row off.",
      alarm: true,
      links: [],
      nodes: () => gone,
      traffic: shifted
    },
    {
      seconds: 5.5,
      title: "Continue from a cursor",
      note: "Send the last id you saw. The index goes straight there and reads 20 rows.",
      links: [],
      nodes: () => gone,
      traffic: seek
    },
    {
      seconds: 6,
      title: "What you give up",
      note: "Trade-off: a cursor only moves from where you are, in one fixed order.",
      links: [],
      nodes: () => gone,
      traffic: limits
    }
  ]
});
