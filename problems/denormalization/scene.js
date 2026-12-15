const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, service: {hidden: true}, database: {hidden: true}};
const page = ["clients", "service", "database"];
const get = {color: violet, back: green, label: "GET", backLabel: "50 orders"};

const joins = d => {
  [[130, "orders 50"], [310, "customers 50"], [490, "items 200"], [670, "products 200"]].forEach(([x, text], i) => {
    if (d.t < i * 0.8) return;
    d.line(x, 208, 400, 282, amber, 2);
    d.box(x, 190, 160, 36, {stroke: amber, text});
  });
  d.box(400, 300, 200, 36, {fill: "#fff3cc", stroke: amber, text: "join and sum"});
  if (d.t > 3.4) d.box(400, 375, 340, 36, {fill: "#fde3e8", stroke: red, text: "500 rows read for 50 lines"});
};

const list = (d, rows) => {
  d.text("table: order_list", 400, 160, idle);
  d.box(400, 195, 420, 32, {fill: "#eef0f7", text: "order  customer  products    total"});
  rows.forEach(([text, style], i) => d.box(400, 234 + i * 39, 420, 32, {...style, text}));
};

const stored = d => {
  list(d, [
    ["40     Ann       mug, pen      €25", {}],
    ["41     Bob       cap           €15", {}],
    ["42     Ann       bag, mug      €60", {fill: "#d9f7ea", stroke: green}]
  ].slice(0, d.t > 1.5 ? 3 : 2));
  if (d.t > 2.5) d.text("new order: insert it and its list row in one transaction", 400, 385, green);
};

const renamed = d => {
  const done = Math.floor((d.t - 1.5) / 1.2);
  const row = (id, products, total, i) => {
    const fresh = done > i;
    return [`${id}     ${fresh ? "Anna" : "Ann "}      ${products}      ${total}`, fresh ? {fill: "#d9f7ea", stroke: green} : {fill: "#fde3e8", stroke: red}];
  };
  list(d, [row(40, "mug, pen", "€25", 0), ["41     Bob       cap           €15", {}], row(42, "bag, mug", "€60", 1)]);
  d.text("customers: Ann is now Anna", 400, 357, amber);
  if (d.t > 2.5) d.box(400, 392, 420, 32, {fill: "#fff3cc", stroke: amber, text: "and 3,000 older rows of hers"});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "One missed update leaves copies that disagree, and no error tells you.",
    "One change in a source row can rewrite thousands of copied rows.",
    "Some copies must not follow: an invoice keeps the price of that day."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 310], caption: "Clients", color: violet, metric: "recent orders"},
    service: {kind: "service", at: [400, 260], caption: "Order service", color: green, metric: ""},
    database: {kind: "database", at: [650, 210], caption: "Database", color: cyan, metric: "4 tables"}
  },
  links: [["clients", "service"], ["service", "database"]],
  monitor: {title: "ROWS PER VIEW", rest: 500, max: 600, alarmAbove: 100},
  steps: [
    {
      seconds: 4.5,
      title: "The order list page",
      note: "Each view shows 50 orders with customer name, product names and total.",
      traffic: d => d.trip(page, d.t / 4.2, get)
    },
    {
      seconds: 6,
      title: "Join on every read",
      note: "Four tables, about 500 rows, joined again on every page view.",
      alarm: true,
      links: [],
      nodes: () => gone,
      traffic: joins
    },
    {
      seconds: 5.5,
      title: "Store the answer",
      note: "Copy names and total into one row when the order is written.",
      links: [],
      nodes: () => gone,
      traffic: stored
    },
    {
      seconds: 5,
      title: "Read one table",
      note: "One index range scan returns the page: 50 rows and no joins.",
      monitor: t => lerp(500, 50, ease(t / 1)),
      nodes: () => ({database: {color: green, metric: "order_list"}}),
      traffic: d => d.flow(page, [0.3, 2.4], 2, get)
    },
    {
      seconds: 7,
      title: "Update every copy",
      note: "Trade-off: Ann renames herself, and every copied row must change too.",
      alarm: true,
      links: [],
      monitor: () => 50,
      nodes: () => gone,
      traffic: renamed
    }
  ]
});
