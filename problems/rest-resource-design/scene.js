const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {client: {hidden: true}, api: {hidden: true}, db: {hidden: true}};
const full = ["client", "api", "db"];

const rows = (d, title, list) => {
  d.text(title, 400, 160, idle);
  list.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 460, 38, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Renaming an error code or type breaks clients that branch on it: add, do not rename.",
    "Table and column names in URLs freeze your schema into the public contract.",
    "For a resource the caller may not know about, 404 hides it and 403 confirms it."
  ]},
  nodes: {
    client: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "web, app, partner"},
    api: {kind: "service", at: [400, 256], caption: "Orders API", color: green, metric: "verbs in URLs"},
    db: {kind: "database", at: [650, 204], caption: "Orders DB", color: cyan, metric: "orders"}
  },
  links: [["client", "api"], ["api", "db"]],
  monitor: {title: "ERROR SHAPES", rest: 1, max: 4, alarmAbove: 1},
  steps: [
    {
      seconds: 6,
      title: "Verbs in the URL",
      note: "Every action gets its own path, so every client learns a new name.",
      monitor: () => 1,
      traffic: d => {
        d.flow(full, [0.3], 2.4, {color: violet, back: green, label: "GET /getOrder?id=42", backLabel: "order"});
        d.flow(full, [3], 2.6, {color: amber, back: green, label: "POST /cancelOrderNow", backLabel: "done"});
      }
    },
    {
      seconds: 6,
      title: "200 with an error",
      note: "The order does not exist, but the status says success.",
      alarm: true,
      monitor: () => 1,
      nodes: t => ({client: {metric: t > 3 ? "200 means ok" : "web, app, partner"}}),
      traffic: d => {
        d.flow(["client", "api"], [0.4], 4.6, {color: violet, back: red, label: "GET /getOrder?id=99", backLabel: "200: error text"});
        if (d.t > 3.4) d.text("client treats it as success", 275, 215, red);
      }
    },
    {
      seconds: 6.5,
      title: "Three error shapes",
      note: "Each client parses a different body, so each needs its own code.",
      alarm: true,
      links: [],
      monitor: t => t > 3.5 ? 3 : t > 2 ? 2 : 1,
      nodes: () => gone,
      traffic: d => rows(d, "the same failure, three bodies", [
        [0.5, 215, "web: {error: 'not found'}", "#ffffff", violet],
        [2, 275, "app: {ok: false, message: 'no order'}", "#ffffff", amber],
        [3.5, 335, "partner: plain text: Order missing", "#ffffff", red]
      ])
    },
    {
      seconds: 6.5,
      title: "Nouns and ids",
      note: "A resource has one path. The method is the verb. Actions become resources.",
      monitor: () => 3,
      nodes: () => ({api: {metric: "resources"}}),
      traffic: d => {
        d.flow(full, [0.2], 1.9, {color: violet, back: green, label: "GET /orders/42", backLabel: "200 order"});
        d.flow(full, [2.2], 1.9, {color: amber, back: green, label: "POST /orders/42/cancellation", backLabel: "201"});
        d.flow(full, [4.2], 1.9, {color: cyan, back: green, label: "GET /orders?status=open", backLabel: "200 list"});
      }
    },
    {
      seconds: 7,
      title: "One error body",
      note: "Right status code, then the same fields on every error.",
      links: [],
      monitor: t => t > 2 ? 1 : 3,
      nodes: () => gone,
      traffic: d => rows(d, "404 Not Found, application/problem+json", [
        [0.5, 200, "type: /errors/order-not-found", "#ffffff", violet],
        [1.5, 246, "title: Order not found", "#ffffff", violet],
        [2.5, 292, "status: 404", "#ffffff", violet],
        [3.5, 338, "detail: No order 99 for this account", "#ffffff", violet],
        [4.7, 384, "code: ORDER_NOT_FOUND (stable)", "#d9f7ea", green]
      ])
    },
    {
      seconds: 7,
      title: "What it costs",
      note: "Codes become a contract. Hiding resources needs a choice.",
      links: [],
      monitor: () => 1,
      nodes: () => gone,
      traffic: d => rows(d, "the contract is now public", [
        [0.5, 200, "v1 code: ORDER_NOT_FOUND", "#d9f7ea", green],
        [2, 246, "rename to ORDER_MISSING", "#ffffff", amber],
        [3.2, 292, "client switch on code: default branch", "#ffffff", red],
        [4.6, 338, "other user's order: 403 says it exists", "#ffffff", amber],
        [5.8, 384, "404 hides it, so use 404", "#d9f7ea", green]
      ])
    }
  ]
});
