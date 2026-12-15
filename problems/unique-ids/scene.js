const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, service: {hidden: true}, database: {hidden: true}};
const call = ["clients", "service", "database"];
const pale = {green: "#d9f7ea", red: "#fde3e8", amber: "#fff3cc", grey: "#eef0f7"};

const twoCounters = d => {
  const clash = d.t >= 2.2;
  d.text("each shard has its own sequence", 400, 148, idle);
  [200, 600].forEach((x, i) => {
    d.box(x, 195, 220, 34, {text: i ? "database B" : "database A", fill: pale.grey});
    d.box(x, 255, 220, 34, {text: "next id: 42", fill: pale.amber, stroke: amber});
    d.line(x, 273, 400, 342, clash ? red : "#c9cee3", 2);
  });
  d.box(400, 360, 400, 34, {
    text: clash ? "merge: key 42 exists twice" : "merge into one table",
    fill: clash ? pale.red : "#ffffff",
    stroke: clash ? red : "#c9cee3"
  });
};

const hexRanges = ["0-1", "2-3", "4-5", "6-7", "8-9", "a-b", "c-d", "e-f"];
const uuidOrder = [1, 6, 0, 5, 7, 3, 2, 4];
const uuids = ["3f9a", "c71b", "09d2", "a4e8", "e15c", "7b03", "5d6f", "90c1"];

const randomIds = d => {
  const slot = Math.min(7, Math.floor(d.t / 0.6));
  const written = uuidOrder.slice(0, slot + 1);
  d.text("uuid v4: 122 random bits, no coordinator", 400, 148, idle);
  d.text("first hex digit picks the index range", 400, 195, idle);
  hexRanges.forEach((range, i) => {
    const hit = i === uuidOrder[slot];
    d.box(100 + i * 84, 262, 76, 34, {
      text: range,
      fill: hit ? pale.amber : written.includes(i) ? pale.grey : "#ffffff",
      stroke: hit ? amber : "#c9cee3"
    });
  });
  d.text(`${uuids[slot]}...`, 100 + uuidOrder[slot] * 84, 302, amber);
  d.text("16 bytes per key, a random page every time", 400, 370, idle);
};

const layout = d => {
  const parts = [
    {x: 85, w: 10, text: "", at: 0},
    {x: 295, w: 410, text: "41 bits", at: 0.7},
    {x: 550, w: 100, text: "10 bits", at: 1.4},
    {x: 660, w: 120, text: "12 bits", at: 2.1}
  ];
  d.text("64 bits = 8 bytes: fits a signed bigint", 400, 160, violet);
  parts.forEach((part, i) => {
    if (d.t < part.at) return;
    d.box(part.x, 230, part.w, 40, {text: part.text, fill: i === 0 ? pale.grey : pale.green, stroke: i === 0 ? "#c9cee3" : green});
  });
  d.text("sign: 0", 85, 205, idle);
  if (d.t >= 0.7) d.text("timestamp, ms since an epoch", 295, 285, idle);
  if (d.t >= 1.4) d.text("machine id", 550, 285, idle);
  if (d.t >= 2.1) d.text("sequence", 670, 285, idle);
  if (d.t >= 2.8) d.text("41 bits of milliseconds last about 69.7 years", 400, 340, green);
  if (d.t >= 3.4) d.text("10 bits: 1,024 machines", 400, 368, green);
  if (d.t >= 4) d.text("12 bits: 4,096 ids per millisecond per machine", 400, 396, green);
};

const ordered = [["T+0", 3, 0], ["T+0", 3, 1], ["T+0", 7, 0], ["T+1", 7, 0], ["T+2", 3, 0], ["T+2", 7, 0]];

const append = d => {
  const shown = Math.min(6, Math.floor(d.t / 0.7) + 1);
  ordered.slice(0, shown).forEach(([time, machine, sequence], i) => d.box(215, 175 + i * 38, 230, 30, {
    text: `${time}  m${machine}  #${sequence}`,
    fill: i === shown - 1 ? pale.green : "#ffffff",
    stroke: i === shown - 1 ? green : "#c9cee3"
  }));
  d.text("index leaves", 590, 255, idle);
  [450, 520, 590, 660, 730].forEach((x, i) => d.box(x, 300, 60, 34, {
    fill: i === 4 ? pale.green : pale.grey,
    stroke: i === 4 ? green : "#c9cee3"
  }));
  d.text("new ids land on the last leaf", 590, 350, green);
};

const skew = d => {
  if (d.t < 4) {
    const back = d.t >= 2.2;
    d.text("machine 3 issued earlier", 400, 148, idle);
    ["T+5  #0", "T+6  #0", "T+7  #0"].forEach((text, i) => d.box(240 + i * 120, 200, 110, 34, {
      text,
      fill: back && i === 0 ? pale.red : "#ffffff",
      stroke: back && i === 0 ? red : "#c9cee3"
    }));
    if (d.t >= 1.2) d.text("NTP steps the clock back to T+5", 400, 262, amber);
    if (back) {
      d.line(240, 218, 240, 302, red, 2);
      d.box(240, 320, 110, 34, {text: "T+5  #0", fill: pale.red, stroke: red});
      d.text("same id again: duplicate key", 480, 320, red);
    }
    if (d.t >= 3) d.text("guard: refuse to issue until the clock catches up", 400, 395, green);
    return;
  }
  d.text("two hosts configured with machine id 3", 400, 148, idle);
  [200, 600].forEach((x, i) => {
    d.box(x, 205, 220, 34, {text: i ? "host B  machine 3" : "host A  machine 3", fill: pale.grey});
    d.line(x, 223, 400, 292, d.t >= 5 ? red : "#c9cee3", 2);
  });
  d.box(400, 310, 360, 34, {text: "both issue T+9  m3  #0", fill: d.t >= 5 ? pale.red : "#ffffff", stroke: d.t >= 5 ? red : "#c9cee3"});
  if (d.t >= 6) d.text("machine ids need a registry or a lease", 400, 380, green);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "A clock that steps back can reissue ids: refuse to issue until it catches up.",
    "Machine ids must be assigned without clashes, or two hosts produce the same ids.",
    "Ids are only roughly time-ordered across machines, and they reveal when and how fast you create rows."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "new order"},
    service: {kind: "service", at: [400, 256], caption: "Order service", color: green, metric: "1 writer"},
    database: {kind: "database", at: [650, 204], caption: "Database", color: cyan, metric: "sequence: 42"}
  },
  links: [["clients", "service"], ["service", "database"]],
  monitor: {title: "DUPLICATE IDS", rest: 0, max: 2, alarmAbove: 0.5},
  steps: [
    {
      seconds: 4,
      title: "One writer, one counter",
      note: "A database sequence hands out 41, 42, 43: unique, but one place to ask.",
      traffic: d => d.trip(call, d.t / 3.8, {color: violet, back: green, label: "order", backLabel: "id 42"})
    },
    {
      seconds: 5.5,
      title: "Two counters, same id",
      note: "Each shard counts alone, both hand out 42: the merge hits a duplicate key.",
      alarm: true,
      links: [],
      monitor: t => t >= 2.2 ? 1 : 0,
      nodes: () => gone,
      traffic: twoCounters
    },
    {
      seconds: 5.5,
      title: "UUID v4: no coordination",
      note: "Random 122-bit ids need no coordinator, but hit random index pages.",
      links: [],
      nodes: () => gone,
      traffic: randomIds
    },
    {
      seconds: 5.5,
      title: "Snowflake: pack the time",
      note: "Timestamp, machine id, sequence in 64 bits: unique, no call per id.",
      links: [],
      nodes: () => gone,
      traffic: layout
    },
    {
      seconds: 5.5,
      title: "Time-ordered, still unique",
      note: "Ids grow roughly with time, so inserts mostly append at the right edge.",
      links: [],
      nodes: () => gone,
      traffic: append
    },
    {
      seconds: 7.5,
      title: "Price: clock, machine id",
      note: "A clock that steps back, or two hosts with one machine id, make duplicates.",
      alarm: true,
      links: [],
      monitor: t => t < 2.2 ? 0 : t < 5 ? 1 : 2,
      nodes: () => gone,
      traffic: skew
    }
  ]
});
