const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const hide = {hidden: true};
const gone = {client: hide, facade: hide, old: hide, new: hide};
const direct = ["client", "old"];
const viaOld = ["client", "facade", "old"];
const viaNew = ["client", "facade", "new"];
const shadow = ["facade", "new"];

const writer = (d, at, x, text, color) => {
  if (d.t > at) d.box(x, 225, 200, 38, {fill: "#ffffff", stroke: color, text});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Two writers on one table: give each table one owner and sync with CDC.",
    "The facade sees all traffic: keep it thin and run several copies.",
    "The last 10 percent is the slowest: set a date to switch the old part off."
  ]},
  nodes: {
    client: {kind: "clients", at: [110, 300], caption: "Clients", color: violet},
    facade: {kind: "service", at: [320, 255], caption: "Facade", color: cyan, metric: "routes by path"},
    old: {kind: "service", at: [570, 322], caption: "Old monolith", color: amber, metric: "all features"},
    new: {kind: "service", at: [570, 172], caption: "New service", color: green, metric: "search only"}
  },
  links: [["client", "facade"], ["facade", "old"], ["facade", "new"]],
  monitor: {title: "TRAFFIC ON NEW %", rest: 0, max: 100, alarmAbove: 101},
  steps: [
    {
      seconds: 5,
      title: "The big-bang plan",
      note: "Ten years of code. A full rewrite takes two years and freezes features.",
      links: [["client", "old"]],
      monitor: () => 0,
      nodes: () => ({client: {}, facade: hide, new: hide, old: {metric: "100% of traffic"}}),
      traffic: d => {
        d.flow(direct, [0.3, 2.2], 2.4, {color: violet, back: amber, label: "GET /orders", backLabel: "ok"});
        if (d.t > 3) d.text("new system: nothing live for 2 years", 400, 160, red);
      }
    },
    {
      seconds: 5,
      title: "Put a facade in front",
      note: "Clients call the facade. It forwards everything to the old system.",
      links: [["client", "facade"], ["facade", "old"]],
      monitor: () => 0,
      nodes: () => ({new: hide, old: {metric: "100% of traffic"}}),
      traffic: d => d.flow(viaOld, [0.3, 2.4], 2.4, {color: violet, back: amber, label: "GET /orders", backLabel: "ok"})
    },
    {
      seconds: 6,
      title: "Route one path",
      note: "/search is rebuilt. The facade sends only that path to the new service.",
      monitor: () => 10,
      nodes: t => ({facade: {metric: "/search to new"}, old: {metric: "the rest"}, new: t > 1 ? {metric: "owns /search"} : {metric: "ready"}}),
      traffic: d => {
        d.flow(viaOld, [0.3, 2.4], 2.4, {color: violet, back: amber, label: "GET /orders", backLabel: "ok"});
        d.flow(viaNew, [1.2, 3.4], 2.4, {color: violet, back: green, label: "GET /search", backLabel: "ok"});
      }
    },
    {
      seconds: 6.5,
      title: "Shadow mode",
      note: "A copy goes to the new code. Users still get the old answer.",
      monitor: () => 10,
      nodes: t => ({facade: {metric: "mirrors /search"}, old: {metric: "answers users"}, new: {metric: t > 3 ? "2 of 400 differ" : "answer ignored"}}),
      traffic: d => {
        d.flow(viaOld, [0.3, 2.6], 2.6, {color: violet, back: amber, label: "GET /search", backLabel: "old answer"});
        d.hop(shadow, [0.9, 3.2], 2.4, {color: amber, label: "copy"});
        if (d.t > 3.5) d.text("compare both answers, fix the diffs", 330, 145, amber);
      }
    },
    {
      seconds: 6.5,
      title: "Canary, then cutover",
      note: "Move 5%, then 50%, then 100% of /search. Roll back by changing the weight.",
      monitor: t => Math.min(100, 10 + t * 14),
      nodes: t => ({facade: {metric: t < 2.5 ? "5% to new" : t < 4.5 ? "50% to new" : "100% to new"}, old: {metric: t > 4.6 ? "no /search left" : "the rest"}, new: {metric: "answers users"}}),
      traffic: d => {
        d.flow(viaOld, [0.2, 1.4], 2.2, {color: violet, back: amber, label: "GET /search", backLabel: "ok"});
        d.flow(viaNew, [0.9, 2.8, 3.6, 4.3], 2.2, {color: violet, back: green, label: "GET /search", backLabel: "ok"});
        if (d.t > 3.2 && d.t < 4.6) d.flow(viaOld, [3.2], 2.2, {color: violet, back: amber, label: "GET /search", backLabel: "ok"});
      }
    },
    {
      seconds: 7,
      title: "The data is the hard part",
      note: "While both systems write one table, they can overwrite each other.",
      links: [],
      monitor: () => 100,
      nodes: () => gone,
      traffic: d => {
        d.text("orders table, row 7", 400, 160, idle);
        writer(d, 0.4, 190, "old: status=paid", amber);
        writer(d, 1.2, 610, "new: status=shipped", green);
        if (d.t > 2) {
          d.line(190, 244, 380, 300, amber);
          d.line(610, 244, 420, 300, green);
        }
        if (d.t > 2.6) d.box(400, 320, 330, 38, {fill: "#fde4e4", stroke: red, text: "last write wins, one is lost"});
        if (d.t > 4.6) d.box(400, 385, 420, 38, {fill: "#d9f7ea", stroke: green, text: "one owner per table + CDC copy"});
      }
    }
  ]
});
