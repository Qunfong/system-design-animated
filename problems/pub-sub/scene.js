const {violet, cyan, green, red, amber} = Diagram.colors;
const {ease, lerp} = Diagram;

const toOrders = ["clients", "orders"];
const toBilling = ["orders", "billing"];
const toEmail = ["orders", "email"];
const publish = ["clients", "orders", "topic"];
const billingCopy = ["topic", "billing"];
const emailCopy = ["topic", "email"];
const analyticsCopy = ["topic", "analytics"];
const direct = [toOrders, toBilling, toEmail];
const brokered = [toOrders, ["orders", "topic"], billingCopy, emailCopy];
const extended = [...brokered, analyticsCopy];
const ask = {color: violet, back: green, label: "order", backLabel: "201"};
const call = {color: violet, back: green};
const copy = {color: amber, label: "#42"};

const waiting = (t, start, resume, leg) => {
  if (t < start + leg) return (t - start) / leg / 2;
  return t < resume ? 0.5 : 0.5 + (t - resume) / leg / 2;
};
const noBroker = {topic: {hidden: true}, analytics: {hidden: true}};
const noAnalytics = {analytics: {hidden: true}};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Delivery is at least once: a consumer can get the same event again.",
    "Order saved but publish failed: subscribers never hear of it. Use an outbox.",
    "A slow subscriber builds a backlog until retention drops messages."
  ]},
  nodes: {
    clients: {kind: "clients", at: [90, 310], caption: "Client", color: violet},
    orders: {kind: "service", at: [235, 268], caption: "Orders", color: green, metric: ""},
    topic: {kind: "queue", at: [395, 210], caption: "Topic", color: amber, metric: "OrderPlaced", fill: 0.2},
    billing: {kind: "service", at: [620, 150], caption: "Billing", color: cyan, metric: ""},
    email: {kind: "service", at: [690, 314], caption: "Email", color: cyan, metric: ""},
    analytics: {kind: "service", at: [510, 314], caption: "Analytics", color: cyan, metric: ""}
  },
  links: direct,
  monitor: {title: "CHECKOUT MS", rest: 300, max: 3200, alarmAbove: 1000},
  steps: [
    {
      seconds: 5,
      title: "Direct calls",
      note: "Orders calls Billing, then Email, and only then answers the client.",
      nodes: () => noBroker,
      traffic: d => {
        d.trip(toOrders, waiting(d.t, 0, 3.9, 0.8), ask);
        d.trip(toBilling, (d.t - 0.9) / 1.4, call);
        d.trip(toEmail, (d.t - 2.4) / 1.4, call);
      }
    },
    {
      seconds: 5,
      title: "One slow consumer",
      note: "Email takes 3 s, so checkout takes 3 s. If Email is down, checkout fails.",
      alarm: true,
      monitor: t => lerp(300, 3100, ease((t - 1) / 2)),
      nodes: () => ({...noBroker, email: {color: red, metric: "3 s"}, orders: {color: amber, metric: "waiting"}}),
      traffic: d => {
        d.trip(toOrders, waiting(d.t, 0, 4.3, 0.6), ask);
        d.trip(toBilling, (d.t - 0.6) / 0.9, call);
        d.trip(toEmail, waiting(d.t, 1.5, 3.7, 1.2), {color: violet, back: red});
      }
    },
    {
      seconds: 5,
      title: "Publish one event",
      note: "Orders publishes to a topic, gets the broker ack and answers the client.",
      links: brokered,
      monitor: t => lerp(3100, 80, ease(t / 0.9)),
      nodes: t => ({...noAnalytics, topic: {scale: lerp(0.3, 1, ease(t / 0.6))}}),
      traffic: d => d.trip(publish, (d.t - 0.9) / 3.4, ask)
    },
    {
      seconds: 5.5,
      title: "A copy per subscriber",
      note: "Each subscription gets every event and works at its own pace.",
      links: brokered,
      monitor: () => 80,
      nodes: t => ({...noAnalytics, email: {color: amber, metric: t < 1.8 ? "backlog 1" : "backlog 3"}, billing: {metric: "up to date"}, topic: {fill: 0.6}}),
      traffic: d => {
        d.hop(billingCopy, [0.3, 2, 3.7], 1.3, copy);
        d.hop(emailCopy, [0.3], 6, copy);
      }
    },
    {
      seconds: 4.5,
      title: "Add a subscriber",
      note: "Analytics subscribes to new events. The Orders code does not change.",
      links: extended,
      monitor: () => 80,
      nodes: t => ({analytics: {scale: lerp(0.3, 1, ease(t / 0.6)), color: green, metric: "new"}}),
      traffic: d => [billingCopy, emailCopy, analyticsCopy].forEach(route => d.hop(route, [1], 1.8, {color: amber, label: "#43"}))
    },
    {
      seconds: 6.5,
      title: "Delivered twice",
      note: "Ack lost after the charge: #42 comes again. Consumers must be idempotent.",
      alarm: true,
      links: extended,
      monitor: () => 80,
      nodes: t => ({billing: t < 1.5 ? {metric: ""} : t < 4.6 ? {color: amber, metric: "charged €30"} : {color: red, metric: "charged €60"}}),
      traffic: d => {
        d.hop(billingCopy, [0.2], 1.3, copy);
        if (d.t > 1.7 && d.t < 3.2) {
          d.trip(["billing", "topic"], Math.min(0.25, (d.t - 1.7) / 2), {color: green, label: "ack"});
          d.block("topic", "billing", red);
        }
        d.hop(billingCopy, [3.3], 1.3, copy);
      }
    }
  ]
});
