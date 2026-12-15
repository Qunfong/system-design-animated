const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const part = (d, from, to) => (d.t - from) / (to - from);
const write = ["producer", "broker"];
const read = ["consumer", "broker"];
const gone = {producer: {hidden: true}, broker: {hidden: true}, consumer: {hidden: true}};
const looks = [
  {fill: "#e6e2ff", stroke: violet},
  {fill: "#d8f6fb", stroke: cyan},
  {fill: "#d9f7ea", stroke: green}
];
const held = {fill: "#fff3cc", stroke: amber};
const lost = {fill: "#fde3e8", stroke: red};
const done = {fill: "#d9f7ea", stroke: green};

const rows = [210, 270, 330];
const keysByPartition = [
  ["u2", "u5", "u2", "u8", "u5", "u2"],
  ["u7", "u3", "u7", "u7", "u3", "u7"],
  ["u9", "u4", "u9", "u4", "u9", "u9"]
];

const partitions = d => {
  d.text("partition = hash(key) mod 3", 400, 148, idle);
  d.text("offset", 80, 176, idle);
  keysByPartition[0].forEach((_, i) => d.text(`${i}`, 150 + i * 64, 176, idle));
  rows.forEach((y, row) => {
    d.box(80, y, 70, 34, {text: `P${row}`});
    keysByPartition[row].forEach((key, i) => {
      if (d.t > 0.3 + i * 0.4 + row * 0.1) d.box(150 + i * 64, y, 56, 38, {...looks[row], text: key});
    });
    if (d.t > 3.2 + row * 0.5) {
      d.line(520, y, 575, y, green, 3);
      d.box(640, y, 130, 38, {...done, text: `billing-${row + 1}`});
    }
  });
  if (d.t > 5.2) d.text("each partition has one reader in the group", 400, 385, green);
};

const ordering = d => {
  d.text("same key, same partition: order kept", 400, 150, green);
  d.box(70, 195, 56, 34, {text: "P1"});
  ["u7 placed", "u7 paid", "u7 shipped"].forEach((text, i) => {
    if (d.t > 0.4 + i * 0.6) d.box(190 + i * 140, 195, 124, 38, {...looks[1], text});
    if (i > 0 && d.t > 0.4 + i * 0.6) d.line(190 + (i - 1) * 140 + 62, 195, 190 + i * 140 - 62, 195, cyan, 3);
  });
  if (d.t > 2.4) d.text("different keys: no order between partitions", 400, 255, amber);
  if (d.t > 3) {
    d.box(70, 300, 56, 34, {text: "P0"});
    d.box(190, 300, 170, 38, {...looks[0], text: "order 5 placed"});
  }
  if (d.t > 3.6) {
    d.box(70, 355, 56, 34, {text: "P2"});
    d.box(190, 355, 170, 38, {...looks[2], text: "payment for 5"});
  }
  if (d.t > 4.2) {
    d.line(275, 355, 395, 355, red, 3);
    d.box(470, 355, 150, 38, {...lost, text: "handled 1st"});
    d.line(275, 300, 395, 300, amber, 3);
    d.box(470, 300, 150, 38, {...held, text: "handled 2nd"});
  }
  if (d.t > 5.4) d.text("fix: key both events by order id", 400, 398, green);
};

const cellX = i => 110 + i * 62;

const replay = d => {
  const position = Math.max(0, Math.min(8, Math.floor((d.t - 1) * 2.2)));
  d.text("partition P0, offsets 0 to 9", 400, 148, idle);
  for (let i = 0; i < 10; i++) {
    d.box(cellX(i), 215, 56, 40, {...(i < position ? done : looks[0]), text: `${i}`});
  }
  d.line(cellX(8), 183, cellX(8), 195, green, 3);
  d.box(cellX(8), 165, 120, 36, {...done, text: "billing @8"});
  d.line(cellX(position), 235, cellX(position), 272, violet, 3);
  d.box(cellX(position), 290, 110, 36, {...looks[0], text: `search @${position}`});
  d.text("default is latest: set auto.offset.reset=earliest", 400, 395, idle);
};

const lagAt = (t, from) => {
  if (t < from) return 0;
  if (t < 4.4) return Math.round((t - from) * 450);
  return Math.max(0, Math.round((4.4 - from) * 450 - (t - 4.4) * 1200));
};

const rebalance = d => {
  const rowStart = [2.2, 2.2, 1.2];
  const members = ["billing-1", "billing-2", "billing-3"];
  d.text("billing group: 3 consumers, 3 partitions", 400, 160, idle);
  rows.forEach((y, row) => {
    const crashed = row === 2 && d.t > 1.2;
    const paused = d.t > 2.2 && d.t < 4.4 && !crashed;
    const resumed = d.t >= 4.4;
    let look = done, text = `${members[row]}: reading P${row}`;
    if (crashed && !resumed) [look, text] = [lost, d.t > 2.2 ? "billing-3: gone" : "billing-3: crashed"];
    if (paused) [look, text] = [held, `${members[row]}: paused (rebalance)`];
    if (resumed) text = row === 2 ? "billing-1: also reads P2" : `${members[row]}: reading P${row}`;
    d.box(90, y + 5, 70, 34, {text: `P${row}`});
    d.line(125, y + 5, 250, y + 5, "#c9cee3", 2);
    d.box(420, y + 5, 340, 38, {...look, text});
    const lag = lagAt(d.t, rowStart[row]);
    d.text(`lag ${lag}`, 680, y + 5, lag > 0 ? amber : green);
  });
  if (d.t > 1.2 && d.t < 2.2) d.text("billing-3 stops sending heartbeats", 400, 385, red);
  if (d.t > 2.2 && d.t < 4.4) d.text("eager rebalance: nobody reads while partitions move", 400, 385, amber);
  if (d.t >= 4.4) d.text("reading resumes, lag drains", 400, 385, green);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 2,
  route: true,
  risk: {items: [
    "An eager rebalance pauses the whole group, and lag builds while partitions move.",
    "A hot key fills one partition: more consumers cannot help, extra ones stay idle.",
    "Retention deletes old records: a consumer behind for too long loses them."
  ]},
  nodes: {
    producer: {kind: "clients", at: [150, 308], caption: "Producer", color: violet, metric: "order 41"},
    broker: {kind: "database", at: [400, 256], caption: "orders-0", color: cyan, metric: "offsets 0-6"},
    consumer: {kind: "service", at: [650, 204], caption: "Consumer", color: green, metric: "next: 7"}
  },
  links: [["producer", "broker"], ["broker", "consumer"]],
  monitor: {title: "BILLING LAG", rest: 20, max: 6000, alarmAbove: 2000},
  steps: [
    {
      seconds: 5.5,
      title: "An append-only log",
      note: "Appending returns an offset. Each consumer keeps its own offset.",
      nodes: t => ({
        broker: {metric: t > 1.5 ? "offsets 0-7" : "offsets 0-6"},
        consumer: {metric: t > 4.6 ? "next: 8" : "next: 7"}
      }),
      traffic: d => {
        d.trip(write, part(d, 0.3, 2.5), {color: violet, back: green, label: "order 41", backLabel: "offset 7"});
        d.trip(read, part(d, 2.8, 5.2), {color: green, back: violet, label: "fetch from 7", backLabel: "order 41"});
      }
    },
    {
      seconds: 5.5,
      title: "One consumer falls behind",
      note: "Records arrive faster than one consumer reads: the lag keeps growing.",
      alarm: true,
      monitor: t => lerp(20, 5000, ease(t / 4.5)),
      nodes: () => ({
        producer: {metric: "3,000/s"},
        broker: {color: amber, metric: "log grows"},
        consumer: {color: red, metric: "1,000/s"}
      }),
      traffic: d => {
        d.flow(write, [0.1, 0.5, 0.9, 1.3, 1.7, 2.1, 2.5, 2.9, 3.3, 3.7], 1.4, {color: violet, back: green});
        d.flow(read, [0.4, 2.8], 2.2, {color: red, back: amber});
        d.text("log grows faster than it is read", 400, 165, red);
      }
    },
    {
      seconds: 6.5,
      title: "Partitions share the work",
      note: "The key picks the partition. In a group, each partition has one reader.",
      links: [],
      monitor: t => lerp(5000, 200, ease((t - 3) / 3)),
      nodes: () => gone,
      traffic: partitions
    },
    {
      seconds: 6.5,
      title: "Order only per partition",
      note: "One key keeps its order. Different partitions share no order.",
      alarm: true,
      links: [],
      monitor: () => 200,
      nodes: () => gone,
      traffic: ordering
    },
    {
      seconds: 6.5,
      title: "A new group replays",
      note: "Reading deletes nothing. A new group set to earliest replays from offset 0.",
      links: [],
      monitor: () => 200,
      nodes: () => gone,
      traffic: replay
    },
    {
      seconds: 7,
      title: "A rebalance pauses reading",
      note: "Eager rebalance: a consumer dies, the whole group pauses and lag builds up.",
      alarm: true,
      links: [],
      monitor: t => lagAt(t, 2.2) * 2 + lagAt(t, 1.2),
      nodes: () => gone,
      traffic: rebalance
    }
  ]
});
