const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, gateway: {hidden: true}, service: {hidden: true}, replica: {hidden: true}, database: {hidden: true}};
const chain = ["clients", "gateway", "service", "database"];
const spare = ["clients", "gateway", "replica", "database"];
const ink = "#0b1020";
const left = 190;

const nines = [
  {name: "99%", minutes: 5256, text: "3.65 days"},
  {name: "99.9%", minutes: 526, text: "8.8 hours"},
  {name: "99.99%", minutes: 52.6, text: "52.6 min"},
  {name: "99.999%", minutes: 5.26, text: "5.3 min"},
  {name: "99.9999%", minutes: 0.53, text: "32 seconds"}
];

const yearly = d => {
  d.text("downtime per year, linear scale", 400, 148, idle);
  nines.forEach((row, i) => {
    const y = 185 + i * 55;
    const grown = ease((d.t - i * 0.7) / 0.8);
    const length = Math.max(2, row.minutes * 400 / 5256) * grown;
    d.text(row.name, 110, y, idle);
    if (grown <= 0) return;
    d.line(left, y, left + length, y, i < 2 ? amber : green, 22);
    if (grown >= 1) d.text(row.text, left + length + 20 + row.text.length * 3.9, y, ink);
  });
};

const monthly = d => {
  const perMinute = 12, incident = 20 * perMinute * ease(d.t / 3);
  [["99.9%", 43.2, 200], ["99.99%", 4.32, 310]].forEach(([name, budget, y]) => {
    d.text(name, 110, y, idle);
    d.box(left + budget * perMinute / 2, y, budget * perMinute, 30, {fill: "#d9f7ea", stroke: green});
    if (d.t > 0.3) d.box(left + incident / 2, y, incident, 30, {fill: "#fb4d6d55", stroke: red});
    d.text(`budget ${budget} min`, 300, y + 36, green);
    d.text("incident: 20 min", 540, y + 36, red);
  });
  d.text("99.99% needs automatic failover: paging a human can take over 4 min", 400, 395, amber);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Availability multiplies along a chain: three 99.9% parts in a row give about 99.7%.",
    "Redundancy only helps when failures are independent and failover really works.",
    "Each extra nine costs far more than the one before, and leaves minutes a month to react."
  ]},
  nodes: {
    clients: {kind: "clients", at: [100, 308], caption: "Clients", color: violet},
    gateway: {kind: "service", at: [290, 300], caption: "Gateway", color: green, scale: 0.9, metric: "99.9%"},
    service: {kind: "service", at: [500, 320], caption: "Service", color: green, scale: 0.85, metric: "99.9%"},
    replica: {kind: "service", at: [500, 185], caption: "Replica", color: green, scale: 0.85, metric: "99.9%", hidden: true},
    database: {kind: "database", at: [700, 250], caption: "Database", color: cyan, scale: 0.9, metric: "99.9%"}
  },
  links: [["clients", "gateway"], ["gateway", "service"], ["service", "database"]],
  monitor: {title: "DOWN MIN/YEAR", rest: 526, max: 1600, alarmAbove: 600},
  steps: [
    {
      seconds: 5,
      title: "Every part is 99.9%",
      note: "So we are at 99.9%, right? Sales asks: can we promise 99.99%?",
      traffic: d => d.flow(chain, [0.2, 1.6], 2.4, {color: violet, back: green})
    },
    {
      seconds: 7,
      title: "What each nine buys",
      note: "Each nine cuts the yearly downtime by 10. The last bars are almost invisible.",
      links: [],
      nodes: () => gone,
      traffic: yearly
    },
    {
      seconds: 6,
      title: "Four minutes a month",
      note: "99.99% allows 4.3 min a month. One 20-minute incident uses almost 5 months of it.",
      alarm: true,
      links: [],
      nodes: () => gone,
      traffic: monthly
    },
    {
      seconds: 6,
      title: "Three parts in a row",
      note: "A request needs all three: 99.9% x 3 is about 99.7%, 26 hours a year.",
      alarm: true,
      monitor: t => lerp(526, 1575, ease(t / 2.5)),
      nodes: () => ({clients: {metric: "needs all 3"}}),
      traffic: d => d.flow(chain, [0.2, 2, 3.8], 2.2, {color: violet, back: amber})
    },
    {
      seconds: 6,
      title: "Replicate one tier",
      note: "Two replicas in parallel: 99.9999% for that tier. The others still cap it at 99.8%.",
      links: [["clients", "gateway"], ["gateway", "service"], ["gateway", "replica"], ["service", "database"], ["replica", "database"]],
      monitor: t => lerp(1575, 1051, ease(t / 2)),
      nodes: () => ({replica: {hidden: false}}),
      traffic: d => {
        d.text("pair: 99.9999%", 330, 160, green);
        d.flow(chain, [0.2, 3.2], 2.4, {color: violet, back: green});
        d.flow(spare, [1.7, 4.5], 2.4, {color: violet, back: green});
      }
    },
    {
      seconds: 6,
      title: "Same cause, both fail",
      note: "One bad push hits both, so the pair acts as one part: about 99.7% again.",
      alarm: true,
      links: [["clients", "gateway"], ["gateway", "service"], ["gateway", "replica"], ["service", "database"], ["replica", "database"]],
      monitor: t => lerp(1051, 1575, ease(t / 2.5)),
      nodes: () => ({replica: {hidden: false, color: red, metric: "bad push", shake: true}, service: {color: red, metric: "bad push", shake: true}}),
      traffic: d => {
        d.flow(["clients", "gateway", "service"], [0.2, 2.6], 2.4, {color: violet, back: red, backLabel: "500"});
        d.flow(["clients", "gateway", "replica"], [1.4, 3.8], 2.4, {color: violet, back: red, backLabel: "500"});
      }
    }
  ]
});
