const {violet, cyan, green, red, amber} = Diagram.colors;
const {ease, lerp} = Diagram;

const long = ["clients", "origin"];
const near = ["clients", "edge"];
const through = ["clients", "edge", "origin"];
const purge = ["origin", "edge"];
const behind = [["clients", "edge"], ["edge", "origin"]];
const noEdge = {edge: {hidden: true}};
const ask = {color: violet, back: green, label: "GET"};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  zones: [
    {x: 40, y: 140, w: 340, h: 275, name: "Sydney"},
    {x: 540, y: 140, w: 220, h: 275, name: "Amsterdam"}
  ],
  risk: {items: [
    "Stale content until the TTL expires or you purge.",
    "A personal response cached as public is served to other users.",
    "Purging a popular file sends every miss to the origin at once."
  ]},
  nodes: {
    clients: {kind: "clients", at: [120, 310], caption: "Client", color: violet, metric: ""},
    edge: {kind: "cache", at: [300, 248], caption: "CDN edge", color: green, metric: ""},
    origin: {kind: "service", at: [650, 262], caption: "Origin", color: cyan, metric: "price €10"}
  },
  links: [["clients", "origin"]],
  monitor: {title: "LATENCY MS", rest: 1800, max: 2000, alarmAbove: 800},
  steps: [
    {
      seconds: 4.5,
      title: "No CDN",
      note: "A client in Sydney asks the origin in Amsterdam: 17,000 km each way.",
      nodes: () => noEdge,
      traffic: d => d.trip(long, d.t / 4.2, {...ask, backLabel: "€10"})
    },
    {
      seconds: 3.5,
      title: "Every request travels",
      note: "Every file and every client pays that distance again.",
      alarm: true,
      nodes: () => ({edge: {hidden: true}, clients: {color: red}}),
      traffic: d => [0, 0.5, 1, 1.5].forEach(delay => d.trip(long, (d.t - delay) / 2.2, {color: red}))
    },
    {
      seconds: 5,
      title: "Add an edge in Sydney",
      note: "The first request is a miss: it still goes to the origin and leaves a copy.",
      links: behind,
      nodes: t => ({edge: {scale: lerp(0.3, 1, ease(t / 0.6)), color: t > 3 ? green : amber, metric: t > 3 ? "cached €10" : "empty"}}),
      traffic: d => d.trip(through, (d.t - 0.7) / 4.1, {...ask, backLabel: "€10"})
    },
    {
      seconds: 3.5,
      title: "Cache hit",
      note: "The next requests are answered in Sydney and never cross the ocean.",
      links: behind,
      monitor: t => lerp(1800, 250, ease(t / 0.8)),
      nodes: () => ({edge: {metric: "cached €10"}}),
      traffic: d => [0, 1.6].forEach(delay => d.trip(near, (d.t - delay) / 1.6, {...ask, backLabel: "€10"}))
    },
    {
      seconds: 5,
      title: "Stale cache",
      note: "The origin now says €12. The edge does not know and still answers €10.",
      alarm: true,
      links: behind,
      monitor: () => 250,
      nodes: () => ({origin: {color: amber, metric: "price €12"}, edge: {color: red, metric: "cached €10"}}),
      traffic: d => [0.5, 2.7].forEach(delay => d.trip(near, (d.t - delay) / 2, {color: violet, back: red, label: "GET", backLabel: "€10"}))
    },
    {
      seconds: 6.5,
      title: "Purge, then refill",
      note: "Purge the copy, or wait for the TTL. The next miss fetches the new price.",
      links: behind,
      monitor: () => 250,
      nodes: t => ({origin: {metric: "price €12"}, edge: t < 1.6 ? {color: red, metric: "cached €10"} : t < 4.6 ? {color: amber, metric: "empty"} : {color: green, metric: "cached €12"}}),
      traffic: d => {
        d.trip(purge, d.t / 3.2, {color: amber, label: "purge"});
        d.trip(through, (d.t - 2) / 4.2, {...ask, backLabel: "€12"});
      }
    }
  ]
});
