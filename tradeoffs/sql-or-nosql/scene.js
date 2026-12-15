const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const column = (d, x, color, fill, title, rows) => {
  d.box(x, 162, 340, 36, {fill, stroke: color, text: title});
  rows.forEach((text, i) => {
    if (d.t > 0.4 + i * 0.6) d.box(x, 215 + i * 48, 340, 34, {stroke: color, text});
  });
};

const grid = (d, x, filled, color) => {
  for (let cell = 0; cell < 100; cell++) {
    const on = cell < filled;
    d.box(x - 99 + (cell % 10) * 22, 196 + Math.floor(cell / 10) * 19, 18, 15, {fill: on ? color : "#ffffff", stroke: on ? color : "#d5d9e8"});
  }
};

Diagram.run({
  risk: {items: [
    "SQL: scaling writes beyond one machine takes real work.",
    "Key-value: a query the key does not serve needs an index or a scan.",
    "Guarantees differ per product: read them, do not assume them."
  ]},
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  nodes: {},
  links: [],
  monitor: {title: "ROWS READ", rest: 1, max: 2000000, alarmAbove: 100000},
  steps: [
    {
      seconds: 4,
      title: "An order to store",
      note: "A customer, an order and 3 lines. How should they be stored?",
      traffic: d => {
        d.box(400, 170, 300, 32, {fill: "#eeecff", stroke: violet, text: "order 42  by Ann"});
        ["2 x coffee", "1 x grinder", "3 x filter"].forEach((text, i) => d.box(400, 212 + i * 36, 260, 30, {text}));
        if (d.t > 1.2) d.text("today: show order 42", 400, 345, green);
        if (d.t > 2.2) d.text("later: questions nobody has asked yet", 400, 375, amber);
      }
    },
    {
      seconds: 6,
      title: "Relational: split it",
      note: "Three tables, each fact once. Reading order 42 joins 5 rows.",
      traffic: d => {
        d.text("customers", 130, 150, idle);
        d.text("orders", 390, 150, idle);
        d.text("order_lines", 650, 150, idle);
        const joined = d.t > 2.2;
        const paint = {fill: joined ? "#d9f7ea" : "#ffffff", stroke: joined ? green : "#c9cee3"};
        if (joined) {
          d.line(205, 190, 315, 190, green, 3);
          [190, 232, 274].forEach(y => d.line(465, 190, 575, y, green, 3));
        }
        d.box(130, 190, 150, 32, {...paint, text: "7  Ann"});
        d.box(390, 190, 150, 32, {...paint, text: "42  cust 7"});
        ["42  coffee", "42  grinder", "42  filter"].forEach((text, i) => d.box(650, 190 + i * 42, 150, 32, {...paint, text}));
        if (joined) d.text("join on the keys: one order, 5 rows", 400, 350, green);
        if (d.t > 3.6) d.text("Ann renames herself: one row changes", 400, 385, idle);
      }
    },
    {
      seconds: 6,
      title: "Document: keep it whole",
      note: "One record per order. One read by key returns all of it.",
      traffic: d => {
        const read = d.t > 2;
        d.box(510, 272, 330, 210, {fill: read ? "#d9f7ea" : "#ffffff", stroke: read ? green : "#c9cee3"});
        d.text("key: order 42", 510, 188, violet);
        ["customer: Ann", "lines:", "  2 x coffee", "  1 x grinder", "  3 x filter"].forEach((text, i) => d.text(text, 510, 222 + i * 30, "#0b1020"));
        d.box(120, 272, 150, 34, {fill: "#eeecff", stroke: violet, text: "get 42"});
        if (d.t > 0.6) d.line(195, 272, 345, 272, read ? green : violet, 3);
        if (read) d.text("one read", 270, 252, green);
        if (d.t > 3.6) d.text("Ann renames herself:", 160, 340, idle);
        if (d.t > 3.6) d.text("every order holding her name", 160, 362, idle);
      }
    },
    {
      seconds: 7,
      title: "A new question",
      note: "Revenue last month. Here the key-value side has no date index.",
      alarm: true,
      monitor: t => t < 3.2 ? lerp(1, 80000, ease((t - 0.4) / 1.4)) : lerp(80000, 2000000, ease((t - 3.2) / 2.2)),
      traffic: d => {
        d.text("relational, index on date", 220, 160, violet);
        d.text("key-value, no index on date", 580, 160, amber);
        grid(d, 220, Math.round(4 * ease((d.t - 0.4) / 1.4)), violet);
        grid(d, 580, Math.round(100 * ease((d.t - 3.2) / 2.2)), red);
        if (d.t > 1.8) d.text("80,000 of 2,000,000 orders", 220, 395, violet);
        if (d.t > 5.4) d.text("all 2,000,000 documents", 580, 395, red);
      }
    },
    {
      seconds: 6,
      title: "The price",
      note: "Relational pays in write scaling. Key-value pays in new questions.",
      traffic: d => {
        column(d, 215, violet, "#eeecff", "Relational", ["joins cost work on every read", "sharding writes is your job", "cross-shard transactions hurt"]);
        column(d, 585, amber, "#fff3cc", "Key-value or document", ["new question: add index or scan", "transactions often one item only", "copied data to keep in step"]);
      }
    },
    {
      seconds: 6,
      title: "How to choose",
      note: "Start relational. Move a workload when you can name the limit you hit.",
      traffic: d => {
        column(d, 215, violet, "#eeecff", "Choose relational when", ["data is related", "you will ask new questions", "multi-row guarantees matter"]);
        column(d, 585, amber, "#fff3cc", "Choose key-value when", ["access is almost always by key", "volume is very large", "records are self-contained"]);
      }
    }
  ]
});
