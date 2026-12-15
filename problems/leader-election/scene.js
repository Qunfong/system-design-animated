const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const part = (d, from, to) => (d.t - from) / (to - from);
const work = [["a", "db"], ["b", "db"]];
const all = [["a", "db"], ["b", "db"], ["a", "store"], ["b", "store"]];

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A paused leader cannot know that its lease ran out in the meantime.",
    "Fencing does not protect an external API that cannot check the epoch.",
    "A short TTL fails over fast but flaps on a slow network."
  ]},
  nodes: {
    a: {kind: "service", at: [140, 262], caption: "Scheduler A", color: green, metric: ""},
    b: {kind: "service", at: [660, 262], caption: "Scheduler B", color: cyan, metric: ""},
    store: {kind: "database", at: [470, 182], caption: "Lease store", color: violet, metric: "free"},
    db: {kind: "database", at: [330, 322], caption: "Billing DB", color: cyan, metric: ""}
  },
  links: all,
  monitor: {title: "DUPLICATE INVOICES", rest: 0, max: 600, alarmAbove: 0},
  steps: [
    {
      seconds: 4,
      title: "One scheduler",
      note: "It writes the nightly invoices. If it dies, nobody does.",
      links: [["a", "db"]],
      nodes: () => ({b: {hidden: true}, store: {hidden: true}}),
      traffic: d => d.trip(["a", "db"], part(d, 0.4, 3.4), {color: violet, back: green, label: "invoices", backLabel: "ok"})
    },
    {
      seconds: 4.5,
      title: "Run two copies",
      note: "Now both run the job: every customer gets two invoices.",
      alarm: true,
      links: work,
      monitor: t => lerp(0, 500, ease((t - 1.8) / 1.2)),
      nodes: t => ({store: {hidden: true}, db: {color: t > 2 ? red : cyan, metric: t > 2 ? "2 per customer" : ""}}),
      traffic: d => {
        d.trip(["a", "db"], part(d, 0.4, 3.6), {color: violet, back: green, label: "invoices", backLabel: "ok"});
        d.trip(["b", "db"], part(d, 0.8, 4), {color: red, label: "invoices", backLabel: "ok"});
      }
    },
    {
      seconds: 6,
      title: "Add a lease",
      note: "A takes a 10 s lease and renews it. Only the lease holder runs the job.",
      nodes: t => ({
        a: {metric: t > 2.2 ? "leader, epoch 1" : ""},
        b: {metric: t > 3 ? "standby" : "", color: t > 3 ? idle : cyan},
        store: {metric: t > 1.2 ? "A, TTL 10 s" : "free"}
      }),
      traffic: d => {
        d.trip(["a", "store"], part(d, 0.2, 2.2), {color: violet, back: green, label: "acquire", backLabel: "epoch 1"});
        d.trip(["b", "store"], part(d, 1, 3), {color: violet, back: amber, label: "acquire", backLabel: "held by A"});
        d.trip(["a", "db"], part(d, 3.3, 5.7), {color: violet, back: green, label: "invoices", backLabel: "ok"});
      }
    },
    {
      seconds: 6.5,
      title: "The leader goes silent",
      note: "No renewal, so the lease expires. B takes it and gets epoch 2.",
      nodes: t => ({
        a: {color: idle, metric: "silent"},
        b: {metric: t > 3.2 ? "leader, epoch 2" : "standby", color: t > 3.2 ? green : idle},
        store: {metric: t < 0.7 ? "A, 2 s left" : t < 2.2 ? "expired" : "B, TTL 10 s", color: t < 0.7 ? violet : t < 2.2 ? amber : violet},
        db: {metric: ""}
      }),
      traffic: d => {
        d.trip(["b", "store"], part(d, 1.4, 3.2), {color: violet, back: green, label: "acquire", backLabel: "epoch 2"});
        d.trip(["b", "db"], part(d, 3.8, 6.2), {color: violet, back: green, label: "invoices", backLabel: "ok"});
      }
    },
    {
      seconds: 5,
      title: "It was only paused",
      note: "A wakes from a long pause, still believes it leads and writes again.",
      alarm: true,
      monitor: t => lerp(0, 500, ease((t - 2.2) / 1)),
      nodes: t => ({
        a: {color: red, metric: "thinks: leader"},
        b: {metric: "leader, epoch 2"},
        store: {metric: "B, TTL 10 s"},
        db: {color: t > 2.2 ? red : cyan, metric: t > 2.2 ? "2 per customer" : "no epoch check"}
      }),
      traffic: d => d.trip(["a", "db"], part(d, 0.6, 4.2), {color: red, label: "invoices", backLabel: "ok"})
    },
    {
      seconds: 6,
      title: "Fence by epoch",
      note: "B registers epoch 2 first. Price: only the database can check epochs.",
      nodes: t => ({
        a: {color: t > 5 ? idle : red, metric: t > 5 ? "steps down" : "thinks: leader"},
        b: {color: green, metric: "leader, epoch 2"},
        store: {metric: "B, TTL 10 s"},
        db: {color: green, metric: t > 1.4 ? "min epoch 2" : "no epoch check"}
      }),
      traffic: d => {
        d.trip(["b", "db"], part(d, 0.3, 2.5), {color: violet, back: green, label: "epoch 2", backLabel: "ok"});
        d.trip(["a", "db"], part(d, 3, 5.6), {color: red, label: "e=1", backLabel: "rejected"});
      }
    }
  ]
});
