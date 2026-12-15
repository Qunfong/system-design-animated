const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, cache: {hidden: true}, database: {hidden: true}};
const read = ["clients", "cache"];
const miss = ["clients", "cache", "database"];
const many = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Waiters pile up if the one fetch hangs: give the lock and the wait a timeout.",
    "A lock per server still lets one query through per server.",
    "Keys with the same TTL expire together: add random jitter to the TTL."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "1,000 req/s"},
    cache: {kind: "cache", at: [400, 256], caption: "Cache", color: green, metric: "product:42"},
    database: {kind: "database", at: [650, 204], caption: "Database", color: cyan, metric: "pool 1/100"}
  },
  links: [["clients", "cache"], ["cache", "database"]],
  monitor: {title: "DB QUERIES/S", rest: 12, max: 1000, alarmAbove: 100},
  steps: [
    {
      seconds: 3.5,
      title: "Cache hits",
      note: "One popular key answers almost every request.",
      traffic: d => d.flow(read, [0, 0.5, 1, 1.5, 2], 1.4, {color: violet, back: green})
    },
    {
      seconds: 3,
      title: "The key expires",
      note: "The TTL runs out, while the traffic keeps coming.",
      nodes: t => t > 1.2 ? {cache: {color: amber, metric: "expired"}} : {},
      traffic: d => d.hop(read, [0, 0.5, 1, 1.5, 2], 1, {color: violet})
    },
    {
      seconds: 5,
      title: "Thundering herd",
      note: "Every request misses and runs the same query at the same time.",
      alarm: true,
      monitor: t => lerp(12, 1000, ease(t / 2)),
      nodes: t => ({cache: {color: idle, metric: "miss"}, database: {color: t > 1.2 ? red : amber, metric: t > 1.2 ? "pool 100/100" : "filling", shake: t > 1.6}}),
      traffic: d => d.flow(miss, many, 2.4, {color: red, label: "SELECT"})
    },
    {
      seconds: 6,
      title: "Single flight",
      note: "The first miss takes a lock and fetches. The others wait for its answer.",
      links: [],
      monitor: t => lerp(1000, 1, ease(t / 0.8)),
      nodes: () => gone,
      traffic: d => {
        const done = d.t > 3.8;
        d.text("requests for product:42", 150, 165, idle);
        [0, 1, 2, 3, 4].forEach(i => {
          if (d.t > i * 0.3) d.box(150, 200 + i * 38, 180, 30, {
            fill: done ? "#d9f7ea" : i ? "#ffffff" : "#ebe8ff",
            stroke: done ? green : i ? "#c9cee3" : violet,
            text: done ? "served" : i ? "waiting" : "has the lock"
          });
        });
        d.box(450, 200, 150, 40, {fill: d.t > 0.3 && !done ? "#fff3cc" : "#ffffff", stroke: amber, text: "lock"});
        d.box(650, 276, 130, 60, {fill: "#ffffff", stroke: cyan, text: "database"});
        if (d.t > 1.4 && !done) {
          const p = Math.min(1, (d.t - 1.4) / 1.6);
          d.box(lerp(250, 560, p), lerp(214, 276, p), 90, 26, {fill: "#ebe8ff", stroke: violet, text: "1 query"});
        }
        if (done) d.text("one query, everyone answered", 450, 360, green);
      }
    },
    {
      seconds: 5,
      title: "The fetch hangs",
      note: "If that one query is slow, every waiter is slow with it. Set a timeout.",
      alarm: true,
      monitor: () => 1,
      nodes: () => ({cache: {color: amber, metric: "locked"}, database: {color: amber, metric: "slow"}}),
      traffic: d => {
        if (d.t > 0.2) d.trip(miss, Math.min(0.5, (d.t - 0.2) / 2), {color: amber, label: "SELECT"});
        [0.8, 1.4, 2, 2.6].forEach(delay => {
          if (d.t > delay) d.trip(read, Math.min(0.5, (d.t - delay) / 1.4), {color: violet, label: "waiting"});
        });
      }
    }
  ]
});
