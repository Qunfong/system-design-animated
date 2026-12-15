const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, service: {hidden: true}, database: {hidden: true}, cache: {hidden: true}};
const call = ["clients", "service", "database"];
const hit = ["clients", "service", "cache"];
const ink = "#0b1020";
const left = 190, perDecade = 43, rowTop = 170, rowGap = 50;

const ladder = [
  {name: "L1 cache", log: 0, fill: "#d9f7ea", stroke: green, machine: "~1 ns", human: "1 second"},
  {name: "Memory", log: 2, fill: "#d9f7ea", stroke: green, machine: "~100 ns", human: "about 2 minutes"},
  {name: "SSD read", log: 5, fill: "#fdf0cc", stroke: amber, machine: "~100 µs", human: "about 1 day"},
  {name: "Same datacenter", log: Math.log10(5e5), fill: "#fdf0cc", stroke: amber, machine: "~500 µs", human: "about 6 days"},
  {name: "Far apart", log: Math.log10(1.5e8), fill: "#fde3e8", stroke: red, machine: "~150 ms", human: "about 5 years"}
];

const after = (end, text) => end + 14 + text.length * 3.9;

const drawLadder = (d, growing, pick) => {
  ladder.forEach((rung, i) => {
    const y = rowTop + i * rowGap;
    const grown = growing ? ease((d.t - i * 0.55) / 0.8) : 1;
    const length = (rung.log + 1) * perDecade * grown;
    d.text(rung.name, 110, y, idle);
    if (length < 1) return;
    d.box(left + length / 2, y, length, 28, {fill: rung.fill, stroke: rung.stroke});
    if (grown < 1) return;
    const shown = pick(rung, i);
    d.text(shown, after(left + length, shown), y, ink);
  });
};

const sequence = d => {
  d.text("linear scale, full width = 1.5 s", 400, 150, idle);
  d.text("same datacenter", 110, 215, idle);
  d.line(left, 215, left + 1.8, 215, green, 22);
  d.text("10 calls: 5 ms", 290, 215, green);
  d.text("far apart", 110, 315, idle);
  for (let i = 0; i < 10; i++) {
    if (d.t < 0.6 + i * 0.45) continue;
    d.box(left + i * 54 + 27, 315, 48, 30, {fill: "#fde3e8", stroke: red, text: "150"});
  }
  if (d.t > 5) d.text("10 calls x 150 ms = 1.5 s, 300 times slower", 400, 370, red);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "These numbers are orders of magnitude, not guarantees: measure your own hardware and network.",
    "A cache in memory is fast but can be stale, and it only holds what fits in RAM.",
    "Batching saves round trips but makes each response bigger and the failure unit larger."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet},
    service: {kind: "service", at: [400, 256], caption: "Service", color: green},
    database: {kind: "database", at: [650, 204], caption: "Database", color: cyan, metric: "same datacenter"},
    cache: {kind: "cache", at: [650, 316], caption: "Local cache", color: amber, scale: 0.85, metric: "~1 µs", hidden: true}
  },
  links: [["clients", "service"], ["service", "database"]],
  monitor: {title: "ONE CALL µs", rest: 500, max: 150000, alarmAbove: 10000},
  steps: [
    {
      seconds: 5,
      title: "One more call?",
      note: "Review: 'it is one more call, so it is cheap.' Same datacenter: about 0.5 ms.",
      traffic: d => d.flow(call, [0.2, 1.2, 2.2, 3.2], 1.6, {color: violet, back: green, backLabel: "0.5 ms"})
    },
    {
      seconds: 7,
      title: "Eight orders of magnitude",
      note: "Rounded, log scale. Memory to datacenter: 5,000x; to a far-apart pair: 1,500,000x.",
      links: [],
      nodes: () => gone,
      traffic: d => drawLadder(d, true, rung => rung.machine)
    },
    {
      seconds: 6.5,
      title: "Scale it: 1 ns = 1 second",
      note: "On that clock, a call between far-apart continents is about 5 years.",
      links: [],
      nodes: () => gone,
      traffic: d => drawLadder(d, false, (rung, i) => d.t > 1 + i * 0.7 ? rung.human : rung.machine)
    },
    {
      seconds: 6,
      title: "The data moves abroad",
      note: "The database moves to a far-apart region. A call now waits about 150 ms.",
      alarm: true,
      monitor: t => lerp(500, 150000, ease(t / 1.5)),
      nodes: () => ({database: {color: red, metric: "far region"}}),
      traffic: d => d.flow(call, [0.2, 3], 2.8, {color: violet, back: red, label: "query", backLabel: "150 ms"})
    },
    {
      seconds: 6.5,
      title: "Ten calls in a row",
      note: "Sequential calls add up: 10 x 0.5 ms is 5 ms, but 10 x 150 ms is 1.5 s.",
      alarm: true,
      links: [],
      monitor: () => 150000,
      nodes: () => gone,
      traffic: sequence
    },
    {
      seconds: 6.5,
      title: "Fewer calls, closer data",
      note: "Batch the reads and keep hot data in local memory. The copy can be stale.",
      links: [["clients", "service"], ["service", "cache"], ["service", "database"]],
      monitor: t => lerp(150000, 1, ease(t / 1.5)),
      nodes: () => ({cache: {hidden: false}, database: {metric: ""}}),
      traffic: d => {
        d.text("10 cache reads: ~10 µs", 400, 160, green);
        d.flow(hit, [0.2, 0.8, 1.4, 2], 0.8, {color: violet, back: green, label: "get", backLabel: "~1 µs"});
        d.flow(call, [3], 2.8, {color: violet, back: amber, label: "miss", backLabel: "150 ms"});
        if (d.t > 3.2) d.text("a miss costs ~150 ms and the copy can be stale", 360, 398, amber);
      }
    }
  ]
});
