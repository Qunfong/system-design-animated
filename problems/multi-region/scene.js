const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {users: {hidden: true}, us: {hidden: true}, eu: {hidden: true}};
const noEu = {eu: {hidden: true}};
const toUs = ["users", "us"];
const toEu = ["users", "eu"];
const sync = ["us", "eu"];
const back = ["eu", "us"];
const single = [["users", "us"]];
const both = [["users", "us"], ["users", "eu"], ["us", "eu"]];

const ways = (d, rows) => {
  d.text("writes in two regions: pick what you pay with", 400, 165, idle);
  rows.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 600, 44, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A failover that was never exercised often fails the first real time.",
    "After a partial network failure, two regions may both act as primary.",
    "Every write that needs far agreement pays a round trip over the ocean."
  ]},
  nodes: {
    users: {kind: "clients", at: [130, 256], caption: "Users", color: violet, metric: "far away"},
    us: {kind: "database", at: [450, 170], caption: "Region US", color: cyan, metric: "all data", scale: 0.85},
    eu: {kind: "database", at: [450, 322], caption: "Region EU", color: green, metric: "", scale: 0.85}
  },
  links: single,
  monitor: {title: "USER WAIT MS", rest: 0, max: 300, alarmAbove: 100},
  steps: [
    {
      seconds: 4.5,
      title: "One region",
      note: "Users on another continent wait 250 ms for every call.",
      alarm: true,
      monitor: () => 250,
      nodes: () => noEu,
      traffic: d => d.flow(toUs, [0.3, 1.8], 2.4, {color: violet, back: amber, label: "read", backLabel: "250 ms"})
    },
    {
      seconds: 5,
      title: "Region goes down",
      note: "One regional outage is a full outage. Backups only help after a slow restore.",
      alarm: true,
      monitor: t => t > 2 ? 300 : 250,
      nodes: t => ({eu: {hidden: true}, us: t > 2 ? {color: red, metric: "down"} : {}}),
      traffic: d => {
        d.hop(toUs, [0.3], 1.6, {color: violet, label: "read"});
        if (d.t > 2.4) {
          d.block("users", "us", red);
          d.text("no answer", 290, 195, red);
        }
      }
    },
    {
      seconds: 7,
      title: "Standby and failover",
      note: "The standby copies the log. After a crash, someone must promote it.",
      links: both,
      monitor: t => t < 2.8 ? 250 : t < 4.4 ? 300 : 20,
      alarm: true,
      nodes: t => ({
        us: t > 2.8 ? {color: red, metric: "down"} : {metric: "primary"},
        eu: t < 2.8 ? {metric: "standby, lag 2 s"} : t < 4.4 ? {color: amber, metric: "promote?"} : {metric: "primary now"}
      }),
      traffic: d => {
        d.hop(sync, [0.3, 1.5], 1.2, {color: cyan, label: "log"});
        if (d.t > 2.8 && d.t < 4.6) d.block("users", "us", red);
        if (d.t > 4.6) d.flow(toEu, [4.8], 1.8, {color: violet, back: green, label: "read", backLabel: "20 ms"});
      }
    },
    {
      seconds: 7,
      title: "Local reads",
      note: "Reads are served nearby. Writes still go to the one write region.",
      links: both,
      monitor: () => 20,
      nodes: () => ({us: {metric: "all writes"}, eu: {metric: "local reads"}, users: {metric: "near EU"}}),
      traffic: d => {
        d.flow(toEu, [0.3, 1.3], 1.4, {color: violet, back: green, label: "read", backLabel: "20 ms"});
        d.flow(toUs, [2.8], 2.8, {color: amber, back: green, label: "write", backLabel: "250 ms"});
        d.hop(sync, [5.8], 1, {color: cyan, label: "log"});
      }
    },
    {
      seconds: 7,
      title: "Writes in both regions",
      note: "Each region applies x in arrival order, so the two copies end up different.",
      alarm: true,
      links: both,
      monitor: () => 20,
      nodes: t => ({
        us: t > 4.4 ? {color: red, metric: "x = 2"} : t > 1.2 ? {metric: "x = 1"} : {metric: "x = 0"},
        eu: t > 4.4 ? {color: red, metric: "x = 1"} : t > 1.2 ? {metric: "x = 2"} : {metric: "x = 0"}
      }),
      traffic: d => {
        d.hop(toUs, [0.2], 1.2, {color: violet, label: "x = 1"});
        d.hop(toEu, [0.2], 1.2, {color: amber, label: "x = 2"});
        d.hop(sync, [2.6], 1.8, {color: violet, label: "x = 1"});
        d.hop(back, [2.6], 1.8, {color: amber, label: "x = 2"});
      }
    },
    {
      seconds: 7,
      title: "Three ways to resolve",
      note: "No free option: pay with latency, with merge rules, or with both.",
      links: [],
      monitor: () => 20,
      nodes: () => gone,
      traffic: d => {
        ways(d, [
          [0.5, 215, "home region per key: far writes cost 250 ms", "#ffffff", violet],
          [2.2, 275, "merge rules or CRDTs: no wait, but you own the merge", "#ffffff", amber],
          [3.9, 335, "consensus across regions: each write waits for a far majority", "#ffffff", cyan]
        ]);
        if (d.t > 5.4) d.text("price: latency, merge logic, or both", 400, 395, red);
      }
    }
  ]
});
