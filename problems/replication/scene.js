const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, service: {hidden: true}, primary: {hidden: true}, replica: {hidden: true}};
const one = [["clients", "service"], ["service", "primary"]];
const two = [...one, ["service", "replica"]];
const save = ["clients", "service", "primary"];
const fromReplica = ["clients", "service", "replica"];
const noReplica = {replica: {hidden: true}};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Other users still read old data: the lag is hidden, not removed.",
    "Reading from the primary after a write moves load back to the primary.",
    "Failover to a lagging replica loses the writes it never received."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "save, reload"},
    service: {kind: "service", at: [400, 256], caption: "Service", color: green, metric: ""},
    primary: {kind: "database", at: [650, 174], caption: "Primary", color: cyan, metric: "reads + writes", scale: 0.85},
    replica: {kind: "database", at: [650, 322], caption: "Replica", color: cyan, metric: "reads", scale: 0.85}
  },
  links: one,
  monitor: {title: "REPLICA LAG S", rest: 0, max: 10, alarmAbove: 1},
  steps: [
    {
      seconds: 4,
      title: "One database",
      note: "Every read and write lands on the same machine.",
      nodes: () => noReplica,
      traffic: d => d.flow(save, [0, 0.5, 1, 1.5, 2], 1.8, {color: violet, back: green})
    },
    {
      seconds: 5,
      title: "Add a read replica",
      note: "Writes go to the primary and are copied over. Reads go to the replica.",
      links: two,
      nodes: t => ({replica: {scale: lerp(0.3, 0.85, ease(t / 0.6))}, primary: {metric: "writes"}}),
      traffic: d => {
        d.flow(fromReplica, [0.8, 1.6, 2.4], 1.8, {color: violet, back: green, label: "read"});
        d.hop(["primary", "service", "replica"], [1.4, 2.8], 1.6, {color: cyan, label: "log"});
      }
    },
    {
      seconds: 6,
      title: "Save, then reload",
      note: "The reload reaches the replica before the change does.",
      alarm: true,
      links: two,
      monitor: t => lerp(0, 8, ease(t / 2)),
      nodes: t => ({clients: t > 4.4 ? {color: amber, metric: "where is my change?"} : {}, primary: {metric: "name = Jo"}, replica: {color: red, metric: "name = Joe"}}),
      traffic: d => {
        d.flow(save, [0.2], 2, {color: violet, back: green, label: "save Jo", backLabel: "ok"});
        d.flow(fromReplica, [2.6], 2.4, {color: violet, back: red, label: "read", backLabel: "Joe"});
      }
    },
    {
      seconds: 6,
      title: "Why: the log is behind",
      note: "The replica replays the primary's log in order, and it is behind.",
      links: [],
      monitor: () => 8,
      nodes: () => gone,
      traffic: d => {
        const head = Math.min(12, 6 + Math.floor(d.t * 1.5));
        const applied = Math.min(12, 2 + Math.floor(d.t * 0.8));
        [["primary log", 210, head, cyan], ["replica applied", 320, applied, green]].forEach(([name, y, count, color]) => {
          d.text(name, 400, y - 34, idle);
          for (let i = 0; i < 12; i++) d.box(125 + i * 50, y, 42, 40, {fill: i < count ? "#d9f7ea" : "#ffffff", stroke: i < count ? color : "#e3e6f1", text: i < count ? `${i + 1}` : ""});
        });
        d.text(`${head - applied} changes not yet visible`, 400, 385, red);
      }
    },
    {
      seconds: 5,
      title: "Read your own writes",
      note: "Shortly after a user saves, send that user's reads to the primary.",
      links: two,
      monitor: () => 8,
      nodes: () => ({clients: {metric: "sees Jo"}, primary: {metric: "name = Jo"}, replica: {color: amber, metric: "name = Joe"}, service: {metric: "Jo wrote 2 s ago"}}),
      traffic: d => d.flow(save, [0.3, 2.3], 2, {color: violet, back: green, label: "read", backLabel: "Jo"})
    }
  ]
});
