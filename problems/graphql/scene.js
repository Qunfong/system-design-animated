const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, gateway: {hidden: true}, users: {hidden: true}, orders: {hidden: true}, products: {hidden: true}};
const toUsers = ["clients", "users"];
const toOrders = ["clients", "orders"];
const toProducts = ["clients", "products"];
const query = ["clients", "gateway"];
const userCall = ["gateway", "users"];
const orderCall = ["gateway", "orders"];
const productCall = ["gateway", "products"];
const rest = [toUsers, toOrders, toProducts];
const graph = [query, userCall, orderCall, productCall];
const call = {color: violet, back: green};
const inner = {color: cyan, back: green};
const soft = "#687089";

const held = (t, resume, leg) => t < leg ? t / leg / 2 : t < resume ? 0.5 : 0.5 + (t - resume) / leg / 2;

const response = (d, x, title, fields, used) => {
  d.text(title, x, 160, soft);
  fields.forEach((text, i) => d.box(x, 195 + i * 44, 190, 34, {
    fill: used.includes(i) ? "#d9f7ea" : "#eef0f7",
    stroke: used.includes(i) ? green : "#c9cee3",
    ink: used.includes(i) ? "#0b1020" : idle,
    text
  }));
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 2,
  route: true,
  risk: {items: [
    "One expensive query can load every service behind the endpoint.",
    "POST queries skip HTTP and CDN caching unless you add persisted queries.",
    "A response can be 200 OK and still carry errors. Monitor them."
  ]},
  nodes: {
    clients: {kind: "clients", at: [90, 302], caption: "Mobile app", color: violet},
    gateway: {kind: "service", at: [300, 270], caption: "GraphQL", color: green},
    users: {kind: "service", at: [545, 180], caption: "Users", color: cyan},
    orders: {kind: "service", at: [700, 256], caption: "Orders", color: cyan},
    products: {kind: "service", at: [545, 314], caption: "Products", color: cyan}
  },
  links: rest,
  monitor: {title: "SCREEN LOAD MS", rest: 900, max: 4500, alarmAbove: 500},
  steps: [
    {
      seconds: 5.5,
      title: "One screen, five calls",
      note: "A name, three orders and their products: five requests on a mobile network.",
      alarm: true,
      nodes: () => ({gateway: {hidden: true}}),
      traffic: d => {
        d.trip(toUsers, d.t / 1.6, {...call, label: "1"});
        d.trip(toOrders, (d.t - 1.6) / 1.8, {...call, label: "2"});
        [0, 1, 2].forEach(i => d.trip(toProducts, (d.t - 3.5 - i * 0.25) / 1.4, {...call, label: `${i + 3}`}));
      }
    },
    {
      seconds: 5,
      title: "Mostly unused data",
      note: "Each endpoint returns a fixed shape. The screen reads only the green fields.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        response(d, 180, "GET /users/7", ["name", "email", "address", "birthday", "settings"], [0]);
        response(d, 400, "GET /users/7/orders", ["id", "total", "productId", "address", "payment"], [1, 2]);
        response(d, 620, "GET /products/3", ["name", "description", "images", "stock", "reviews"], [0]);
      }
    },
    {
      seconds: 5.5,
      title: "Add a GraphQL layer",
      note: "One request names the fields. The server calls the services for the client.",
      links: graph,
      monitor: t => lerp(900, 250, ease((t - 0.5) / 1.5)),
      nodes: t => ({gateway: {scale: lerp(0.3, 1, ease(t / 0.6))}}),
      traffic: d => {
        d.box(262, 165, 440, 30, {stroke: green, text: "{ user { name orders { total product { name }}}}"});
        d.trip(query, held(d.t - 0.6, 3.5, 0.8), {color: violet, back: green, label: "query", backLabel: "data"});
        d.trip(userCall, (d.t - 1.5) / 1.1, inner);
        d.trip(orderCall, (d.t - 2.2) / 1.1, inner);
        [0, 1, 2].forEach(i => d.trip(productCall, (d.t - 3 - i * 0.15) / 0.9, inner));
      }
    },
    {
      seconds: 5.5,
      title: "N+1 in the resolvers",
      note: "The product resolver runs once per order: 100 orders make 100 calls.",
      alarm: true,
      links: graph,
      monitor: t => lerp(250, 800, ease(t / 3.5)),
      nodes: () => ({products: {color: red, metric: "100 calls", shake: true}}),
      traffic: d => {
        d.trip(query, held(d.t, 4.7, 0.7), {color: violet, back: amber});
        [1, 2, 3, 4, 5, 6, 7, 8].forEach(i => d.trip(productCall, (d.t - 0.4 - i * 0.4) / 1.1, {color: red, label: `${i}`}));
      }
    },
    {
      seconds: 5,
      title: "Batch the lookups",
      note: "A loader collects the ids of one query and asks the service once.",
      links: graph,
      monitor: t => lerp(800, 270, ease(t / 1.2)),
      nodes: () => ({products: {color: green, metric: "1 call"}}),
      traffic: d => {
        d.trip(query, held(d.t, 3.6, 0.7), {color: violet, back: green, label: "query", backLabel: "data"});
        d.trip(productCall, (d.t - 1) / 2.4, {...inner, label: "100 ids", backLabel: "100 rows"});
      }
    },
    {
      seconds: 6,
      title: "The client picks cost",
      note: "Trade-off: one nested query fans out widely. Limit depth and query cost.",
      alarm: true,
      links: graph,
      monitor: t => lerp(270, 4200, ease((t - 1) / 3)),
      nodes: t => {
        const hot = t > 1.5 ? {color: red, shake: true} : {};
        return {gateway: hot, users: hot, orders: hot, products: {...hot, metric: "overloaded"}};
      },
      traffic: d => {
        d.box(262, 165, 440, 30, {stroke: red, text: "{ users { orders { product { reviews { text }}}}}"});
        d.trip(query, held(d.t, 9, 0.9), {color: red, label: "query"});
        [userCall, orderCall, productCall].forEach(route => d.flow(route, [1, 1.7, 2.4, 3.1, 3.8, 4.5], 1.2, {color: red}));
      }
    }
  ]
});
