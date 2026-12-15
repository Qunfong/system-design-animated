const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, service: {hidden: true}, database: {hidden: true}};
const pale = {green: "#d9f7ea", red: "#fde3e8", amber: "#fff3cc", grey: "#eef0f7"};

const reviews = [
  "fits well", "late delivery", "size too small", "refund please",
  "love the colour", "parcel damaged", "refunded in 3 days", "would buy again"
];

const scan = d => {
  const row = Math.min(7, Math.floor(d.t * 1.5));
  d.text("table: reviews   where body like '%refund%'", 400, 140, idle);
  reviews.forEach((body, i) => {
    const hit = body.includes("refund");
    const active = i === row;
    d.box(400, 170 + i * 31, 340, 27, {
      fill: active ? (hit ? pale.green : pale.red) : i < row ? pale.grey : "#ffffff",
      stroke: active ? (hit ? green : red) : "#e3e6f1",
      text: `row ${i + 1}  ${body}`
    });
  });
};

const analyze = d => {
  d.box(400, 180, 300, 34, {text: "doc 7: Refunds were late"});
  if (d.t < 1.2) return;
  d.text("example analyzer: lowercase, split, stop words, stem", 400, 238, amber);
  const faded = d.t >= 3;
  const tokens = [["refunds", 230, green], ["were", 400, idle], ["late", 570, green]];
  tokens.forEach(([text, x, tone]) => d.box(x, 290, 110, 34, {
    text,
    fill: faded && text === "were" ? "#f4f5fa" : "#ffffff",
    stroke: faded && text === "were" ? "#e3e6f1" : "#c9cee3",
    ink: faded && text === "were" ? "#b4bacf" : "#0b1020"
  }));
  if (!faded) return;
  d.line(230, 308, 230, 343, green, 2);
  d.line(570, 308, 570, 343, green, 2);
  d.box(230, 360, 110, 34, {text: "refund", fill: pale.green, stroke: green});
  d.box(570, 360, 110, 34, {text: "late", fill: pale.green, stroke: green});
  if (d.t > 3.8) d.text("terms stored for doc 7", 400, 400, green);
};

const dictionary = [
  ["delivery", [3, 40]],
  ["late", [3, 7, 12, 40]],
  ["refund", [7, 12, 31]],
  ["shoe", [5, 12]],
  ["size", [5, 31]]
];

const postings = d => {
  const lit = d.t > 1.2;
  d.text("term", 170, 148, idle);
  d.text("posting list: sorted doc ids", 430, 148, idle);
  dictionary.forEach(([term, ids], row) => {
    const y = 185 + row * 44;
    d.box(170, y, 130, 34, {text: term, fill: pale.grey});
    ids.forEach((id, i) => {
      const mine = lit && id === 7;
      d.box(290 + i * 50, y, 44, 34, {text: `${id}`, fill: mine ? pale.green : "#ffffff", stroke: mine ? green : "#c9cee3"});
    });
  });
  if (lit) d.text("doc 7 'Refunds were late' sits in the lists of late and refund", 400, 408, green);
};

const left = [7, 12, 31];
const right = [3, 7, 12, 40];
const marks = [[0, 0], [0, 1], [1, 2], [2, 3]];

const intersect = d => {
  const step = Math.min(3, Math.floor(d.t / 1.2));
  const [i, j] = marks[step];
  const matched = left[i] === right[j];
  const found = [7, 12].filter((id, k) => d.t >= 1.2 + k * 1.2);
  d.text("query: refund AND late", 400, 150, violet);
  d.box(130, 215, 100, 34, {text: "refund", fill: pale.grey});
  d.box(130, 285, 100, 34, {text: "late", fill: pale.grey});
  left.forEach((id, k) => d.box(250 + k * 70, 215, 54, 34, {
    text: `${id}`,
    fill: k === i ? (matched ? pale.green : pale.amber) : "#ffffff",
    stroke: k === i ? (matched ? green : amber) : "#c9cee3"
  }));
  right.forEach((id, k) => d.box(250 + k * 70, 285, 54, 34, {
    text: `${id}`,
    fill: k === j ? (matched ? pale.green : pale.amber) : "#ffffff",
    stroke: k === j ? (matched ? green : amber) : "#c9cee3"
  }));
  d.box(130, 360, 100, 34, {text: "both", fill: pale.green, stroke: green});
  found.forEach((id, k) => d.box(250 + k * 70, 360, 54, 34, {text: `${id}`, fill: pale.green, stroke: green}));
  d.text("equal: keep it, move both. Otherwise move the smaller one.", 560, 250, idle);
};

const lag = d => {
  const indexed = d.t >= 3.6;
  d.box(130, 200, 150, 34, {text: "database", fill: pale.grey});
  d.box(130, 300, 150, 34, {text: "search index", fill: pale.grey});
  d.box(130, 370, 150, 34, {text: "query", fill: pale.grey});
  if (d.t >= 0.6) d.box(340, 200, 170, 34, {text: "doc 41 saved", fill: pale.green, stroke: green});
  if (d.t >= 0.6) {
    d.line(340, 218, indexed ? 600 : 340 + (600 - 340) * Math.min(1, (d.t - 0.6) / 3), indexed ? 282 : 218 + 64 * Math.min(1, (d.t - 0.6) / 3), amber, 3);
    d.text("refresh lag, often 1 s, configurable", 600, 244, amber);
  }
  if (indexed) d.box(600, 300, 190, 34, {text: "doc 41 indexed", fill: pale.green, stroke: green});
  if (d.t >= 1.6) d.box(430, 370, 250, 34, {
    text: indexed ? "refund: 7 12 31 41" : "refund: 7 12 31",
    fill: indexed ? pale.green : pale.red,
    stroke: indexed ? green : red
  });
  d.text(indexed ? "searchable after the refresh" : "doc 41 is saved but not searchable yet", 500, 410, indexed ? green : red);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "The index trails the database: a document you just saved may not be searchable yet.",
    "The analyzer is a choice: stemming merges words you may want apart, and changing it means reindexing.",
    "An update is a delete plus a new document, so heavy updates cost write and merge work."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "search text"},
    service: {kind: "service", at: [400, 256], caption: "Review service", color: green, metric: "50 QPS"},
    database: {kind: "database", at: [650, 204], caption: "Database", color: cyan, metric: "10,000,000 rows"}
  },
  links: [["clients", "service"], ["service", "database"]],
  monitor: {title: "DOCS READ", rest: 1, max: 10000000, alarmAbove: 1000},
  steps: [
    {
      seconds: 4,
      title: "Search the review text",
      note: "where body like '%refund%' on a table with ten million rows.",
      traffic: d => d.trip(["clients", "service", "database"], d.t / 3.8, {color: violet, back: green, label: "refund", backLabel: "hits"})
    },
    {
      seconds: 5.5,
      title: "LIKE scans every row",
      note: "A leading % rules out a B-tree: the database reads every row.",
      alarm: true,
      links: [],
      monitor: t => lerp(1, 10000000, ease(t / 5)),
      nodes: () => gone,
      traffic: scan
    },
    {
      seconds: 5,
      title: "Tokenise when writing",
      note: "An analyzer lowercases and splits; it may also drop stop words and stem.",
      links: [],
      monitor: () => 1,
      nodes: () => gone,
      traffic: analyze
    },
    {
      seconds: 5,
      title: "Term to posting list",
      note: "Each term points to a sorted list of the documents that contain it.",
      links: [],
      monitor: () => 1,
      nodes: () => gone,
      traffic: postings
    },
    {
      seconds: 6,
      title: "Intersect the lists",
      note: "refund AND late: walk both sorted lists once and keep the common ids.",
      links: [],
      monitor: () => 7,
      nodes: () => gone,
      traffic: intersect
    },
    {
      seconds: 6,
      title: "The price: index lag",
      note: "The index trails the database, and the analyzer you chose is hard to change.",
      links: [],
      monitor: () => 7,
      nodes: () => gone,
      traffic: lag
    }
  ]
});
