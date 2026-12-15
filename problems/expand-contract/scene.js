const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, v1: {hidden: true}, v2: {hidden: true}, db: {hidden: true}};
const viaOld = ["clients", "v1", "db"];
const viaNew = ["clients", "v2", "db"];

const NEW = {fill: "#d9f7ea", stroke: green};
const EMPTY = {fill: "#f1f3f9", stroke: "#c9cee3", ink: idle};
const PLAIN = {};

const table = (d, columns, rows) => {
  columns.forEach(([x, name, look]) => d.box(x, 160, 150, 30, {fill: "#ede9ff", stroke: violet, ...look, text: name}));
  rows.forEach((cells, row) => cells.forEach(([text, look], col) => {
    if (text !== null) d.box(columns[col][0], 200 + row * 38, 150, 32, {...look, text});
  }));
};

const kept = [[220, "id"], [400, "name"], [580, "full_name"]];

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Dual write can drift: any writer that skips the new column leaves it stale.",
    "Dropping the old column cannot be rolled back: keep a backup first.",
    "A big backfill locks rows and lags replicas: copy in small batches."
  ]},
  nodes: {
    clients: {kind: "clients", at: [110, 300], caption: "Clients", color: violet, metric: "users"},
    v1: {kind: "service", at: [330, 322], caption: "App v1", color: green, metric: "reads name"},
    v2: {kind: "service", at: [330, 176], caption: "App v2", color: green, metric: "", hidden: true},
    db: {kind: "database", at: [620, 250], caption: "Database", color: cyan, metric: "users.name"}
  },
  links: [["clients", "v1"], ["v1", "db"]],
  monitor: {title: "ERROR RATE %", rest: 0, max: 60, alarmAbove: 5},
  steps: [
    {
      seconds: 5,
      title: "Rename a column, live",
      note: "users.name must become users.full_name, with zero downtime.",
      traffic: d => d.flow(viaOld, [0.2, 2.4], 2.2, {color: violet, back: green, label: "GET user", backLabel: "Ada L."})
    },
    {
      seconds: 6,
      title: "Rename in one deploy",
      note: "A rolling deploy runs both versions at once. v1 still asks for name.",
      alarm: true,
      links: [["clients", "v1"], ["clients", "v2"], ["v1", "db"], ["v2", "db"]],
      monitor: t => lerp(0, 45, ease(t / 3)),
      nodes: () => ({v1: {color: red, metric: "reads name"}, v2: {hidden: false}, db: {metric: "users.full_name"}}),
      traffic: d => {
        d.flow(viaOld, [0.3, 2.6], 2.2, {color: violet, back: red, label: "GET user", backLabel: "500"});
        d.flow(viaNew, [1.4, 3.7], 2.2, {color: violet, back: green, label: "GET user", backLabel: "Ada L."});
      }
    },
    {
      seconds: 6.5,
      title: "Expand: add, write both",
      note: "Add the new column as nullable. New code writes both, reads the old.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        const added = d.t > 0.6, fresh = d.t > 2.4;
        const rows = [["1", "Ada L."], ["2", "Bo K."], ["3", "Cy M."]].map(([id, name]) => [[id, PLAIN], [name, PLAIN], ["null", EMPTY]]);
        if (fresh) rows.push([["4", PLAIN], ["Di N.", PLAIN], ["Di N.", NEW]]);
        table(d, added ? [kept[0], kept[1], [580, "full_name", NEW]] : kept.slice(0, 2), added ? rows : rows.map(row => row.slice(0, 2)));
        if (d.t > 3.4) d.text("v1: reads and writes name", 400, 372, idle);
        if (d.t > 4.4) d.text("v2: writes both, reads name", 400, 398, green);
      }
    },
    {
      seconds: 7,
      title: "Backfill, switch reads",
      note: "v1 writes only name, so backfill after it is gone. Then reads use full_name.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        const names = ["Ada L.", "Bo K.", "Cy M.", "Di N."];
        const rows = names.map((name, i) => [[`${i + 1}`, PLAIN], [name, PLAIN], d.t > 0.8 + i * 0.8 ? [name, NEW] : ["null", EMPTY]]);
        table(d, [kept[0], kept[1], [580, "full_name", NEW]], rows);
        d.text(d.t > 4.4 ? "reads: full_name" : "backfill in small batches", 400, 372, d.t > 4.4 ? green : amber);
        if (d.t > 5.4) d.text("name is still written, in case of rollback", 400, 398, idle);
      }
    },
    {
      seconds: 6,
      title: "Contract: drop the old",
      note: "Stop writing name, then drop it. The drop cannot be rolled back.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        const dropped = d.t > 3.2;
        const names = ["Ada L.", "Bo K.", "Cy M.", "Di N."];
        const doomed = d.t > 1 && !dropped ? {fill: "#fde3e8", stroke: red} : PLAIN;
        if (dropped) {
          table(d, [[300, "id"], [500, "full_name", NEW]], names.map((name, i) => [[`${i + 1}`, PLAIN], [name, NEW]]));
          d.text("done: one column, one source of truth", 400, 372, green);
        } else {
          table(d, [kept[0], [400, "name", d.t > 1 ? doomed : PLAIN], [580, "full_name", NEW]], names.map((name, i) => [[`${i + 1}`, PLAIN], [name, doomed], [name, NEW]]));
          d.text(d.t > 1 ? "no running version reads or writes name" : "check: who still uses name?", 400, 372, d.t > 1 ? red : amber);
        }
      }
    },
    {
      seconds: 6.5,
      title: "Price: several releases",
      note: "One rename became five steps, and the columns can drift until the last.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        ["add col", "backfill", "read new", "stop old", "drop col"].forEach((text, i) => {
          if (d.t > i * 0.4) {
            d.text(`step ${i + 1}`, 110 + i * 145, 165, idle);
            d.box(110 + i * 145, 205, 130, 38, {stroke: violet, text});
          }
          if (d.t > i * 0.4 + 0.2 && i < 4) d.line(177 + i * 145, 205, 187 + i * 145, 205, "#c9cee3", 3);
        });
        if (d.t > 2.4) d.text("each step is its own change, checked before the next", 400, 268, amber);
        if (d.t > 3.6) d.text("until step 5 both columns exist and can differ", 400, 312, red);
        if (d.t > 4.8) d.text("an old writer that skips full_name leaves it stale", 400, 356, red);
      }
    }
  ]
});
