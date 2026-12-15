const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {producer: {hidden: true}, queue: {hidden: true}, a: {hidden: true}, b: {hidden: true}};
const noConsumerB = {b: {hidden: true}};
const GOOD = "#d9f7ea";
const BAD = "#fde3e8";
const WARN = "#fff3cc";
const GREY = "#eef0f7";

const arrivals = [1.4, 2];
const deletions = [3.4, 5.4];
const stored = t => arrivals.filter(at => t >= at).length - deletions.filter(at => t >= at).length;

const slot = i => 130 + i * 90;
const wide = i => 100 + i * 66;

const logRow = (d, count, tone) => {
  for (let i = 0; i < count; i++) {
    d.box(slot(i), 215, 72, 40, {text: `#${i + 1}`, ...tone(i)});
    d.text(`offset ${i}`, slot(i), 252, idle);
  }
};

const cursor = (d, name, position, y, color, fill) => {
  d.line(slot(position), 270, slot(position), y - 15, color, 2);
  d.box(slot(position), y, 80, 30, {text: `${name}: ${position}`, fill, stroke: color});
};

const appended = t => [0, 1, 2, 3, 4, 5].filter(i => t > 0.4 + i * 0.6).length;
const readByA = t => [0, 1, 2, 3, 4, 5].filter(i => t > 0.8 + i * 0.6).length;

const retained = t => 6 + [0, 1, 2, 3].filter(i => t > 0.8 + i).length;

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A log replays: consumers must be idempotent, because an offset can be read again.",
    "A consumer that lags past the retention loses messages it never read.",
    "Order holds only inside one partition, so choose the partition key with care."
  ]},
  nodes: {
    producer: {kind: "clients", at: [100, 310], caption: "Producer", color: violet},
    queue: {kind: "queue", at: [330, 255], caption: "Queue", color: amber, fill: 0},
    a: {kind: "service", at: [570, 185], caption: "Consumer A", color: green},
    b: {kind: "service", at: [570, 315], caption: "Consumer B", color: cyan}
  },
  links: [["producer", "queue"], ["queue", "a"]],
  monitor: {title: "MESSAGES STORED", rest: 0, max: 10, alarmAbove: 8},
  steps: [
    {
      seconds: 6.5,
      title: "Task queue",
      note: "A message leaves the queue only when the consumer acks it.",
      monitor: stored,
      nodes: t => ({...noConsumerB, queue: {fill: stored(t) / 5, metric: `${stored(t)} stored`}, a: {metric: "ack deletes"}}),
      traffic: d => {
        [0.2, 0.8].forEach((at, i) => d.hop(["producer", "queue"], [at], 1.2, {color: violet, label: `#${i + 1}`}));
        [1.5, 3.5].forEach((at, i) => d.hop(["queue", "a"], [at], 1, {color: amber, label: `#${i + 1}`}));
        d.hop(["a", "queue"], [2.6, 4.6], 0.8, {color: green, label: "ack"});
      }
    },
    {
      seconds: 5.5,
      title: "A late consumer",
      note: "Consumer B joins late and wants #1 and #2. They were deleted after the acks.",
      alarm: true,
      links: [["producer", "queue"], ["queue", "a"], ["queue", "b"]],
      monitor: () => 0,
      nodes: t => ({
        queue: {fill: 0, metric: "0 stored"},
        a: {metric: ""},
        b: t > 2.4 ? {color: red, metric: "nothing to read"} : {metric: "wants #1, #2"}
      }),
      traffic: d => d.trip(["b", "queue"], (d.t - 0.8) / 3.2, {color: violet, back: red, label: "read #1", backLabel: "empty"})
    },
    {
      seconds: 6,
      title: "A log keeps messages",
      note: "A log keeps every message. Reading only moves that consumer's offset.",
      links: [],
      monitor: appended,
      nodes: () => gone,
      traffic: d => {
        d.text("log: the oldest message is on the left", 400, 150, idle);
        logRow(d, appended(d.t), () => ({fill: WARN, stroke: amber}));
        const read = readByA(d.t);
        if (read > 0) cursor(d, "A", read, 315, green, GOOD);
        if (d.t > 4.6) d.text("reading does not delete: #1 to #6 stay", 400, 385, green);
      }
    },
    {
      seconds: 6.5,
      title: "A late consumer replays",
      note: "Consumer B starts at offset 0 and replays everything. A does not notice.",
      links: [],
      monitor: () => 6,
      nodes: () => gone,
      traffic: d => {
        const reading = d.t > 0.6 ? Math.min(6, Math.floor((d.t - 0.6) / 0.7)) : 0;
        d.text("B has its own offset, A is not affected", 400, 150, idle);
        logRow(d, 6, i => i < reading ? {fill: GOOD, stroke: green} : {fill: WARN, stroke: amber});
        cursor(d, "A", 6, 315, green, GOOD);
        cursor(d, "B", reading, 365, cyan, "#ffffff");
        if (reading === 6) d.text("B caught up", 560, 365, green);
      }
    },
    {
      seconds: 7,
      title: "The price: retention",
      note: "Price: storage. A consumer that lags past the retention loses messages.",
      alarm: true,
      links: [],
      monitor: t => Math.min(6, retained(t)),
      nodes: () => gone,
      traffic: d => {
        const total = retained(d.t), firstKept = total - 6;
        d.text("retention keeps the newest 6 messages", 400, 150, idle);
        for (let i = 0; i < total; i++) {
          const expired = i < firstKept;
          d.box(wide(i), 215, 58, 40, expired ? {text: "gone", fill: GREY, stroke: "#c9cee3"} : {text: `#${i + 1}`, fill: WARN, stroke: amber});
        }
        const lost = firstKept > 2;
        d.line(wide(2), 245, wide(2), 295, lost ? red : cyan, 2);
        d.box(wide(2), 312, 80, 30, {text: "C: 2", fill: lost ? BAD : "#ffffff", stroke: lost ? red : cyan});
        d.text("slow consumer C has read #1 and #2", 400, 365, idle);
        if (firstKept >= 4) d.text("#3 and #4 are lost for C", 400, 395, red);
      }
    }
  ]
});
