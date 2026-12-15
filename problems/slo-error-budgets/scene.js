const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {client: {hidden: true}, edge: {hidden: true}, service: {hidden: true}, oncall: {hidden: true}};
const direct = ["client", "service"];
const measured = ["client", "edge", "service"];

const rows = (d, header, list) => {
  d.text(header, 400, 160, idle);
  list.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 440, 38, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A budget with no agreed rule is only a chart: decide the freeze before you need it.",
    "Measure the SLI at the user edge, or load balancer and network failures stay hidden.",
    "A 100 percent SLO leaves no budget, and an SLA should be looser than the SLO."
  ]},
  nodes: {
    client: {kind: "clients", at: [120, 308], caption: "Users", color: violet, metric: "traffic"},
    edge: {kind: "service", at: [300, 270], caption: "Edge", color: cyan, metric: "SLI probe", hidden: true},
    service: {kind: "service", at: [480, 232], caption: "Service", color: green, metric: "healthy"},
    oncall: {kind: "clients", at: [660, 194], caption: "On-call", color: amber, metric: "asleep"}
  },
  links: [["client", "service"]],
  monitor: {title: "BUDGET SPENT %", rest: 0, max: 100, alarmAbove: 40},
  steps: [
    {
      seconds: 5.5,
      title: "Paged for every blip",
      note: "Each short error spike fires an alert, and nobody outside notices.",
      monitor: () => 2,
      nodes: t => ({
        service: {color: t > 1.2 ? red : green, metric: t > 1.2 ? "5xx spike" : "healthy"},
        oncall: {metric: t > 2 ? "paged 3x" : "asleep", color: t > 2 ? red : amber}
      }),
      traffic: d => {
        d.hop(direct, [0.3], 1.6, {color: violet, label: "GET"});
        d.hop(direct, [1.6], 1.8, {color: red, label: "500"});
        d.hop(direct, [2.8], 1.8, {color: violet, label: "GET"});
        if (d.t > 2) d.send("service", "oncall", Math.min(0.95, (d.t - 2) / 2), {color: red});
        if (d.t > 3.4) d.text("spike gone after 40 s", 400, 392, idle);
      }
    },
    {
      seconds: 6.5,
      title: "A slow failure hides",
      note: "0.2 percent of requests fail all week. No spike, no page.",
      alarm: true,
      monitor: t => 2 + Math.min(1, t / 5.5) * 50,
      nodes: t => ({
        service: {color: amber, metric: "0.2% errors"},
        oncall: {metric: "quiet", color: green},
        client: {metric: t > 4 ? "retrying" : "traffic"}
      }),
      traffic: d => {
        d.flow(direct, [0.3, 1.9, 3.5], 2.6, {color: violet, back: green, label: "GET", backLabel: "200"});
        d.flow(direct, [1.2], 2.6, {color: violet, back: red, label: "GET", backLabel: "500"});
        if (d.t > 4) d.text("half the month's budget is gone", 400, 392, red);
      }
    },
    {
      seconds: 6.5,
      title: "SLI, SLO and budget",
      note: "Count good requests at the edge, set a target, get an allowance.",
      links: [],
      monitor: () => 52,
      nodes: () => gone,
      traffic: d => rows(d, "one window: 30 days", [
        [0.4, 205, "SLI = good / valid, at the edge", "#ffffff", cyan],
        [1.6, 265, "SLO = 99.9% over 30 days", "#ffffff", violet],
        [2.8, 325, "budget = 0.1% = 43 min outage", "#d9f7ea", green],
        [4.2, 385, "SLA 99.5%: penalties if missed", "#ffffff", amber]
      ])
    },
    {
      seconds: 6.5,
      title: "Spend it on purpose",
      note: "The budget pays for releases. Agree the freeze rule in advance.",
      links: [],
      monitor: t => t < 1 ? 0 : t < 2.4 ? 12 : t < 3.8 ? 52 : 92,
      nodes: () => gone,
      traffic: d => {
        rows(d, "budget left, new 30 days", [
          [0.3, 205, "month start: 100% left", "#d9f7ea", green],
          [1.5, 255, "risky release: -12%, 88% left", "#ffffff", violet],
          [2.9, 305, "bad incident: -40%, 48% left", "#ffffff", amber],
          [4.2, 355, "under 10% left: freeze risky changes", "#ffe3e3", red]
        ]);
        if (d.t > 5.2) d.text("agreed before, not during the fight", 400, 400, idle);
      }
    },
    {
      seconds: 7,
      title: "Alert on burn rate",
      note: "Burn rate 1 spends the whole budget in 30 days. Two windows per alert.",
      monitor: t => 52 - (t > 4.5 ? 0 : 0),
      nodes: t => ({
        edge: {hidden: false, metric: t > 2 ? "99.8% good" : "SLI probe"},
        service: {color: amber, metric: "burn 2x"},
        oncall: {metric: t > 4.4 ? "ticket" : "asleep", color: t > 4.4 ? amber : green},
        client: {metric: "traffic"}
      }),
      links: [["client", "edge"], ["edge", "service"]],
      traffic: d => {
        d.flow(measured, [0.3, 1.9], 2.8, {color: violet, back: green, label: "GET", backLabel: "200"});
        d.flow(measured, [1.1], 2.8, {color: violet, back: red, label: "GET", backLabel: "500"});
        if (d.t > 3.4) d.send("service", "oncall", Math.min(0.95, (d.t - 3.4) / 1.4), {color: amber});
        d.text("fast: 14.4x for 1h and 5m = page", 400, 165, idle);
        d.text("slow: 1x for 3d and 6h = ticket", 400, 395, d.t > 4.4 ? amber : idle);
      }
    },
    {
      seconds: 6.5,
      title: "The price",
      note: "Tight targets, no rules and a hidden SLI each make the budget useless.",
      links: [],
      monitor: () => 52,
      nodes: () => gone,
      traffic: d => rows(d, "what can go wrong", [
        [0.4, 205, "SLO 100% = no budget at all", "#ffe3e3", red],
        [1.7, 260, "99.999% = 26 s budget a month", "#ffffff", amber],
        [3, 315, "no freeze rule = budget is a chart", "#ffffff", amber],
        [4.3, 370, "SLI inside service = blind to the LB", "#ffe3e3", red]
      ])
    }
  ]
});
