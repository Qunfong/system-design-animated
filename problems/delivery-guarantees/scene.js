const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {producers: {hidden: true}, queue: {hidden: true}, consumer: {hidden: true}, dlq: {hidden: true}};
const noDlq = {dlq: {hidden: true}};
const main = [["producers", "queue"], ["queue", "consumer"]];
const withDlq = [...main, ["queue", "dlq"]];
const put = ["producers", "queue"];
const work = ["queue", "consumer"];

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Messages in the dead letter queue are not handled: alert on it.",
    "Redelivery means duplicates: the consumer has to be idempotent.",
    "Setting a message aside breaks ordering for that key."
  ]},
  nodes: {
    producers: {kind: "clients", at: [140, 308], caption: "Producers", color: violet, metric: "20 msg/s"},
    queue: {kind: "queue", at: [390, 260], caption: "Queue", color: green, metric: "", fill: 0.2},
    consumer: {kind: "service", at: [650, 190], caption: "Consumer", color: cyan, metric: "ack when done", scale: 0.85},
    dlq: {kind: "queue", at: [650, 320], caption: "DLQ", color: idle, metric: "empty", fill: 0, scale: 0.85}
  },
  links: main,
  monitor: {title: "QUEUE DEPTH", rest: 0, max: 1000, alarmAbove: 100},
  steps: [
    {
      seconds: 5,
      title: "Ack when done",
      note: "The queue keeps a message until the consumer confirms it.",
      nodes: () => noDlq,
      traffic: d => {
        d.hop(put, [0.2, 1.8], 1, {color: violet, label: "msg"});
        d.flow(work, [1.2, 2.8], 1.8, {color: violet, back: green, label: "msg", backLabel: "ack"});
      }
    },
    {
      seconds: 5,
      title: "Crash before the ack",
      note: "No ack arrives, so the queue delivers the same message again.",
      nodes: t => ({...noDlq, consumer: t > 1.2 && t < 2.4 ? {color: red, metric: "crash", shake: true} : {}}),
      traffic: d => {
        if (d.t > 0.2 && d.t < 2.4) d.trip(work, Math.min(0.5, (d.t - 0.2) / 2), {color: violet, label: "msg 7"});
        d.flow(work, [2.6], 2.2, {color: amber, back: green, label: "msg 7 again", backLabel: "ack"});
      }
    },
    {
      seconds: 6,
      title: "Poison message",
      note: "One message always crashes the consumer, and blocks all behind it.",
      alarm: true,
      monitor: t => lerp(0, 1000, ease(t / 5)),
      nodes: t => ({...noDlq, queue: {fill: ease(t / 4), color: red}, consumer: {color: red, metric: "crash loop", shake: true}}),
      traffic: d => {
        d.flow(work, [0.2, 1.7, 3.2, 4.7], 1.4, {color: red, back: red, label: "msg 8", backLabel: "crash"});
        d.hop(put, [0, 0.8, 1.6, 2.4, 3.2, 4], 1, {color: violet});
      }
    },
    {
      seconds: 6,
      title: "Count the attempts",
      note: "Every redelivery raises a counter on the message.",
      links: [],
      monitor: () => 1000,
      nodes: () => gone,
      traffic: d => {
        const attempt = Math.min(5, 1 + Math.floor(d.t));
        d.box(400, 215, 300, 46, {stroke: red, text: "msg 8: bad JSON"});
        for (let i = 0; i < 5; i++) d.box(288 + i * 56, 290, 48, 42, {fill: i < attempt ? "#fde3e8" : "#ffffff", stroke: i < attempt ? red : "#e3e6f1", text: `${i + 1}`});
        d.text(attempt < 5 ? "attempts" : "limit reached: move it aside", 400, 370, attempt < 5 ? idle : amber);
      }
    },
    {
      seconds: 5,
      title: "Dead letter queue",
      note: "After 5 attempts it moves aside, and the rest of the queue flows again.",
      links: withDlq,
      monitor: t => lerp(1000, 0, ease(t / 3)),
      nodes: t => ({dlq: {scale: lerp(0.3, 0.85, ease(t / 0.6)), fill: t > 1.6 ? 0.2 : 0, metric: t > 1.6 ? "1 message" : "empty"}, queue: {fill: lerp(1, 0.2, ease(t / 3))}}),
      traffic: d => {
        d.hop(["queue", "dlq"], [0.6], 1, {color: red, label: "msg 8"});
        d.flow(work, [1.8, 2.6, 3.4], 1.4, {color: violet, back: green, backLabel: "ack"});
      }
    }
  ]
});
