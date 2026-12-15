const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {client: {hidden: true}, checkout: {hidden: true}, cacheA: {hidden: true}, cacheB: {hidden: true}};
const viaA = ["client", "checkout", "cacheA"];
const viaB = ["client", "checkout", "cacheB"];

const panel = (d, title, rows) => {
  d.text(title, 400, 165, idle);
  rows.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 460, 38, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Without observability you cannot see the effect, and without an abort switch you cannot stop it.",
    "Keep the blast radius small, and widen it only after a run that held.",
    "A finding that is not fixed and repeated turns the exercise into theatre."
  ]},
  nodes: {
    client: {kind: "clients", at: [130, 308], caption: "Shoppers", color: violet, metric: "checkout"},
    checkout: {kind: "service", at: [390, 256], caption: "Checkout", color: green, metric: "no timeout"},
    cacheA: {kind: "cache", at: [650, 190], caption: "Cache A", color: cyan, metric: "up"},
    cacheB: {kind: "cache", at: [650, 322], caption: "Cache B", color: cyan, metric: "up"}
  },
  links: [["client", "checkout"], ["checkout", "cacheA"], ["checkout", "cacheB"]],
  monitor: {title: "FAILED CHECKOUTS %", rest: 0.2, max: 10, alarmAbove: 2},
  steps: [
    {
      seconds: 5,
      title: "We think it survives",
      note: "Two cache nodes, so one loss should be fine. Nobody has tried it.",
      traffic: d => {
        d.flow(viaA, [0.3, 2.2], 2.4, {color: violet, back: green, label: "checkout", backLabel: "ok"});
        if (d.t > 2.5) d.text("never tested: the first test is an outage", 400, 165, amber);
      }
    },
    {
      seconds: 6.5,
      title: "Plan the experiment",
      note: "Steady state, hypothesis, blast radius and an abort rule come first.",
      links: [],
      nodes: () => gone,
      traffic: d => panel(d, "experiment plan", [
        [0.4, 215, "steady state: 99% of checkouts ok", "#ffffff", violet],
        [1.8, 265, "hypothesis: 1 cache node lost, still 99%", "#ffffff", cyan],
        [3.2, 325, "blast radius: 5% of users, 10 minutes", "#ffffff", amber],
        [4.6, 375, "abort: ok below 98% for 30 s, stop", "#ffe3e3", red]
      ])
    },
    {
      seconds: 6,
      title: "Stop one node",
      note: "Cache A is stopped for 5% of users. Watch the steady-state metric.",
      monitor: t => t > 1.5 ? 0.5 : 0.2,
      nodes: t => ({cacheA: t > 0.8 ? {color: red, metric: "stopped"} : {}}),
      traffic: d => {
        d.flow(viaB, [0.3, 2.6], 2.6, {color: violet, back: green, label: "checkout", backLabel: "ok"});
        if (d.t > 1.2) {
          d.block("checkout", "cacheA", red);
          d.text("node A stopped", 520, 165, red);
        }
        if (d.t > 4.2) d.text("hypothesis holds: 99.5% ok", 400, 400, green);
      }
    },
    {
      seconds: 7,
      title: "A bigger test finds a gap",
      note: "Cache B turns slow. Checkout has no timeout, so requests pile up.",
      alarm: true,
      monitor: t => t < 1.5 ? 0.3 : t < 4.4 ? 0.3 + (t - 1.5) * 2 : 0.6,
      nodes: t => ({cacheB: t < 0.8 ? {} : t < 4.6 ? {color: amber, metric: "slow 8 s"} : {color: green, metric: "restored"}, checkout: {metric: t > 2.5 && t < 4.6 ? "waiting" : "no timeout"}}),
      traffic: d => {
        if (d.t < 4.6) d.hop(viaB, [0.8, 2], 2.6, {color: amber, label: "checkout"});
        if (d.t > 3) d.text("errors above 2%", 400, 165, red);
        if (d.t > 4.6) d.text("abort switch used, gap logged", 400, 400, amber);
      }
    },
    {
      seconds: 7,
      title: "Fix it, run it again",
      note: "Add a 300 ms timeout and a circuit breaker. The same failure now holds.",
      monitor: t => t < 1.5 ? 0.2 : 0.6,
      nodes: t => ({cacheB: {color: amber, metric: "slow 8 s"}, checkout: {metric: "timeout 300 ms"}, cacheA: t > 2.4 ? {color: green, metric: "breaker open"} : {metric: "up"}}),
      traffic: d => {
        d.flow(viaA, [0.5, 3.4], 2.6, {color: violet, back: green, label: "checkout", backLabel: "ok"});
        if (d.t > 2.4) d.text("slow node skipped", 520, 165, green);
      }
    },
    {
      seconds: 7,
      title: "Game day: the humans",
      note: "A planned hour with on-call tests the people and runbooks, not only code.",
      links: [],
      monitor: () => 0.6,
      nodes: () => gone,
      traffic: d => panel(d, "game day findings", [
        [0.4, 215, "planned hour, on-call responds live", "#ffffff", violet],
        [1.8, 265, "page acked in 3 min, runbook step wrong", "#ffffff", amber],
        [3.2, 325, "fix the runbook: owner and date set", "#d9f7ea", green],
        [4.8, 375, "price: 5% of users, slow checkout 40 s", "#ffe3e3", red]
      ])
    }
  ]
});
