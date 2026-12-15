const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {producer: {hidden: true}, queue: {hidden: true}, consumer: {hidden: true}};
const intake = ["producer", "queue", "consumer"];
const delivery = ["queue", "consumer"];
const park = ["queue", "dlq"];

const step = (d, y, at, text, fill, stroke) => {
  if (d.t > at) d.box(400, y, 460, 34, {fill, stroke, text});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Nobody reads the DLQ: alert on its depth, or poison messages are lost silently.",
    "Replay breaks ordering: m17 is handled after the messages that followed it.",
    "Retry with backoff first, or an outage floods the DLQ with healthy messages."
  ]},
  nodes: {
    producer: {kind: "service", at: [120, 308], caption: "Producer", color: violet, metric: "orders"},
    queue: {kind: "queue", at: [350, 256], caption: "Orders queue", color: green, metric: "depth 3", fill: 0.4},
    consumer: {kind: "service", at: [620, 168], caption: "Consumer", color: cyan, metric: "ok"},
    dlq: {kind: "queue", at: [590, 322], caption: "DLQ", color: amber, metric: "empty", scale: 0.85, hidden: true}
  },
  links: [["producer", "queue"], ["queue", "consumer"]],
  monitor: {title: "QUEUE DEPTH", rest: 3, max: 200, alarmAbove: 50},
  steps: [
    {
      seconds: 5,
      title: "A queue drains",
      note: "Messages arrive in order and the consumer handles them one by one.",
      traffic: d => d.hop(intake, [0.2, 1.4, 2.6], 2.2, {color: violet, label: "order"})
    },
    {
      seconds: 5.5,
      title: "A poison message",
      note: "m17 has bad JSON. The consumer fails and the broker delivers it again.",
      alarm: true,
      monitor: t => lerp(3, 30, ease(t / 5)),
      nodes: t => ({
        queue: {color: amber, metric: "m17 at the head"},
        consumer: {color: amber, metric: `attempt ${Math.min(4, 1 + Math.floor(t / 1.3))}`}
      }),
      traffic: d => d.flow(delivery, [0.2, 1.5, 2.8, 4.1], 1.2, {color: violet, back: red, label: "m17", backLabel: "fail"})
    },
    {
      seconds: 6,
      title: "It blocks the queue",
      note: "In an ordered queue nothing behind m17 moves, and retries burn capacity.",
      alarm: true,
      links: [],
      monitor: t => lerp(30, 180, ease(t / 5)),
      nodes: () => gone,
      traffic: d => {
        const behind = Math.min(6, Math.floor(d.t * 1.5));
        d.text("head of the queue", 110, 165, idle);
        d.box(110, 205, 80, 40, {fill: "#fde3e8", stroke: red, text: "m17"});
        for (let i = 0; i < behind; i++) d.box(210 + i * 90, 205, 70, 40, {text: `m${18 + i}`});
        d.text(`attempts on m17 (example): ${(1 + Math.floor(d.t * 240)).toLocaleString("en-US")}`, 400, 280, red);
        if (d.t > 1.5) d.text("nothing behind m17 is processed", 400, 325, red);
        if (d.t > 3) d.text("the same input fails the same way each time", 400, 370, idle);
      }
    },
    {
      seconds: 7,
      title: "N failures, then the DLQ",
      note: "After 3 failed attempts m17 moves to a DLQ, ideally with its error.",
      links: [["producer", "queue"], ["queue", "consumer"], ["queue", "dlq"]],
      monitor: t => lerp(180, 4, ease((t - 3.5) / 2)),
      nodes: t => ({
        dlq: {hidden: false, metric: t > 5.1 ? "1 message" : "empty"},
        queue: {color: t > 3.5 ? green : amber, metric: t > 3.5 ? "draining" : "m17 at the head"},
        consumer: {color: t > 4.2 ? cyan : amber, metric: t > 4.2 ? "ok" : `attempt ${Math.min(3, 1 + Math.floor(t / 1.3))}`}
      }),
      traffic: d => {
        d.flow(delivery, [0, 1.3, 2.6], 1.2, {color: violet, back: red, label: "m17", backLabel: "fail"});
        d.hop(park, [3.5], 1.6, {color: red, label: "m17 + error"});
        d.hop(delivery, [4.8, 5.6], 1.2, {color: violet, label: "m18"});
      }
    },
    {
      seconds: 6.5,
      title: "Alert, fix, replay",
      note: "Someone is alerted, fixes the cause, then replays the message.",
      links: [],
      monitor: () => 4,
      nodes: () => gone,
      traffic: d => {
        step(d, 185, 0.3, "alert: DLQ depth is 1", "#fff3cc", amber);
        step(d, 228, 1.4, "read m17: error invalid JSON", "#ffffff", "#c9cee3");
        step(d, 271, 2.6, "fix the producer and deploy", "#d9f7ea", green);
        step(d, 314, 3.8, "replay m17 to the orders queue", "#ede9ff", violet);
        step(d, 357, 5, "m17 processed", "#d9f7ea", green);
      }
    },
    {
      seconds: 6.5,
      title: "Price: an unread DLQ",
      note: "An unread DLQ is silent data loss, and a replay can break the order.",
      links: [],
      monitor: () => 4,
      nodes: () => gone,
      traffic: d => {
        d.text("processed in this order", 400, 160, idle);
        ["m16", "m18", "m19", "m20", "m17"].forEach((name, i) => {
          if (d.t > i * 0.3) d.box(130 + i * 100, 200, 70, 38, {fill: i === 4 ? "#fff3cc" : "#ffffff", stroke: i === 4 ? amber : "#e3e6f1", text: name});
        });
        if (d.t > 1.8) d.text("m17 came back after m20", 400, 252, amber);
        if (d.t > 2.4) d.text("DLQ depth, nobody alerted (example numbers)", 400, 297, idle);
        ["d1: 1", "d3: 14", "d7: 90", "d14: 1,100", "d30: 5,200"].forEach((text, i) => {
          if (d.t > 2.6 + i * 0.4) d.box(130 + i * 140, 338, 120, 36, {fill: i === 4 ? "#fde3e8" : "#ffffff", stroke: i === 4 ? red : "#c9cee3", text});
        });
        if (d.t > 5) d.text("retention expires: messages are deleted", 400, 396, red);
      }
    }
  ]
});
