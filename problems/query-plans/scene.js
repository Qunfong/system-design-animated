const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {client: {hidden: true}, app: {hidden: true}, db: {hidden: true}};
const full = ["client", "app", "db"];
const fills = {white: "#ffffff", red: "#fde3e8", amber: "#fff3cc", green: "#d9f7ea"};

const rows = (d, heading, list) => {
  d.text(heading, 400, 150, idle);
  list.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 460, 38, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "explain analyze runs the query: on a write, wrap it in a transaction and roll back.",
    "The plan changes with data volume and parameters, so check it on production-size data.",
    "The planner may be right to skip an index when the query matches many rows."
  ]},
  nodes: {
    client: {kind: "clients", at: [150, 308], caption: "Client", color: violet, metric: "orders of one day"},
    app: {kind: "service", at: [400, 256], caption: "Order service", color: green, metric: "same query"},
    db: {kind: "database", at: [650, 204], caption: "Database", color: cyan, metric: "5,000 rows"}
  },
  links: [["client", "app"], ["app", "db"]],
  monitor: {title: "QUERY TIME (ms)", rest: 5, max: 12000, alarmAbove: 500},
  steps: [
    {
      seconds: 4,
      title: "Fast in development",
      note: "One day of orders: 5 ms on a small table.",
      monitor: () => 5,
      traffic: d => d.flow(full, [0.3], 3.2, {color: violet, back: green, label: "orders of 5 Jan", backLabel: "12 rows"})
    },
    {
      seconds: 6,
      title: "12 seconds in production",
      note: "Same query, big table. An index on created_at exists, and the team guesses.",
      alarm: true,
      monitor: t => t > 3 ? 12000 : 5,
      nodes: t => ({db: {color: t > 3 ? red : cyan, metric: "20,000,000 rows"}, app: {metric: t > 3 ? "waits 12 s" : "same query"}}),
      traffic: d => d.flow(full, [0.3], 5, {color: amber, back: red, label: "orders of 5 Jan", backLabel: "48,000 rows"})
    },
    {
      seconds: 6.5,
      title: "Ask for the plan",
      note: "explain analyze shows every node. Read it from the innermost one outwards.",
      links: [],
      alarm: true,
      monitor: () => 12000,
      nodes: () => gone,
      traffic: d => {
        rows(d, "read from the bottom up", [
          [3.6, 200, "3. Sort  actual 48,000 rows", fills.white, idle],
          [2.4, 255, "2. Hash Join  actual 48,000 rows", fills.white, idle],
          [1.2, 310, "1. Seq Scan orders  reads 20,000,000", fills.red, red]
        ]);
        if (d.t > 0.3) d.box(400, 375, 460, 38, {fill: fills.amber, stroke: amber, text: "explain analyze select ... (it runs it)"});
      }
    },
    {
      seconds: 6.5,
      title: "Estimate against actual",
      note: "Estimated 20 rows, got 48,000. A function wraps the column.",
      links: [],
      alarm: true,
      monitor: () => 12000,
      nodes: () => gone,
      traffic: d => rows(d, "the Seq Scan node, in detail", [
        [0.3, 200, "Seq Scan orders  estimate 20 rows", fills.white, idle],
        [1.5, 255, "actual 48,000 rows: big gap", fills.red, red],
        [3, 310, "filter: date(created_at) = day", fills.amber, amber],
        [4.5, 365, "index on created_at is not usable", fills.red, red]
      ])
    },
    {
      seconds: 6.5,
      title: "Rewrite the condition",
      note: "Compare the bare column to a range. The index fits, and the plan changes.",
      links: [],
      monitor: t => t > 4.5 ? 40 : 12000,
      nodes: () => gone,
      traffic: d => rows(d, "after the rewrite", [
        [0.3, 195, "created_at >= day and < next day", fills.white, violet],
        [1.8, 250, "Index Scan on created_at", fills.green, green],
        [3.2, 305, "estimate 48,000, actual 48,000", fills.green, green],
        [4.5, 360, "40 ms instead of 12 s", fills.green, green]
      ])
    },
    {
      seconds: 6.5,
      title: "What it costs",
      note: "A plan is a snapshot. It depends on statistics, data and parameters.",
      links: [],
      monitor: () => 40,
      nodes: () => gone,
      traffic: d => rows(d, "read plans with care", [
        [0.3, 195, "analyze on insert/update: use rollback", fills.amber, amber],
        [1.8, 250, "plan flips with data and parameters", fills.amber, amber],
        [3.2, 305, "stale statistics: bad join order", fills.red, red],
        [4.6, 360, "low selectivity: seq scan can win", fills.amber, amber]
      ])
    }
  ]
});
