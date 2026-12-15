const {violet, cyan, green, red, amber} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, service: {hidden: true}, database: {hidden: true}};
const rows = ["ann@", "bob@", "eve@", "kim@", "max@", "sam@", "tom@", "zoe@"];

const table = (d, highlight, done) => {
  d.text("table: orders", 400, 140, "#687089");
  rows.forEach((email, i) => {
    const active = i === highlight;
    d.box(400, 170 + i * 31, 300, 27, {
      fill: active ? (i === 7 ? "#d9f7ea" : "#fde3e8") : i < done ? "#eef0f7" : "#ffffff",
      stroke: active ? (i === 7 ? green : red) : "#e3e6f1",
      text: `row ${i + 1}   ${email}`
    });
  });
};

const tree = (d, lit) => {
  const on = step => lit >= step;
  const node = (x, y, w, text, step) => d.box(x, y, w, 34, {
    fill: on(step) ? "#d9f7ea" : "#ffffff",
    stroke: on(step) ? green : "#c9cee3",
    text
  });
  [[200, 1], [400, 1], [600, 9]].forEach(([x, step]) => d.line(400, 180, x, 246, x === 600 && on(2) ? green : "#c9cee3", 3));
  [480, 580, 690].forEach(x => d.line(600, 260, x, 318, x === 690 && on(3) ? green : "#c9cee3", 3));
  d.line(690, 344, 690, 385, on(4) ? green : "#c9cee3", 3);
  node(400, 168, 150, "h  |  q", 1);
  node(200, 260, 110, "a to g", 9);
  node(400, 260, 110, "h to p", 9);
  node(600, 260, 110, "q to z", 2);
  node(480, 332, 86, "sam", 9);
  node(580, 332, 86, "tom", 9);
  node(690, 332, 86, "zoe", 3);
  node(690, 398, 120, "row 8", 4);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  risk: {items: [
    "Every insert and update also writes every index on the table.",
    "Wrong column order in a composite index: the query cannot use it.",
    "A function on the column, such as lower(email), bypasses a plain index."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "search by email"},
    service: {kind: "service", at: [400, 256], caption: "Order service", color: green, metric: "50 QPS"},
    database: {kind: "database", at: [650, 204], caption: "Database", color: cyan, metric: "10,000,000 rows"}
  },
  links: [["clients", "service"], ["service", "database"]],
  monitor: {title: "ROWS READ", rest: 1, max: 10000000, alarmAbove: 1000},
  steps: [
    {
      seconds: 4,
      title: "Find one order",
      note: "where email = 'zoe@' on a table with ten million rows.",
      traffic: d => d.trip(["clients", "service", "database"], d.t / 3.8, {color: violet, back: green, label: "zoe@"})
    },
    {
      seconds: 5,
      title: "Full table scan",
      note: "No index: the database reads row after row until it has seen them all.",
      alarm: true,
      links: [],
      monitor: t => lerp(1, 10000000, ease(t / 4.4)),
      nodes: () => gone,
      traffic: d => {
        const row = Math.min(7, Math.floor(d.t * 1.8));
        table(d, row, row);
      }
    },
    {
      seconds: 4,
      title: "Add a B-tree index",
      note: "create index on orders (email): the values, kept sorted in a tree.",
      links: [],
      monitor: () => 1,
      nodes: () => gone,
      traffic: d => tree(d, 0)
    },
    {
      seconds: 5,
      title: "Walk the tree",
      note: "Root, branch, leaf, row: a few reads instead of ten million.",
      links: [],
      monitor: () => 1,
      nodes: () => gone,
      traffic: d => {
        tree(d, Math.floor(d.t));
        d.text("looking for zoe@", 180, 168, green);
      }
    },
    {
      seconds: 4.5,
      title: "The price",
      note: "Trade-off: one insert is now two writes, the table and the index.",
      links: [],
      monitor: () => 1,
      nodes: () => gone,
      traffic: d => {
        tree(d, 0);
        const written = d.t > 1.2;
        d.box(180, 398, 210, 34, {fill: "#fff3cc", stroke: amber, text: "1. insert into table"});
        if (written) d.box(430, 398, 210, 34, {fill: "#fff3cc", stroke: amber, text: "2. update index"});
        if (written) d.box(690, 332, 86, 34, {fill: "#fff3cc", stroke: amber, text: "+ zed"});
      }
    }
  ]
});
