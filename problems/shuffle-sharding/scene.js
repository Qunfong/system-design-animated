const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {customers: {hidden: true}, fleet: {hidden: true}};
const route = ["customers", "fleet"];

const tone = {
  ok: ["#d9f7ea", green],
  bad: ["#fde2e2", red],
  warn: ["#fff0cf", amber],
  plain: ["#ffffff", "#e3e6f1"]
};

const paint = (d, x, y, w, h, kind, text) => {
  const [fill, stroke] = tone[kind];
  d.box(x, y, w, h, {fill, stroke, text});
};

const workerX = n => 76 + 88 * (n - 1);
const worker = (d, n, kind) => paint(d, workerX(n), 215, 72, 44, kind, "w" + n);

const people = {
  C: {x: 110, w: 130, pair: [1, 3]},
  A: {x: 340, w: 130, pair: [2, 5]},
  B: {x: 600, w: 190, pair: [5, 7]}
};

const person = (d, name, kind, text) => paint(d, people[name].x, 330, people[name].w, 44, kind, text ?? `${name}: w${people[name].pair.join(" w")}`);

const wires = (d, name, colors) => people[name].pair.forEach((n, i) => d.line(people[name].x, 308, workerX(n), 237, colors[i], 3));

const cellX = [130, 300, 470, 640];

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "The cell router is shared by all cells: keep it tiny, stateless and fast.",
    "Moving a customer to another cell means copying its data while it is live.",
    "Shuffle sharding only helps if clients retry on their other worker."
  ]},
  nodes: {
    customers: {kind: "clients", at: [160, 290], caption: "Customers", color: violet, metric: "8 customers"},
    fleet: {kind: "service", at: [560, 250], caption: "Shared fleet", color: green, metric: "8 workers"}
  },
  links: [["customers", "fleet"]],
  monitor: {title: "CUSTOMERS DOWN %", rest: 0, max: 100, alarmAbove: 0},
  steps: [
    {
      seconds: 4,
      title: "One shared fleet",
      note: "All customers use the same workers. This is cheap and simple.",
      nodes: () => ({}),
      traffic: d => d.flow(route, [0.3], 3.2, {color: violet, back: green, label: "order", backLabel: "ok"})
    },
    {
      seconds: 6,
      title: "One bad customer",
      note: "A poison request crashes every worker it touches. Everyone sees errors.",
      alarm: true,
      monitor: t => t > 2.6 ? 100 : 0,
      nodes: t => ({fleet: t > 2.6 ? {color: red, metric: "8 of 8 down", shake: true} : {color: amber, metric: "poisoned"}}),
      traffic: d => {
        d.hop(route, [0.3], 2.2, {color: red, label: "poison"});
        if (d.t > 2.6) {
          d.block("customers", "fleet", red);
          d.text("every customer fails", 360, 215, red);
        }
      }
    },
    {
      seconds: 6,
      title: "Cells",
      note: "Each cell is a full copy of the stack. A router sends a customer to one cell.",
      links: [],
      monitor: t => t > 2.2 ? 25 : 0,
      nodes: () => gone,
      traffic: d => {
        d.box(400, 170, 250, 40, {text: "router: customer -> cell"});
        cellX.forEach((x, i) => {
          d.line(400, 190, x, 255);
          const down = i === 1 && d.t > 2.2;
          paint(d, x, 300, 150, 90, down ? "bad" : "ok", down ? "cell 2 down" : `cell ${i + 1}`);
          d.text("25% of customers", x, 362, down ? red : idle);
        });
        if (d.t > 3.4) d.text("the poison stays in cell 2", 400, 398, red);
      }
    },
    {
      seconds: 6.5,
      title: "Shuffle sharding",
      note: "Each customer gets 2 random workers. Few customers share both.",
      links: [],
      monitor: t => t > 2.4 ? 4 : 0,
      nodes: () => gone,
      traffic: d => {
        const hit = d.t > 1.6;
        d.text("8 workers, 2 per customer: 28 different pairs", 400, 165, idle);
        for (let n = 1; n <= 8; n++) worker(d, n, hit && (n === 2 || n === 5) ? "bad" : "plain");
        wires(d, "C", [hit ? green : "#dde1ee", hit ? green : "#dde1ee"]);
        wires(d, "A", hit ? [red, red] : ["#dde1ee", "#dde1ee"]);
        wires(d, "B", hit ? [red, green] : ["#dde1ee", "#dde1ee"]);
        person(d, "C", hit ? "ok" : "plain");
        person(d, "A", hit ? "bad" : "plain");
        person(d, "B", hit ? "warn" : "plain");
        d.text("poison customer", 340, 372, red);
        if (d.t > 3) d.text("shares w5 only", 600, 372, amber);
        if (d.t > 3) d.text("shares nothing", 110, 372, green);
      }
    },
    {
      seconds: 6,
      title: "Retry on the other one",
      note: "B fails on w5, retries on w7 and succeeds. Only 1 in 28 shares both.",
      monitor: t => t < 2.4 ? 4 : 0,
      links: [],
      nodes: () => gone,
      traffic: d => {
        const retried = d.t > 2.4;
        d.text("only 1 customer in 28 has the same pair as A", 400, 165, idle);
        for (let n = 1; n <= 8; n++) worker(d, n, n === 2 || n === 5 ? "bad" : "plain");
        wires(d, "C", [green, green]);
        wires(d, "A", [red, red]);
        wires(d, "B", [red, retried ? green : "#dde1ee"]);
        person(d, "C", "ok");
        person(d, "A", "bad");
        person(d, "B", retried ? "ok" : "warn", retried ? "B: ok via w7" : "B: w5 fails");
        d.text("own requests fail", 340, 372, red);
        d.text("unaffected", 110, 372, green);
        if (retried) d.text("retry on w7 works", 600, 372, green);
      }
    },
    {
      seconds: 6,
      title: "The price",
      note: "Isolation costs extra copies, a router and smarter clients.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        const rows = [
          [0.4, 195, "cells: a full copy of the stack per cell"],
          [1.8, 265, "router: small, stateless, still shared"],
          [3.2, 335, "shuffle: clients must retry on a second worker"]
        ];
        rows.forEach(([at, y, text]) => {
          if (d.t > at) paint(d, 400, y, 520, 44, "warn", text);
        });
      }
    }
  ]
});
