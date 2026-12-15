const {violet, cyan, green, red, amber} = Diagram.colors;
const {ease, lerp} = Diagram;

const sync = [["clients", "orders"], ["orders", "email"]];
const async = [["clients", "orders"], ["orders", "queue"], ["queue", "email"]];
const gone = {clients: {hidden: true}, orders: {hidden: true}, email: {hidden: true}};

const column = (d, x, color, fill, title, rows) => {
  d.box(x, 162, 340, 36, {fill, stroke: color, text: title});
  rows.forEach((text, i) => {
    if (d.t > 0.4 + i * 0.6) d.box(x, 215 + i * 48, 340, 34, {stroke: color, text});
  });
};

Diagram.run({
  risk: {items: [
    "Synchronous: a slow dependency makes you slow, so set timeouts.",
    "Asynchronous: the caller needs another way to learn the outcome.",
    "Asynchronous: messages arrive twice, so consumers must be idempotent."
  ]},
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  nodes: {
    clients: {kind: "clients", at: [120, 290], caption: "Client", color: violet},
    orders: {kind: "service", at: [350, 236], caption: "Order service", color: green},
    email: {kind: "service", at: [660, 236], caption: "Mail service", color: cyan, metric: "2 s per mail"},
    queue: {kind: "queue", at: [505, 310], caption: "Queue", color: amber, hidden: true}
  },
  links: sync,
  monitor: {title: "USER WAIT MS", rest: 80, max: 5000, alarmAbove: 500},
  steps: [
    {
      seconds: 4,
      title: "An order needs a mail",
      note: "Saving the order takes 80 ms. Sending the confirmation mail takes 2 s.",
      traffic: d => {
        d.trip(["clients", "orders"], (d.t - 0.2) / 2, {color: violet, back: violet, label: "order", backLabel: "?"});
        if (d.t > 1.2) d.text("send the mail now, or later?", 350, 160, "#687089");
      }
    },
    {
      seconds: 6,
      title: "Sync: wait for the mail",
      note: "The client gets its answer only after the mail is sent: 2,080 ms.",
      monitor: t => lerp(80, 2080, ease((t - 1.2) / 2.4)),
      traffic: d => {
        const progress = d.t < 1.4 ? (d.t - 0.2) / 2.4 : d.t < 3.8 ? 0.5 : 0.5 + (d.t - 3.8) / 3.2;
        d.trip(["clients", "orders", "email"], progress, {color: violet, back: green, label: "order", backLabel: "sent"});
        if (d.t > 1.4 && d.t < 3.8) d.text("sending, 2 s", 660, 160, amber);
      }
    },
    {
      seconds: 6,
      title: "Async: hand off",
      note: "The order is queued and the client answered. The mail goes out later.",
      links: async,
      monitor: () => 80,
      nodes: t => ({queue: {hidden: false, fill: t > 1.2 && t < 3 ? 0.2 : 0}}),
      traffic: d => {
        d.flow(["clients", "orders", "queue"], [0.2], 2.4, {color: violet, back: green, label: "order", backLabel: "accepted"});
        d.hop(["queue", "email"], [3], 2, {color: amber, label: "mail"});
      }
    },
    {
      seconds: 7,
      title: "The mail service is down",
      note: "Sync: the order fails too. Async: the order is accepted, the mail waits.",
      alarm: true,
      links: [...sync, ["orders", "queue"], ["queue", "email"]],
      monitor: t => t < 3.5 ? lerp(80, 5000, ease(t / 2)) : 80,
      nodes: t => ({
        email: {color: red, metric: "down"},
        queue: {hidden: false, fill: t > 4.6 ? 0.2 : 0, metric: t > 4.6 ? "1 waiting" : "empty"}
      }),
      traffic: d => {
        d.flow(["clients", "orders", "email"], [0.2], 3, {color: violet, back: red, label: "order", backLabel: "500"});
        d.flow(["clients", "orders", "queue"], [3.6], 2, {color: violet, back: green, label: "order", backLabel: "accepted"});
        if (d.t > 3) d.text("sync: the order fails", 190, 150, red);
        if (d.t > 5.4) d.text("async: accepted, mail waits", 190, 172, green);
      }
    },
    {
      seconds: 6,
      title: "The price",
      note: "Sync ties you to the receiver. Async gives up knowing the outcome now.",
      links: [],
      monitor: () => 80,
      nodes: () => gone,
      traffic: d => {
        column(d, 215, violet, "#eeecff", "Synchronous", ["your latency adds theirs", "their outage is your outage", "bursts hit the receiver directly"]);
        column(d, 585, amber, "#fff3cc", "Asynchronous", ["user sees: we are working on it", "a queue to run and watch", "duplicates and late failures"]);
      }
    },
    {
      seconds: 6,
      title: "How to choose",
      note: "Sync when the next step needs the answer. Async when it can happen later.",
      links: [],
      monitor: () => 80,
      nodes: () => gone,
      traffic: d => {
        column(d, 215, violet, "#eeecff", "Choose sync when", ["user cannot go on without it", "the call is quick", "the receiver is reliable"]);
        column(d, 585, amber, "#fff3cc", "Choose async when", ["the work is slow or bursty", "it only has to happen eventually", "receiver may be down for a while"]);
      }
    }
  ]
});
