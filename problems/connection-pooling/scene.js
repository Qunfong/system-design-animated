const {violet, cyan, green, red, amber} = Diagram.colors;
const {ease, lerp} = Diagram;

const direct = [["clients", "service"], ["service", "database"]];
const pooled = [["clients", "service"], ["service", "pool"], ["pool", "database"]];
const toDb = ["service", "database"];
const behind = ["pool", "database"];
const call = ["clients", "service", "pool", "database"];
const noPool = {pool: {hidden: true}};

const waiting = since => since < 1.1 ? since / 2.2 : since < 2.1 ? 0.5 : 0.5 + (since - 2.1) / 2.2;

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Each instance has its own pool: 10 instances with 20 need 200 connections.",
    "A connection that is never returned leaks, and the pool slowly empties.",
    "A pooled connection can be dead after a failover or idle timeout."
  ]},
  nodes: {
    clients: {kind: "clients", at: [110, 314], caption: "Clients", color: violet, metric: ""},
    service: {kind: "service", at: [300, 282], caption: "Service", color: green, metric: ""},
    pool: {kind: "queue", at: [480, 244], caption: "Pool", color: green, metric: "20 ready", fill: 1, scale: 0.85},
    database: {kind: "database", at: [670, 204], caption: "Database", color: cyan, metric: "max 100"}
  },
  links: direct,
  monitor: {title: "FAILED REQ/S", rest: 0, max: 200, alarmAbove: 0},
  steps: [
    {
      seconds: 6.5,
      title: "A new connection each time",
      note: "Each request opens a connection, runs one 2 ms query, then closes it.",
      nodes: () => ({...noPool, database: {metric: "setup 30 ms"}}),
      traffic: d => {
        d.hop(["clients", "service"], [0.2], 0.8, {color: violet, label: "GET"});
        ["TCP", "TLS", "auth"].forEach((label, i) => d.flow(toDb, [1 + i * 1.1], 1.1, {color: amber, label}));
        d.flow(toDb, [4.3], 1.1, {color: violet, back: green, label: "SQL", backLabel: "row"});
        d.hop(["service", "clients"], [5.4], 0.9, {color: green, label: "row"});
      }
    },
    {
      seconds: 5,
      title: "Traffic spike",
      note: "300 requests at once want 300 connections. The database allows 100.",
      alarm: true,
      monitor: t => lerp(0, 200, ease(t / 2.5)),
      nodes: t => ({...noPool, clients: {metric: "300 at once"}, database: t > 1.4 ? {color: red, metric: "100 of 100", shake: true} : {color: amber, metric: "filling up"}}),
      traffic: d => d.flow(["clients", "service", "database"], [0.2, 0.9, 1.6, 2.3], 2.4, {color: violet, back: red, label: "GET", backLabel: "refused"})
    },
    {
      seconds: 4.5,
      title: "Add a connection pool",
      note: "The service opens 20 connections once and keeps them open.",
      links: pooled,
      monitor: t => lerp(200, 0, ease(t / 1.2)),
      nodes: t => ({pool: {scale: lerp(0.3, 0.85, ease(t / 0.6))}, database: {metric: "20 of 100"}}),
      traffic: d => d.flow(behind, [0.8, 1.5, 2.2], 1.6, {color: amber, back: green, label: "open", backLabel: "ok"})
    },
    {
      seconds: 5,
      title: "Borrow, query, return",
      note: "A request borrows an open connection: no setup, only the 2 ms query.",
      links: pooled,
      nodes: () => ({pool: {metric: "20 open", fill: 0.6}, database: {metric: "20 of 100"}}),
      traffic: d => d.flow(call, [0.2, 1, 1.8, 2.6], 2.2, {color: violet, back: green, label: "SQL", backLabel: "row"})
    },
    {
      seconds: 6.5,
      title: "The pool runs dry",
      note: "Trade-off: slow queries hold all 20, so callers wait and then time out.",
      alarm: true,
      links: pooled,
      monitor: t => t > 2.3 ? lerp(0, 80, ease((t - 2.3) / 1.5)) : 0,
      nodes: () => ({pool: {color: red, metric: "0 free", fill: 0}, database: {color: amber, metric: "slow queries"}}),
      traffic: d => {
        d.trip(behind, Math.min(0.5, d.t / 2), {color: amber, label: "report"});
        [0.3, 1.5, 2.7].forEach(start => {
          const progress = waiting(d.t - start);
          d.trip(["clients", "service", "pool"], progress, {color: violet, back: red, label: progress === 0.5 ? "waits" : "SQL", backLabel: "timeout"});
        });
      }
    }
  ]
});
