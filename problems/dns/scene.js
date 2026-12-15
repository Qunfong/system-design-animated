const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, resolver: {hidden: true}, server: {hidden: true}, fresh: {hidden: true}};
const noFresh = {fresh: {hidden: true}};
const ask = ["clients", "resolver"];
const visit = ["clients", "server"];
const move = ["clients", "fresh"];
const both = [["clients", "resolver"], ["clients", "server"], ["clients", "fresh"]];
const lookup = {color: violet, back: green, label: "shop.com?"};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Some clients and resolvers keep an answer longer than the TTL says.",
    "A very low TTL means more lookups and more dependence on your DNS.",
    "DNS failover takes minutes: use a load balancer for fast failover."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "shop.com"},
    resolver: {kind: "service", at: [400, 180], caption: "DNS resolver", color: green, metric: "TTL 3600 s"},
    server: {kind: "service", at: [650, 316], caption: "Old server", color: cyan, metric: "10.0.0.1", scale: 0.85},
    fresh: {kind: "service", at: [650, 180], caption: "New server", color: amber, metric: "10.0.0.2", scale: 0.85}
  },
  links: [["clients", "resolver"], ["clients", "server"]],
  monitor: {title: "TRAFFIC TO OLD %", rest: 100, max: 100, alarmAbove: 101},
  steps: [
    {
      seconds: 5,
      title: "A name, not an address",
      note: "The client first asks which address belongs to the name, then connects.",
      nodes: () => noFresh,
      traffic: d => {
        d.flow(ask, [0.2], 2, {...lookup, backLabel: "10.0.0.1"});
        d.flow(visit, [2.4], 2.2, {color: violet, back: green, label: "GET"});
      }
    },
    {
      seconds: 7,
      title: "Who really knows",
      note: "On a miss the resolver walks from the root down to your own name server.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        const step = Math.floor(d.t / 1.4);
        [["root", "ask .com"], [".com", "ask ns1.shop.com"], ["ns1.shop.com", "10.0.0.1, TTL 3600"]].forEach(([name, answer], i) => {
          const y = 185 + i * 70;
          d.box(230, y, 220, 44, {stroke: step >= i ? green : "#c9cee3", fill: step >= i ? "#d9f7ea" : "#ffffff", text: name});
          if (step >= i) d.box(550, y, 280, 36, {stroke: violet, text: answer});
        });
        if (step >= 3) d.text("cached for one hour", 400, 388, green);
      }
    },
    {
      seconds: 5,
      title: "You move the server",
      note: "The record now says 10.0.0.2, but cached answers still say 10.0.0.1.",
      alarm: true,
      links: both,
      nodes: () => ({resolver: {color: amber, metric: "cached 10.0.0.1"}, server: {color: red}}),
      traffic: d => {
        d.flow(visit, [0.2, 1.2, 2.2, 3.2], 1.7, {color: red});
        d.text("nobody arrives", 525, 205, amber);
      }
    },
    {
      seconds: 6,
      title: "Lower the TTL first",
      note: "A day before the move, set the TTL to 60 s, so answers expire quickly.",
      links: [["clients", "resolver"], ["clients", "server"]],
      nodes: t => ({fresh: {hidden: true}, resolver: {metric: t > 2.4 ? "TTL 60 s" : "TTL 3600 s", color: t > 2.4 ? green : amber}}),
      traffic: d => d.flow(ask, [0.4, 2.8], 2, {...lookup, backLabel: "TTL 60"})
    },
    {
      seconds: 7,
      title: "Switch, and keep both",
      note: "Clients move over within a minute. Keep the old server until it is quiet.",
      links: both,
      monitor: t => lerp(100, 0, ease(t / 5)),
      nodes: t => ({resolver: {metric: "TTL 60 s"}, server: t > 5 ? {color: idle, metric: "quiet, remove it"} : {}, fresh: {color: green}}),
      traffic: d => {
        d.flow(ask, [0.2], 1.6, {...lookup, backLabel: "10.0.0.2"});
        d.flow(move, [1.9, 2.7, 3.5, 4.3, 5.1], 1.7, {color: violet, back: green});
        d.flow(visit, [0.4, 1.4, 2.4], 1.7, {color: violet, back: green});
      }
    }
  ]
});
