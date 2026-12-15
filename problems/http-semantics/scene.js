const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {client: {hidden: true}, api: {hidden: true}, orders: {hidden: true}};
const full = ["client", "api", "orders"];
const GOOD = "#d9f7ea";
const WARN = "#fff3cc";
const BAD = "#fde3e8";
const PLAIN = "#ffffff";

const methods = d => {
  d.text("method", 200, 160, idle);
  d.text("safe: changes nothing", 400, 160, idle);
  d.text("idempotent: repeat = once", 600, 160, idle);
  [
    [0.4, 205, "GET", [GOOD, green], [GOOD, green]],
    [1.5, 250, "PUT", [WARN, amber], [GOOD, green]],
    [2.6, 295, "DELETE", [WARN, amber], [GOOD, green]],
    [3.7, 340, "POST", [WARN, amber], [BAD, red]]
  ].forEach(([at, y, name, safe, same]) => {
    if (d.t <= at) return;
    d.box(200, y, 150, 36, {text: name, fill: PLAIN, stroke: violet});
    d.box(400, y, 150, 36, {text: safe[1] === green ? "yes" : "no", fill: safe[0], stroke: safe[1]});
    d.box(600, y, 150, 36, {text: same[1] === green ? "yes" : "no", fill: same[0], stroke: same[1]});
  });
  if (d.t > 5) d.text("PATCH: not guaranteed idempotent", 400, 385, idle);
};

const classes = d => {
  d.text("first digit of the status code", 400, 160, idle);
  [
    [0.4, 200, "2xx  success: use the result", GOOD, green],
    [1.4, 245, "3xx  moved: follow Location", PLAIN, violet],
    [2.4, 290, "4xx  client error: fix it, no retry", WARN, amber],
    [3.4, 335, "5xx  server error: retry with backoff", BAD, red]
  ].forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 500, 36, {text, fill, stroke});
  });
  if (d.t > 4.8) d.text("429 and 503 may carry Retry-After: wait that long", 400, 385, amber);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Idempotent is a promise of the API: the server must build PUT and DELETE that way.",
    "A retried POST needs an idempotency key, or it can create a second order.",
    "Retrying a 4xx fails the same way. A 409 or 412 needs a fresh read first."
  ]},
  nodes: {
    client: {kind: "clients", at: [150, 308], caption: "Client", color: violet, metric: "order 42"},
    api: {kind: "service", at: [400, 256], caption: "API", color: green},
    orders: {kind: "database", at: [650, 204], caption: "Orders", color: cyan, metric: "1 order"}
  },
  links: [["client", "api"], ["api", "orders"]],
  monitor: {title: "WRONG OUTCOMES", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 4.5,
      title: "GET only reads",
      note: "GET reads and changes nothing, so it can be cached and repeated.",
      monitor: () => 0,
      traffic: d => d.flow(full, [0.3], 3.6, {color: violet, back: green, label: "GET /orders/42", backLabel: "200 order"})
    },
    {
      seconds: 6.5,
      title: "Verbs make promises",
      note: "Safe: no change. Idempotent: repeating has the same effect as once.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: methods
    },
    {
      seconds: 6.5,
      title: "Retry a PUT",
      note: "Answer lost, client retries: same PUT, same order 42, no harm.",
      monitor: () => 0,
      nodes: t => ({orders: {metric: "order 42"}, client: {metric: t > 3.4 ? "retry" : "order 42"}}),
      traffic: d => {
        d.hop(full, [0.3], 1.6, {color: violet, label: "PUT /orders/42"});
        if (d.t > 2 && d.t < 3.2) {
          d.block("client", "api", red);
          d.text("answer lost", 275, 215, red);
        }
        d.flow(full, [3.2], 2.8, {color: amber, back: green, label: "PUT /orders/42", backLabel: "200"});
      }
    },
    {
      seconds: 6.5,
      title: "Retry a POST",
      note: "Each POST creates a new order, so the retry makes a second one.",
      alarm: true,
      monitor: t => t > 5 ? 1 : 0,
      nodes: t => ({orders: {color: t > 5 ? red : amber, metric: t > 5 ? "2 orders" : "1 order"}}),
      traffic: d => {
        d.hop(full, [0.3], 1.6, {color: violet, label: "POST /orders"});
        if (d.t > 2 && d.t < 3.2) {
          d.block("client", "api", red);
          d.text("answer lost", 275, 215, red);
        }
        d.flow(full, [3.2], 2.8, {color: amber, back: green, label: "POST /orders", backLabel: "201"});
      }
    },
    {
      seconds: 7,
      title: "Status class, retry rule",
      note: "The first digit says who must act. Retry 5xx, 429 and timeouts.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: classes
    },
    {
      seconds: 6.5,
      title: "A GET that writes",
      note: "A crawler or prefetcher can call any GET, so GET must not change data.",
      alarm: true,
      monitor: t => t > 4.4 ? 1 : 0,
      nodes: t => ({client: {metric: "prefetch"}, orders: {color: t > 4.4 ? red : amber, metric: t > 4.4 ? "cancelled" : "1 order"}}),
      traffic: d => d.flow(full, [0.4], 4, {color: amber, back: red, label: "GET /orders/42/cancel", backLabel: "200"})
    }
  ]
});
