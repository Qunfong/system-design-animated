const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease} = Diagram;

const gone = {c1: {hidden: true}, a: {hidden: true}, b: {hidden: true}, c2: {hidden: true}};
const split = d => d.block("a", "b", red);
const write = {color: violet, back: green, backLabel: "ok"};

const unknown = d => {
  d.text("client 2 asks B for the balance. What now?", 400, 150, idle);
  if (d.t > 0.5) d.box(180, 270, 110, 46, {stroke: violet, text: "B"});
  if (d.t < 1.5) return;
  d.line(235, 270, 485, 200, "#c9cee3");
  d.line(235, 270, 485, 340, "#c9cee3");
  d.box(580, 200, 190, 46, {fill: "#fde3e8", stroke: red, text: "A crashed"});
  d.box(580, 340, 190, 46, {fill: "#fdf0cc", stroke: amber, text: "link cut"});
  if (d.t > 3) {
    d.text("no reply", 365, 212, idle);
    d.text("no reply", 365, 327, idle);
  }
  if (d.t > 4.5) d.text("From B the two look the same: a timeout.", 400, 395, amber);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Choosing consistency means some requests get errors while the split lasts.",
    "Choosing availability means stale reads, and conflicting writes to merge later.",
    "Partitions are not rare enough to ignore: networks, zones and deploys all split systems."
  ]},
  nodes: {
    c1: {kind: "clients", at: [110, 330], caption: "Client 1", color: violet},
    a: {kind: "database", at: [270, 230], caption: "Replica A", color: cyan, scale: 0.9, metric: "balance 100"},
    b: {kind: "database", at: [530, 230], caption: "Replica B", color: cyan, scale: 0.9, metric: "balance 100"},
    c2: {kind: "clients", at: [690, 330], caption: "Client 2", color: violet}
  },
  links: [["c1", "a"], ["a", "b"], ["b", "c2"]],
  monitor: {title: "B REFUSES %", rest: 0, max: 100, alarmAbove: 10},
  steps: [
    {
      seconds: 6,
      title: "Two replicas, one balance",
      note: "A takes a payment and copies it to B, so both end up with 80.",
      nodes: t => ({a: {metric: t > 0.9 ? "balance 80" : "balance 100"}, b: {metric: t > 3.3 ? "balance 80" : "balance 100"}}),
      traffic: d => {
        d.flow(["c1", "a"], [0.2], 1.6, {...write, label: "pay 20"});
        d.hop(["a", "b"], [1.9], 1.4, {color: amber, label: "80"});
        d.flow(["c2", "b"], [3.8], 1.6, {color: violet, back: green, label: "balance?", backLabel: "80"});
      }
    },
    {
      seconds: 6,
      title: "The network splits",
      note: "Both replicas are up, but the link between them is cut. A paid 20 and B never heard.",
      alarm: true,
      nodes: t => ({a: {metric: t > 0.9 ? "balance 80" : "balance 100"}, b: {metric: "balance 100"}}),
      traffic: d => {
        split(d);
        d.flow(["c1", "a"], [0.2], 1.6, {...write, label: "pay 20"});
        if (d.t > 1.9 && d.t < 3.8) d.trip(["a", "b"], 0.2 * ease((d.t - 1.9) / 1.4), {color: red, label: "80"});
        if (d.t > 3.8) d.text("copy lost: link cut", 400, 285, red);
      }
    },
    {
      seconds: 7,
      title: "B cannot tell why",
      note: "A crashed or the link is cut: from B both look the same, a timeout.",
      links: [],
      nodes: () => gone,
      traffic: unknown
    },
    {
      seconds: 6,
      title: "Consistency: refuse",
      note: "B cannot confirm it is current, so it returns an error. Correct, but not available.",
      links: [["c1", "a"], ["a", "b"], ["b", "c2"]],
      monitor: t => 100 * ease(t / 1.5),
      nodes: () => ({a: {metric: "balance 80"}, b: {color: amber, metric: "cannot confirm"}}),
      traffic: d => {
        split(d);
        d.flow(["c2", "b"], [0.4, 2.8], 1.8, {color: violet, back: red, label: "balance?", backLabel: "error"});
      }
    },
    {
      seconds: 6,
      title: "Availability: answer",
      note: "B answers with what it has: 100. Client 2 sees an old balance while A has 80.",
      alarm: true,
      nodes: () => ({a: {metric: "balance 80"}, b: {color: amber, metric: "stale 100"}}),
      traffic: d => {
        split(d);
        d.flow(["c2", "b"], [0.4, 2.8], 1.8, {color: violet, back: amber, label: "balance?", backLabel: "100"});
        if (d.t > 3.2) d.text("A says 80, B says 100", 400, 160, red);
      }
    },
    {
      seconds: 7.5,
      title: "Heal: two truths to merge",
      note: "A paid 20, B paid 30. Last-write-wins keeps 80 or 70, but the right balance is 50.",
      alarm: true,
      nodes: t => ({a: {metric: t > 5.4 ? "80 vs 70" : t > 1 ? "balance 80" : "balance 100", color: t > 5.4 ? red : cyan}, b: {metric: t > 5.4 ? "80 vs 70" : t > 1 ? "balance 70" : "balance 100", color: t > 5.4 ? red : cyan}}),
      traffic: d => {
        if (d.t < 3) split(d);
        d.flow(["c1", "a"], [0.2], 1.6, {...write, label: "pay 20"});
        d.flow(["c2", "b"], [0.2], 1.6, {...write, label: "pay 30"});
        d.hop(["a", "b"], [3.2], 1.2, {color: amber, label: "80"});
        d.hop(["b", "a"], [4.4], 1.2, {color: amber, label: "70"});
        if (d.t > 5.6) d.text("correct: 100 - 20 - 30 = 50", 400, 150, red);
      }
    }
  ]
});
