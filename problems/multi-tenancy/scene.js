const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {tenants: {hidden: true}, app: {hidden: true}, db: {hidden: true}};
const full = ["tenants", "app", "db"];

const jobFill = {B: ["#fde3e8", red], A: ["#d9f7ea", green], C: ["#d9f7ea", green]};
const job = (d, x, y, name) => d.box(x, y, 48, 38, {fill: jobFill[name][0], stroke: jobFill[name][1], text: name});

const queueRow = (d, y, name, jobs) => {
  d.text("tenant " + name, 110, y, idle);
  for (let i = 0; i < jobs; i++) job(d, 220 + i * 58, y, name);
};

const limit = (d, at, y, text) => {
  if (d.t > at) d.box(400, y, 560, 38, {fill: "#ffffff", stroke: cyan, text});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Weights and quotas need tuning from real load, per tenant plan.",
    "One query without the tenant filter leaks data: enforce it in one layer.",
    "A very large tenant outgrows the pool and needs its own stack."
  ]},
  nodes: {
    tenants: {kind: "clients", at: [110, 308], caption: "Tenants", color: violet, metric: "A, B, C ..."},
    app: {kind: "service", at: [400, 256], caption: "Shared app", color: green, metric: "tenant id on request"},
    db: {kind: "database", at: [650, 204], caption: "Shared database", color: cyan, metric: "ok"}
  },
  links: [["tenants", "app"], ["app", "db"]],
  monitor: {title: "TENANT A P99 MS", rest: 80, max: 3000, alarmAbove: 500},
  steps: [
    {
      seconds: 4.5,
      title: "Many tenants, one stack",
      note: "Thousands of customers share the app and the database.",
      traffic: d => {
        d.flow(full, [0.2, 1.6], 2, {color: violet, back: green, label: "A: page", backLabel: "80 ms"});
        d.flow(full, [0.9, 2.3], 2, {color: violet, back: green, label: "C: page", backLabel: "80 ms"});
      }
    },
    {
      seconds: 6,
      title: "Tenant B runs an export",
      note: "The export fills the shared database. Pages of A slow down.",
      alarm: true,
      monitor: t => lerp(80, 2500, ease(t / 4.5)),
      nodes: t => ({db: {color: t > 1 ? red : cyan, metric: t > 1 ? "export: 100% busy" : "ok"}, app: {color: t > 2 ? amber : green}}),
      traffic: d => {
        d.flow(full, [0.1], 2.2, {color: red, back: red, label: "B: export", backLabel: "rows"});
        d.flow(full, [0.7, 1.3, 1.9, 2.5, 3.1, 3.7], 2.2, {color: red, back: red});
        if (d.t > 3) d.flow(full, [3.2], 2.4, {color: violet, back: amber, label: "A: page", backLabel: "2 s"});
      }
    },
    {
      seconds: 6.5,
      title: "First come, first served",
      note: "One queue: A and C wait behind seven export jobs.",
      alarm: true,
      links: [],
      monitor: () => 2500,
      nodes: () => gone,
      traffic: d => {
        d.text("one shared queue, first come first served", 360, 165, idle);
        d.text("to workers", 700, 225, idle);
        for (let i = 0; i < 9; i++) {
          if (d.t > 0.3 + i * 0.2) job(d, 100 + i * 62, 225, i < 7 ? "B" : i === 7 ? "A" : "C");
        }
        if (d.t > 2.6) d.text("A and C wait behind 7 jobs of B", 400, 295, amber);
        if (d.t > 4) d.text("every page of A and C is slow", 400, 345, red);
      }
    },
    {
      seconds: 7,
      title: "Fair queue per tenant",
      note: "Each tenant has its own queue. Workers take turns by weight.",
      links: [],
      monitor: t => lerp(2500, 120, ease(t / 4)),
      nodes: () => gone,
      traffic: d => {
        d.text("one queue per tenant, weighted fair share", 400, 165, idle);
        queueRow(d, 215, "A", 2);
        queueRow(d, 270, "B", 6);
        queueRow(d, 325, "C", 2);
        d.text("workers take", 665, 255, green);
        d.text("one job in turn", 665, 285, green);
        if (d.t > 2) d.text("A and C are served at once", 400, 380, green);
        if (d.t > 4) d.text("B is over its quota: extra jobs get 429", 400, 410, red);
      }
    },
    {
      seconds: 7,
      title: "Limits on every resource",
      note: "Each shared part has a cap per tenant, not only the database.",
      links: [],
      monitor: () => 120,
      nodes: () => gone,
      traffic: d => {
        d.text("per-tenant limit on each shared resource", 400, 165, idle);
        limit(d, 0.4, 210, "db connections: max 10 per tenant");
        limit(d, 1.6, 260, "running queries: max 4 per tenant");
        limit(d, 2.8, 310, "cache memory: max 5% per tenant");
        limit(d, 4, 360, "queue slots: max 100 per tenant");
        if (d.t > 5.2) d.text("a limit missing on one resource is the next noisy neighbour", 400, 407, amber);
      }
    },
    {
      seconds: 7,
      title: "Price: tiers and tuning",
      note: "Big tenants get a dedicated stack. Everyone else stays shared.",
      links: [],
      monitor: () => 120,
      nodes: () => gone,
      traffic: d => {
        d.box(230, 200, 300, 44, {fill: "#ffffff", stroke: cyan, text: "shared: 9,990 small tenants"});
        d.box(570, 200, 300, 44, {fill: "#ffffff", stroke: amber, text: "dedicated: tenant B"});
        if (d.t > 1.2) d.text("a second stack to deploy, patch and watch", 400, 285, amber);
        if (d.t > 2.8) d.text("weights and quotas need tuning from real load", 400, 335, amber);
        if (d.t > 4.4) d.text("one query without tenant id leaks data", 400, 385, red);
      }
    }
  ]
});
