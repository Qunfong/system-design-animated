const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, api: {hidden: true}};
const route = ["clients", "api"];
const GOOD = "#d9f7ea";
const WARN = "#fff3cc";

const exchange = d => {
  d.text("request", 205, 150, idle);
  d.text("server", 595, 150, idle);
  if (d.t > 0.3) d.box(205, 185, 300, 32, {text: "GET /catalog"});
  if (d.t > 1.2) d.box(205, 228, 300, 32, {text: "If-None-Match: \"v7\"", stroke: violet});
  if (d.t > 2.4) d.box(595, 205, 300, 32, {text: "current ETag: \"v7\""});
  if (d.t > 3.2) d.text("equal", 400, 215, green);
  if (d.t > 3.8) d.line(400, 240, 400, 293, green, 3);
  if (d.t > 4) d.box(400, 310, 440, 34, {text: "304 Not Modified", fill: GOOD, stroke: green});
  if (d.t > 4.8) d.box(400, 358, 440, 34, {text: "no body: 0 KB instead of 180 KB"});
};

const freshness = d => {
  const cursor = 100 + 600 * Math.min(1, d.t / 5.5);
  d.text("client with Cache-Control: max-age=60", 400, 150, idle);
  d.box(250, 255, 300, 40, {text: "fresh: no request", fill: GOOD, stroke: green});
  d.box(550, 255, 300, 40, {text: "revalidate: 304 or 200", fill: WARN, stroke: amber});
  d.text("0 s", 100, 295, idle);
  d.text("60 s", 400, 295, idle);
  d.text("120 s", 700, 295, idle);
  if (cursor > 200) {
    d.line(200, 205, 200, 235, red, 3);
    d.text("v9 published at 20 s", 200, 185, red);
  }
  if (cursor > 400) {
    d.line(200, 318, 400, 318, red, 3);
    d.text("client still shows v8", 300, 340, red);
  }
  d.line(cursor, 215, cursor, 280, violet, 3);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 2,
  route: true,
  risk: {items: [
    "Validation still costs a round trip: only max-age saves the request.",
    "With max-age the client can show stale data until it expires.",
    "Private data needs Cache-Control: private, or a shared cache may serve it to others."
  ]},
  nodes: {
    clients: {kind: "clients", at: [200, 305], caption: "Client", color: violet, metric: "no cache"},
    api: {kind: "service", at: [580, 200], caption: "API", color: green}
  },
  links: [["clients", "api"]],
  monitor: {title: "BODY KB/REQUEST", rest: 180, max: 200, alarmAbove: 100},
  steps: [
    {
      seconds: 5,
      title: "Full response every time",
      note: "Nothing changed, yet every GET returns the full 180 KB body.",
      monitor: () => 180,
      nodes: () => ({api: {metric: "catalog v7"}}),
      traffic: d => d.flow(route, [0.2, 2.6], 2.2, {color: violet, back: amber, label: "GET /catalog", backLabel: "200 180 KB"})
    },
    {
      seconds: 5,
      title: "The server adds an ETag",
      note: "The response carries an ETag, a version tag. The client keeps it with the body.",
      monitor: () => 180,
      nodes: t => ({clients: {metric: t > 3.9 ? "ETag v7" : "no cache"}, api: {metric: "ETag v7"}}),
      traffic: d => d.flow(route, [0.3], 3.6, {color: violet, back: amber, label: "GET /catalog", backLabel: "200 ETag v7"})
    },
    {
      seconds: 5.5,
      title: "Conditional GET",
      note: "The client asks to send the body only if the tag changed. Same tag: 304, no body.",
      monitor: t => lerp(180, 0, ease((t - 1.8) / 1.5)),
      nodes: t => ({clients: {metric: "ETag v7"}, api: {metric: t > 1.8 ? "v7 unchanged" : "ETag v7"}}),
      traffic: d => d.flow(route, [0.3], 3, {color: violet, back: green, label: "If-None-Match v7", backLabel: "304"})
    },
    {
      seconds: 6,
      title: "Compare, then answer",
      note: "The server compares the two tags and skips the body.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: exchange
    },
    {
      seconds: 5.5,
      title: "The content changes",
      note: "A new tag means new content: the server answers 200 with the full body again.",
      monitor: t => lerp(0, 180, ease((t - 1.8) / 1.5)),
      nodes: t => ({clients: {metric: t > 3.3 ? "ETag v8" : "ETag v7"}, api: {metric: "ETag v8"}}),
      traffic: d => d.flow(route, [0.3], 3, {color: violet, back: amber, label: "If-None-Match v7", backLabel: "200 ETag v8"})
    },
    {
      seconds: 6.5,
      title: "Skip the request",
      note: "max-age=60 skips the request, but data can be stale for up to 60 s.",
      alarm: true,
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: freshness
    }
  ]
});
