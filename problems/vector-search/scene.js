const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {client: {hidden: true}, search: {hidden: true}, store: {hidden: true}};
const full = ["client", "search", "store"];
const grey = "#c9cee3";
const white = "#ffffff";
const mint = "#d9f7ea";
const rose = "#fde3e8";
const sand = "#fff3cc";

const scan = (d, done) => {
  d.text("query q is compared with every vector", 400, 150, idle);
  for (let i = 0; i < 20; i++) {
    const x = 160 + (i % 5) * 120;
    const y = 190 + Math.floor(i / 5) * 48;
    const seen = i < done;
    d.box(x, y, 100, 34, {
      fill: seen ? rose : white,
      stroke: seen ? red : grey,
      text: i === 19 ? "v100M" : `v${i + 1}`
    });
  }
  d.text("100,000,000 distances for one question", 400, 395, red);
};

const clusters = (d, t) => {
  d.text("vectors grouped around 4 centroids (real: thousands)", 400, 150, idle);
  const xs = [140, 300, 460, 620];
  const picked = 2;
  xs.forEach((x, i) => {
    const chosen = t > 2.4 && i === picked;
    d.box(x, 330, 140, 70, {
      fill: chosen ? mint : t > 2.4 ? "#eef0f7" : white,
      stroke: chosen ? green : grey,
      text: `cluster ${i + 1}`
    });
    d.box(x, 220, 100, 34, {fill: white, stroke: t > 1 && t < 2.4 ? amber : grey, text: `c${i + 1}`});
    if (chosen) d.line(x, 237, x, 295, green, 3);
  });
  d.box(400, 170, 150, 34, {fill: sand, stroke: amber, text: "query q"});
  if (t > 1) xs.forEach(x => d.line(400, 187, x, 203, t < 2.4 ? amber : "#e3e6f1", 2));
  if (t > 1 && t < 2.4) d.text("1. which centroid is closest?", 400, 275, amber);
  if (t > 2.4) d.text("2. scan only cluster 3: about 25,000 vectors", 400, 400, green);
};

const layers = [
  {y: 195, xs: [190, 450, 710], name: "layer 2"},
  {y: 270, xs: [190, 320, 450, 580, 710], name: "layer 1"},
  {y: 345, xs: [190, 255, 320, 385, 450, 515, 580, 645, 710], name: "layer 0"}
];

const route = [[0, 190], [0, 450], [1, 450], [1, 580], [2, 580], [2, 645]];

const graph = (d, lit, reveal) => {
  layers.forEach((layer, li) => {
    d.text(layer.name, 90, layer.y, idle);
    layer.xs.slice(1).forEach((x, i) => d.line(layer.xs[i], layer.y, x, layer.y, "#e3e6f1", 3));
  });
  [0, 1].forEach(li => layers[li].xs.forEach(x => d.line(x, layers[li].y, x, layers[li + 1].y, "#e3e6f1", 3)));
  for (let i = 1; i < route.length && i <= lit; i++) {
    const [la, xa] = route[i - 1];
    const [lb, xb] = route[i];
    d.line(xa, layers[la].y, xb, layers[lb].y, green, 4);
  }
  layers.forEach((layer, li) => layer.xs.forEach(x => {
    const onRoute = route.findIndex(([l, rx]) => l === li && rx === x);
    const on = onRoute >= 0 && onRoute <= lit;
    d.box(x, layer.y, 40, 26, {fill: on ? mint : white, stroke: on ? green : grey});
  }));
  if (reveal) d.text("q is closest to this one", 645, 392, green);
};

const bytes = (d, t) => {
  d.text("one vector, 768 dimensions", 400, 150, idle);
  d.box(400, 215, 560, 40, {fill: rose, stroke: red, text: "float32: 768 x 4 bytes = 3,072 bytes"});
  const w = t > 1.5 ? lerp(560, 18, ease(Math.min(1, (t - 1.5) / 1.6))) : 0;
  if (w > 0) {
    d.box(120 + w / 2, 300, w, 40, {fill: mint, stroke: green});
    if (w < 100) d.text("PQ code: 96 bytes", 220, 345, green);
  }
  if (t > 3.4) {
    d.text("100M vectors: about 307 GB raw, about 10 GB as codes", 400, 385, green);
    d.text("distances are estimated from the codes", 400, 408, amber);
  }
};

const price = (d, t) => {
  const rows = [
    [0.4, 190, "exact top 10  : 10 true neighbours", white, green],
    [1.4, 245, "ANN top 10    : 9 of them, 1 missed", sand, amber],
    [2.6, 300, "filter city=Oslo, 1% match: few hits or slow", sand, amber],
    [3.8, 355, "delete: only marked, space freed at rebuild", rose, red]
  ];
  d.text("what the speed costs", 400, 150, idle);
  rows.forEach(([at, y, text, fill, stroke]) => {
    if (t > at) d.box(400, y, 540, 40, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Recall is below 100%: measure it against an exact scan on real queries.",
    "A metadata filter on top of ANN can lower recall or slow the search.",
    "Deletes and updates are costly, and vectors of two models do not mix."
  ]},
  nodes: {
    client: {kind: "clients", at: [150, 308], caption: "App", color: violet, metric: "find similar"},
    search: {kind: "service", at: [400, 256], caption: "Search service", color: green, metric: "embed query"},
    store: {kind: "database", at: [650, 204], caption: "Vector store", color: cyan, metric: "100M vectors"}
  },
  links: [["client", "search"], ["search", "store"]],
  monitor: {title: "COMPARED", rest: 1, max: 100000000, alarmAbove: 1000000},
  steps: [
    {
      seconds: 4,
      title: "Find similar items",
      note: "A query vector comes in. The store holds 100 million embeddings.",
      traffic: d => d.trip(full, d.t / 3.8, {color: violet, back: green, label: "query q", backLabel: "top 10"})
    },
    {
      seconds: 5.5,
      title: "Exact scan",
      note: "Compare q with every vector: seconds per query, and it grows with the data.",
      alarm: true,
      links: [],
      monitor: t => lerp(1, 100000000, ease(t / 4.8)),
      nodes: () => gone,
      traffic: d => scan(d, Math.min(19, Math.floor(d.t * 3.6)))
    },
    {
      seconds: 6,
      title: "IVF: nearest clusters",
      note: "Group vectors first. At query time, scan only the closest cluster.",
      links: [],
      monitor: t => (t > 2.4 ? 29000 : 4),
      nodes: () => gone,
      traffic: d => clusters(d, d.t)
    },
    {
      seconds: 6,
      title: "HNSW: walk a graph",
      note: "Start at the sparse top layer and hop closer to q, layer by layer.",
      links: [],
      monitor: t => lerp(1, 1500, ease(Math.min(1, t / 5))),
      nodes: () => gone,
      traffic: d => graph(d, Math.min(5, Math.floor(d.t / 0.9)), d.t > 5)
    },
    {
      seconds: 6,
      title: "Quantization",
      note: "Store short codes instead of full vectors, so the index fits in RAM.",
      links: [],
      monitor: () => 1500,
      nodes: () => gone,
      traffic: d => bytes(d, d.t)
    },
    {
      seconds: 6,
      title: "The price",
      note: "Trade-off: a fast answer that is only close to the exact one.",
      links: [],
      alarm: true,
      monitor: () => 1500,
      nodes: () => gone,
      traffic: d => price(d, d.t)
    }
  ]
});
