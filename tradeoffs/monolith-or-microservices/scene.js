const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const split = [["clients", "orders"], ["orders", "payments"], ["orders", "stock"]];
const hidden = {clients: {hidden: true}, orders: {hidden: true}, payments: {hidden: true}, stock: {hidden: true}};
const visible = {clients: {hidden: false}, orders: {hidden: false}, payments: {hidden: false}, stock: {hidden: false}};
const modules = ["orders", "payments", "stock"];

const column = (d, x, color, fill, title, rows) => {
  d.box(x, 162, 340, 36, {fill, stroke: color, text: title});
  rows.forEach((text, i) => {
    if (d.t > 0.4 + i * 0.6) d.box(x, 215 + i * 48, 340, 34, {stroke: color, text});
  });
};

const releasing = on => on ? {fill: "#fff3cc", stroke: amber} : {};

Diagram.run({
  risk: {items: [
    "Monolith: one bad change can block or break every team's release.",
    "Microservices: you need tracing, retries and versioned contracts.",
    "Wrong boundaries are far more expensive to fix across services."
  ]},
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  nodes: {
    clients: {kind: "clients", at: [95, 290], caption: "Client", color: violet, hidden: true},
    orders: {kind: "service", at: [290, 240], caption: "Orders", color: green, metric: "own database", hidden: true},
    payments: {kind: "service", at: [640, 180], caption: "Payments", color: cyan, metric: "own database", hidden: true},
    stock: {kind: "service", at: [500, 312], caption: "Stock", color: amber, metric: "own database", hidden: true}
  },
  links: [],
  monitor: {title: "SHIPPED PER FIX", rest: 0, max: 3, alarmAbove: 2},
  steps: [
    {
      seconds: 4,
      title: "One shop, three teams",
      note: "An order needs orders, payments and stock. Each has its own team.",
      traffic: d => {
        d.box(400, 170, 190, 34, {fill: "#eeecff", stroke: violet, text: "place order"});
        modules.forEach((name, i) => {
          const x = 180 + i * 220;
          d.line(400, 188, x, 270, "#c9cee3", 3);
          d.box(x, 290, 160, 40, {text: name});
          d.text(`team ${i + 1}`, x, 334, idle);
        });
        if (d.t > 1.8) d.text("one deployment, or three?", 400, 385, amber);
      }
    },
    {
      seconds: 6,
      title: "Monolith: one process",
      note: "Modules call each other in memory. One database, one transaction.",
      traffic: d => {
        d.box(400, 236, 640, 130, {fill: "#eef0f7", stroke: violet});
        d.text("one deployment", 400, 190, violet);
        d.line(180, 250, 620, 250, "#c9cee3", 4);
        d.line(400, 302, 400, 350, "#c9cee3", 4);
        modules.forEach((name, i) => d.box(180 + i * 220, 250, 150, 40, {
          text: name,
          ...(d.t > 0.6 + i * 1.1 ? {fill: "#d9f7ea", stroke: green} : {})
        }));
        if (d.t > 0.4 && d.t < 3) d.box(lerp(180, 620, ease((d.t - 0.6) / 2.2)), 281, 14, 14, {fill: violet, stroke: violet});
        d.box(400, 370, 220, 36, d.t > 3.6 ? {fill: "#d9f7ea", stroke: green, text: "commit all 3"} : {text: "one database"});
      }
    },
    {
      seconds: 7,
      title: "Services: the network",
      note: "A call can fail after payment is taken. One transaction no longer covers it.",
      alarm: true,
      links: split,
      nodes: t => ({...visible, stock: {hidden: false, color: t > 3.8 ? red : amber, metric: t > 3.8 ? "timeout" : "own database"}}),
      traffic: d => {
        d.hop(["clients", "orders"], [0.1], 0.8, {color: violet, label: "order"});
        d.flow(["orders", "payments"], [1], 1.6, {color: violet, back: green, label: "charge", backLabel: "ok"});
        d.flow(["orders", "stock"], [2.8], 2, {color: violet, back: red, label: "reserve", backLabel: "timeout"});
        if (d.t > 4.8) d.text("charged, not reserved:", 180, 156, red);
        if (d.t > 4.8) d.text("a saga must undo or retry", 180, 180, red);
      }
    },
    {
      seconds: 7,
      title: "Payments ships a fix",
      note: "Monolith: all three modules ship again. Services: only payments ships.",
      monitor: t => t < 0.8 ? 0 : t < 2.8 ? 3 : 1,
      traffic: d => {
        d.text("modular monolith", 220, 145, violet);
        d.text("microservices", 580, 145, cyan);
        d.box(220, 265, 260, 200, {fill: d.t > 0.8 ? "#fff8e1" : "#eef0f7", stroke: d.t > 0.8 ? amber : violet});
        modules.forEach((name, i) => {
          d.box(220, 205 + i * 60, 180, 38, {text: name, ...releasing(d.t > 0.8)});
          d.box(580, 205 + i * 60, 180, 38, {text: name, ...releasing(d.t > 2.8 && name === "payments")});
        });
        if (d.t > 1.4) d.text("redeploys 3 modules", 220, 390, amber);
        if (d.t > 3.4) d.text("redeploys 1 service", 580, 390, green);
      }
    },
    {
      seconds: 6,
      title: "The price",
      note: "The monolith couples releases. Services add network and operations work.",
      traffic: d => {
        column(d, 215, violet, "#eeecff", "Modular monolith", ["teams wait for one release", "all modules scale together", "one crash can take down all"]);
        column(d, 585, cyan, "#dcf6fa", "Microservices", ["calls fail and add latency", "sagas and outboxes", "many things to run and trace"]);
      }
    },
    {
      seconds: 6,
      title: "How to choose",
      note: "Start with clear modules. Split when teams or load force you to.",
      traffic: d => {
        column(d, 215, violet, "#eeecff", "Choose modular monolith when", ["one or a few teams", "domain boundaries still move"]);
        column(d, 585, cyan, "#dcf6fa", "Choose microservices when", ["teams block each other's releases", "one part scales very differently"]);
      }
    }
  ]
});
