const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {app: {hidden: true}, db: {hidden: true}};
const route = ["app", "db"];
const lazyIds = ["customer 7", "customer 12", "customer 7", "customer 31", "customer 12", "customer 9"];

const log = (d, rows) => {
  d.text("query log of one page: same text, other id", 400, 160, idle);
  rows.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 480, 36, {fill, stroke, text});
  });
};

const price = d => {
  d.text("join fetch of two collections", 400, 165, idle);
  if (d.t > 0.4) d.box(150, 215, 190, 38, {fill: "#ffffff", stroke: violet, text: "100 orders"});
  if (d.t > 1.2) d.box(400, 215, 190, 38, {fill: "#ffffff", stroke: violet, text: "x 5 items"});
  if (d.t > 2) d.box(650, 215, 190, 38, {fill: "#ffffff", stroke: violet, text: "x 4 payments"});
  if (d.t > 2.8) d.box(400, 295, 520, 38, {fill: "#ffd9d9", stroke: red, text: "100 x 5 x 4 = 2000 rows back"});
  if (d.t > 4.2) d.box(400, 370, 560, 38, {fill: "#fff3cc", stroke: amber, text: "limit with a collection join: cut in memory"});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Join fetch of two collections multiplies rows: 5 items x 4 payments is 20 per order.",
    "Paging with a collection join fetch may cut the page in memory, after all rows load.",
    "Long IN lists hit size limits, so batches of 100 to 1000 ids are the safer size."
  ]},
  nodes: {
    app: {kind: "service", at: [200, 290], caption: "Orders page", color: green, metric: "pool 1/10"},
    db: {kind: "database", at: [600, 290], caption: "Database", color: cyan, metric: "0 queries"}
  },
  links: [["app", "db"]],
  monitor: {title: "QUERIES PER PAGE", rest: 1, max: 101, alarmAbove: 10},
  steps: [
    {
      seconds: 4.5,
      title: "A page of 100 orders",
      note: "One query loads the orders. Each order points to a customer.",
      monitor: () => 1,
      nodes: t => ({db: {metric: t > 2.2 ? "1 query" : "0 queries"}}),
      traffic: d => d.flow(route, [0.3], 3.6, {color: violet, back: green, label: "select orders", backLabel: "100 rows"})
    },
    {
      seconds: 7,
      title: "One more query per order",
      note: "Lazy loading asks for each customer alone. The pool runs dry.",
      alarm: true,
      monitor: t => Math.min(101, 1 + Math.floor(t * 17)),
      nodes: t => ({
        app: {color: t > 4 ? red : amber, metric: t > 4 ? "pool 10/10 busy" : "pool 6/10"},
        db: {color: t > 4 ? red : amber, metric: t > 4 ? "101 queries" : "40 queries"}
      }),
      traffic: d => lazyIds.forEach((id, i) => d.flow(route, [0.2 + i * 0.35, 3 + i * 0.35], 1.2, {color: amber, back: green, label: id, backLabel: "1 row"}))
    },
    {
      seconds: 6,
      title: "The same query, again",
      note: "Look at the log: one statement, only the id changes.",
      links: [],
      alarm: true,
      monitor: () => 101,
      nodes: () => gone,
      traffic: d => {
        log(d, [
          [0.4, 200, "select * from orders limit 100", "#ffffff", violet],
          [1.4, 245, "select * from customers where id = 7", "#fff3cc", amber],
          [2.4, 290, "select * from customers where id = 12", "#fff3cc", amber],
          [3.4, 335, "select * from customers where id = 7", "#fff3cc", amber]
        ]);
        if (d.t > 4.4) d.text("... 97 more, each one a round trip", 400, 385, red);
      }
    },
    {
      seconds: 7,
      title: "Load the ids in one batch",
      note: "Collect the customer ids, then ask once. Two queries, whatever the size.",
      monitor: t => t > 3.4 ? 2 : 1,
      nodes: t => ({app: {metric: "pool 1/10"}, db: {metric: t > 3.4 ? "2 queries" : t > 1.8 ? "1 query" : "0 queries"}}),
      traffic: d => {
        d.flow(route, [0.2], 2.6, {color: violet, back: green, label: "select orders", backLabel: "100 rows"});
        d.flow(route, [3.2], 3.4, {color: violet, back: green, label: "customers in (7,12,31,...)", backLabel: "42 rows"});
      }
    },
    {
      seconds: 7,
      title: "Join fetch has a price",
      note: "One query is not always cheaper. Rows can multiply.",
      links: [],
      alarm: true,
      monitor: () => 1,
      nodes: () => gone,
      traffic: price
    }
  ]
});
