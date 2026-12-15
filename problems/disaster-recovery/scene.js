const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {client: {hidden: true}, app: {hidden: true}, primary: {hidden: true}, replica: {hidden: true}, backup: {hidden: true}};
const base = [["client", "app"], ["app", "primary"]];
const withReplica = [...base, ["primary", "replica"]];
const withBackup = [...withReplica, ["backup", "primary"]];

const marker = (d, at, x, text, fill, stroke) => {
  if (d.t > at) d.box(x, 250, 180, 38, {fill, stroke, text});
};

const rung = (d, at, y, text, fill, stroke) => {
  if (d.t > at) d.box(400, y, 560, 40, {fill, stroke, text});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Warm standby and active-active cost a second environment, running all day.",
    "A backup in the same account or region is lost with the data it protects.",
    "A runbook stored on the system that is down cannot be read when it matters."
  ]},
  nodes: {
    client: {kind: "clients", at: [150, 308], caption: "Users", color: violet, metric: "orders"},
    app: {kind: "service", at: [400, 256], caption: "App", color: green, metric: "v42"},
    primary: {kind: "database", at: [650, 176], caption: "Primary", color: cyan, metric: "orders ok"},
    replica: {kind: "database", at: [650, 322], caption: "Replica", color: cyan, metric: "1 copy", scale: 0.75, hidden: true},
    backup: {kind: "database", at: [200, 180], caption: "Backup", color: amber, metric: "nightly", scale: 0.75, hidden: true}
  },
  links: base,
  monitor: {title: "HOURS DOWN", rest: 0, max: 12, alarmAbove: 0},
  steps: [
    {
      seconds: 4.5,
      title: "A normal day",
      note: "Users place orders and the primary database saves them.",
      nodes: () => ({}),
      traffic: d => d.flow(["client", "app", "primary"], [0.4], 3.6, {color: violet, back: green, label: "order", backLabel: "ok"})
    },
    {
      seconds: 5.5,
      title: "A bad deploy drops a table",
      note: "Release v42 runs a bad migration and the orders table is gone.",
      alarm: true,
      monitor: t => t > 2 ? 1 : 0,
      nodes: t => ({app: {metric: "v42 live"}, primary: t > 1.6 ? {color: red, metric: "orders gone"} : {}}),
      traffic: d => {
        d.hop(["app", "primary"], [0.3], 1.6, {color: red, label: "DROP orders"});
        if (d.t > 2.2) {
          d.block("app", "primary", red);
          d.text("every order fails", 525, 190, red);
        }
      }
    },
    {
      seconds: 6,
      title: "The replica copies it",
      note: "Replication is fast, so the replica drops the table too.",
      alarm: true,
      links: withReplica,
      monitor: () => 1,
      nodes: t => ({
        primary: {color: red, metric: "orders gone"},
        replica: {hidden: false, color: t > 3 ? red : cyan, metric: t > 3 ? "orders gone" : "1 copy"}
      }),
      traffic: d => {
        d.hop(["primary", "replica"], [0.5], 2.4, {color: red, label: "DROP orders"});
        if (d.t > 3.4) d.text("a copy is not a backup", 520, 365, red);
      }
    },
    {
      seconds: 6.5,
      title: "The restore takes 11 hours",
      note: "Nobody tested the restore. It is slow, and the site is down all day.",
      alarm: true,
      links: withBackup,
      monitor: t => Math.min(11, 1 + t * 1.7),
      nodes: t => ({
        primary: {color: red, metric: t > 5 ? "restoring" : "orders gone"},
        replica: {hidden: false, color: red, metric: "orders gone"},
        backup: {hidden: false, metric: "never tested"}
      }),
      traffic: d => d.hop(["backup", "primary"], [0.4], 4.6, {color: amber, label: "restore: 11 h"})
    },
    {
      seconds: 7,
      title: "RPO, RTO and the log",
      note: "RPO is data you may lose, RTO is time down. A log replay cuts RPO.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        d.line(80, 300, 720, 300, idle, 3);
        marker(d, 0.4, 130, "02:00 backup", "#ffffff", amber);
        marker(d, 0.9, 400, "09:00 table dropped", "#ffffff", red);
        marker(d, 1.4, 670, "20:00 site is back", "#ffffff", green);
        if (d.t > 2.2) {
          d.line(130, 330, 400, 330, red, 6);
          d.text("RPO hit: 7 h of orders lost", 265, 360, red);
        }
        if (d.t > 3.4) {
          d.line(400, 330, 670, 330, amber, 6);
          d.text("RTO hit: 11 h down", 535, 390, amber);
        }
        if (d.t > 4.8) d.box(400, 185, 440, 38, {fill: "#d9f7ea", stroke: green, text: "replay log to 08:59: lose seconds"});
      }
    },
    {
      seconds: 7,
      title: "Each step costs more",
      note: "Pick the cheapest strategy that still meets your RPO and RTO.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        rung(d, 0.4, 175, "1 backup and restore: RPO hours, RTO hours, $", "#ffffff", idle);
        rung(d, 1.4, 230, "2 pilot light: RPO minutes, RTO under 1 h, $$", "#ffffff", cyan);
        rung(d, 2.4, 285, "3 warm standby: RPO seconds, RTO minutes, $$$", "#ffffff", amber);
        rung(d, 3.4, 340, "4 active-active: RPO near 0, RTO near 0, $$$$", "#ffe3e3", red);
        if (d.t > 4.8) d.text("more cost and more to keep in sync", 400, 400, red);
      }
    }
  ]
});
