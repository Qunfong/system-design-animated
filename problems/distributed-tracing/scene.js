const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {client: {hidden: true}, checkout: {hidden: true}, payments: {hidden: true}};
const route = ["client", "checkout", "payments"];

const rows = (d, items) => {
  items.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 540, 38, {fill, stroke, text});
  });
};

const spans = [
  [0.3, 195, "checkout", 0, 3, violet, ""],
  [0.9, 240, "inventory", 0.1, 0.3, cyan, ""],
  [1.5, 285, "payments", 0.4, 2.5, green, ""],
  [2.1, 330, "fraud check", 0.5, 0.2, cyan, ""],
  [3.2, 375, "bank call", 0.8, 2, red, "bank call 2.0 s"]
];

const waterfall = d => {
  const left = 190;
  const scale = 175;
  d.text("0 s", left, 160, idle);
  d.text("3 s", left + 3 * scale, 160, idle);
  spans.forEach(([at, y, name, start, length, color, label]) => {
    if (d.t <= at) return;
    d.text(name, 105, y, idle);
    d.box(left + (start + length / 2) * scale, y, length * scale, 30, {fill: color + "55", stroke: color, text: label});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "One service that drops the header cuts the trace in two.",
    "Head sampling at 1 percent throws away most slow traces.",
    "Tail sampling needs memory and all spans of a trace on one collector."
  ]},
  nodes: {
    client: {kind: "clients", at: [150, 308], caption: "Client", color: violet, metric: "waits 3 s"},
    checkout: {kind: "service", at: [400, 256], caption: "Checkout", color: green, metric: "logs: ok"},
    payments: {kind: "service", at: [650, 204], caption: "Payments", color: cyan, metric: "logs: ok"}
  },
  links: [["client", "checkout"], ["checkout", "payments"]],
  monitor: {title: "CHECKOUT TIME (s)", rest: 0.4, max: 4, alarmAbove: 1},
  steps: [
    {
      seconds: 5,
      title: "A checkout takes 3 s",
      note: "Nine services take part. Each one says it did its part.",
      alarm: true,
      monitor: () => 3,
      traffic: d => d.flow(route, [0.3], 4.2, {color: violet, back: amber, label: "checkout", backLabel: "3 s"})
    },
    {
      seconds: 6,
      title: "Logs do not connect",
      note: "Every line says ok. No shared id, so nobody knows who was slow.",
      alarm: true,
      links: [],
      monitor: () => 3,
      nodes: () => gone,
      traffic: d => {
        d.text("separate logs, no shared id", 400, 160, red);
        rows(d, [
          [0.4, 205, "payments | 12:00:02 | charge ok", "#ffffff", idle],
          [1.4, 255, "checkout | 12:00:01 | order received", "#ffffff", idle],
          [2.4, 305, "inventory | 12:00:01 | reserved ok", "#ffffff", idle],
          [3.4, 355, "which lines belong to one order?", "#fde3e8", red]
        ]);
      }
    },
    {
      seconds: 6,
      title: "One trace id on every call",
      note: "The edge creates t-91 and each service passes it on in a header.",
      alarm: true,
      monitor: () => 3,
      nodes: () => ({
        client: {metric: "gets t-91"},
        checkout: {metric: "forwards t-91"},
        payments: {metric: "logs t-91"}
      }),
      traffic: d => d.flow(route, [0.4], 4.8, {color: violet, back: green, label: "t-91", backLabel: "t-91"})
    },
    {
      seconds: 7,
      title: "Spans make a waterfall",
      note: "Each span has a parent and a duration. The long bar is the bank call.",
      alarm: true,
      links: [],
      monitor: () => 3,
      nodes: () => gone,
      traffic: d => waterfall(d)
    },
    {
      seconds: 6,
      title: "1 percent head sampling",
      note: "The coin is thrown at the first span, before anyone knows it is slow.",
      alarm: true,
      links: [],
      monitor: () => 3,
      nodes: () => gone,
      traffic: d => {
        d.text("keep 1 of 100, decided at the start", 400, 160, idle);
        rows(d, [
          [0.4, 205, "t-88 | 0.3 s | roll 40 | drop", "#ffffff", idle],
          [1.4, 255, "t-89 | 0.4 s | roll 77 | drop", "#ffffff", idle],
          [2.4, 305, "t-90 | 3.0 s slow | roll 63 | drop", "#fde3e8", red],
          [3.6, 355, "t-91 | 0.3 s | roll 1 | keep", "#d9f7ea", green]
        ]);
      }
    },
    {
      seconds: 7,
      title: "Tail sampling, at a price",
      note: "The collector waits for the end of a trace, then keeps slow ones and errors.",
      alarm: true,
      links: [],
      monitor: () => 3,
      nodes: () => gone,
      traffic: d => {
        d.text("decide after the trace is complete", 400, 160, idle);
        rows(d, [
          [0.4, 205, "buffer holds every span of t-90", "#ffffff", amber],
          [1.6, 255, "t-90 ends: 3.0 s > 1 s, keep", "#d9f7ea", green],
          [2.8, 305, "t-88 ends: 0.3 s, ok, drop", "#ffffff", idle],
          [4.2, 355, "price: memory, delay, one collector per trace", "#fff3d6", amber]
        ]);
      }
    }
  ]
});
