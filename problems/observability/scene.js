const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, checkout: {hidden: true}, payments: {hidden: true}};
const buy = ["clients", "checkout", "payments"];
const card = {color: amber, back: red, label: "card X", backLabel: "500"};
const cash = {color: violet, back: green};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Alerts on causes, such as high CPU, wake people for nothing.",
    "A target of 100% leaves no room to ship: agree on an error budget.",
    "Labels with user ids in metrics blow up the cost: put them in traces."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "checking out"},
    checkout: {kind: "service", at: [400, 256], caption: "Checkout", color: green, metric: "CPU 30%"},
    payments: {kind: "service", at: [650, 204], caption: "Payments", color: cyan, metric: "CPU 20%"}
  },
  links: [["clients", "checkout"], ["checkout", "payments"]],
  monitor: {title: "ERROR RATE %", rest: 0, max: 10, alarmAbove: 1},
  steps: [
    {
      seconds: 4,
      title: "All dashboards green",
      note: "CPU, memory and uptime are fine.",
      traffic: d => d.flow(buy, [0.2, 1.6], 2, cash)
    },
    {
      seconds: 6,
      title: "One card type fails",
      note: "Users with that card cannot pay. No server metric moves.",
      alarm: true,
      monitor: t => lerp(0, 8, ease(t / 3)),
      nodes: () => ({clients: {color: red, metric: "complaining"}}),
      traffic: d => {
        d.flow(buy, [0.2, 2.6], 2.2, card);
        d.flow(buy, [1.4, 3.8], 2, cash);
        d.text("all servers green", 400, 180, amber);
      }
    },
    {
      seconds: 5.5,
      title: "Measure what users feel",
      note: "Promise 99.9% successful checkouts, and count the failures.",
      links: [],
      monitor: () => 8,
      nodes: () => gone,
      traffic: d => {
        const left = Math.max(0, 40 - Math.floor(d.t * 9));
        d.text("error budget this month: 0.1% of checkouts may fail", 400, 165, idle);
        for (let i = 0; i < 40; i++) d.box(166 + (i % 20) * 24.6, 220 + Math.floor(i / 20) * 44, 19, 36, {
          fill: i < left ? "#d9f7ea" : "#fde3e8",
          stroke: i < left ? green : red
        });
        d.box(400, 345, 340, 40, {fill: left < 20 ? "#fde3e8" : "#ffffff", stroke: left < 20 ? red : "#e3e6f1", text: left < 20 ? "budget burning fast: page someone" : "budget fine"});
      }
    },
    {
      seconds: 6,
      title: "Follow one request",
      note: "A trace shows each hop of a failed checkout, with its details.",
      links: [],
      monitor: () => 8,
      nodes: () => gone,
      traffic: d => {
        d.text("trace 7f3a: checkout, 500", 400, 160, red);
        [["POST /checkout  900 ms", 90, 620, violet, "#ebe8ff"], ["reserve stock  60 ms", 120, 250, green, "#d9f7ea"], ["charge card  820 ms", 270, 440, red, "#fde3e8"], ["card X: unknown currency", 330, 380, red, "#fde3e8"]].forEach(([text, x, width, stroke, fill], i) => {
          if (d.t > 0.4 + i * 0.9) d.box(x + width / 2, 202 + i * 48, width, 36, {fill, stroke, text});
        });
      }
    },
    {
      seconds: 4.5,
      title: "Fixed in minutes",
      note: "The alert fired on user pain, and the trace named the cause.",
      monitor: t => lerp(8, 0, ease(t / 2)),
      nodes: () => ({checkout: {metric: "alert: orders"}, payments: {metric: "card X fixed"}}),
      traffic: d => d.flow(buy, [0.5, 2], 2, {...cash, label: "card X", backLabel: "ok"})
    }
  ]
});
