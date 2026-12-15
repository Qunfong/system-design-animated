const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, service: {hidden: true}, database: {hidden: true}};
const pale = {green: "#d9f7ea", red: "#fde3e8", amber: "#fff3cc", grey: "#eef0f7"};

const seed = {value: 7};
const random = () => {
  seed.value = (seed.value * 1103515245 + 12345) % 2147483648;
  return seed.value / 2147483648;
};
const you = [570, 285];
const dots = [
  ...Array.from({length: 46}, () => [100 + random() * 600, 160 + random() * 235]),
  [548, 268], [592, 301], [577, 262]
];
const inBand = ([, y]) => Math.abs(y - you[1]) < 20;

const map = d => {
  const sweep = 100 + Math.min(1, d.t / 2.2) * 600;
  const banded = d.t >= 2.6;
  d.text("restaurants, two columns: lat and lon", 400, 142, idle);
  if (banded) d.box(400, you[1], 620, 40, {fill: pale.amber, stroke: amber});
  dots.forEach(dot => {
    const [x, y] = dot;
    const scanned = d.t < 2.4 && x < sweep;
    const tone = banded ? (inBand(dot) ? amber : "#c9cee3") : scanned ? red : "#c9cee3";
    d.box(x, y, 9, 9, {fill: tone, stroke: tone});
  });
  d.box(you[0], you[1], 70, 70, {fill: "rgba(0,0,0,0)", stroke: green});
  d.box(you[0], you[1], 12, 12, {fill: green, stroke: green});
  if (d.t < 2.4) {
    d.line(sweep, 155, sweep, 400, red, 2);
    d.text("no index: every row", 200, 408, red);
  } else if (banded) {
    d.text(`index on lat: ${dots.filter(inBand).length} rows in the band, all longitudes`, 330, 408, amber);
  }
};

const worldGrid = [
  ["b", "c", "f", "g", "u", "v", "y", "z"],
  ["8", "9", "d", "e", "s", "t", "w", "x"],
  ["2", "3", "6", "7", "k", "m", "q", "r"],
  ["0", "1", "4", "5", "h", "j", "n", "p"]
];
const levels = [
  ["u", "5,000 x 5,000 km", 380],
  ["u1", "1,250 x 625 km", 310],
  ["u17", "156 x 156 km", 240],
  ["u173", "39 x 20 km", 170],
  ["u173z", "4.9 x 4.9 km", 110]
];

const cells = d => {
  d.text("lat 52.3731, lon 4.8922  gives  u173zq", 400, 142, violet);
  if (d.t < 2.4) {
    worldGrid.forEach((row, r) => row.forEach((char, c) => {
      const mine = char === "u";
      d.box(130 + c * 70, 190 + r * 46, 66, 42, {text: char, fill: mine ? pale.green : "#ffffff", stroke: mine ? green : "#c9cee3"});
    }));
    d.text("first character: the world in 32 cells", 400, 396, idle);
    return;
  }
  levels.forEach(([prefix, size, width], i) => {
    if (d.t < 2.6 + i * 0.6) return;
    const y = 185 + i * 44;
    d.box(250, y, width, 34, {text: prefix, fill: i === 4 ? pale.green : "#ffffff", stroke: i === 4 ? green : "#c9cee3"});
    d.text(size, 590, y, i === 4 ? green : idle);
  });
  d.text("sizes are widest at the equator: cells narrow toward the poles", 400, 408, idle);
};

const sorted = [
  ["u173x4", "bakery"], ["u173y8", "sushi"], ["u173z0", "cafe"], ["u173zk", "noodle bar"],
  ["u173zq", "burger"], ["u173zw", "diner"], ["u176n2", "pizza"]
];

const prefixScan = d => {
  const active = d.t > 1;
  d.text("index on geohash, sorted as strings", 330, 148, idle);
  sorted.forEach(([hash, name], i) => {
    const inside = hash.startsWith("u173z");
    d.box(330, 185 + i * 31, 340, 27, {
      text: `${hash}  ${name}`,
      fill: active && inside ? pale.green : "#ffffff",
      stroke: active && inside ? green : "#e3e6f1"
    });
  });
  if (active) {
    d.text("range scan:", 640, 250, green);
    d.text("'u173z' to 'u173zz'", 640, 275, green);
    d.text("rows read: 4", 640, 310, green);
  }
};

const grid = [["u176n", "u176p", "u17d0"], ["u173y", "u173z", "u179b"], ["u173w", "u173x", "u1798"]];
const cellX = c => 250 + c * 150;
const cellY = r => 198 + r * 76;

const neighbours = (d, lit, found) => {
  grid.forEach((row, r) => row.forEach((hash, c) => {
    const on = lit(r, c);
    d.box(cellX(c), cellY(r), 146, 72, {text: hash, fill: on ? pale.green : "#ffffff", stroke: on ? green : "#c9cee3"});
  }));
  d.box(462, 292, 12, 12, {fill: violet, stroke: violet});
  d.text("you", 435, 292, violet);
  d.box(490, 292, 12, 12, {fill: found ? green : red, stroke: found ? green : red});
  d.text("cafe", 528, 292, found ? green : red);
  d.text("not to scale", 690, 148, idle);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 5,
  route: true,
  risk: {items: [
    "Cell size is a choice: too big reads many rows to filter, too small needs many cells per query.",
    "Close points can sit in cells with different prefixes: query the cell and its neighbours.",
    "Cells are rectangles: filter by real distance, and handle the poles and the 180th meridian."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "near me"},
    service: {kind: "service", at: [400, 256], caption: "Search service", color: green, metric: "50 QPS"},
    database: {kind: "database", at: [650, 204], caption: "Database", color: cyan, metric: "10,000,000 rows"}
  },
  links: [["clients", "service"], ["service", "database"]],
  monitor: {title: "ROWS READ", rest: 1, max: 10000000, alarmAbove: 1000},
  steps: [
    {
      seconds: 4,
      title: "Restaurants near me",
      note: "Two columns, lat and lon: there is no single order to search in.",
      traffic: d => d.trip(["clients", "service", "database"], d.t / 3.8, {color: violet, back: green, label: "52.37,4.89", backLabel: "places"})
    },
    {
      seconds: 5.5,
      title: "Two columns, no order",
      note: "An index on lat returns a band around the world, then lon is filtered.",
      alarm: true,
      links: [],
      monitor: t => lerp(1, 10000000, ease(t / 4.8)),
      nodes: () => gone,
      traffic: map
    },
    {
      seconds: 6,
      title: "Geohash: cells as strings",
      note: "Each character adds 5 bits: the cell becomes 32 times smaller in area.",
      links: [],
      monitor: () => 1,
      nodes: () => gone,
      traffic: cells
    },
    {
      seconds: 5,
      title: "Same prefix, same cell",
      note: "Sorted strings: one range scan on a plain index returns the whole cell.",
      links: [],
      monitor: () => 4,
      nodes: () => gone,
      traffic: prefixScan
    },
    {
      seconds: 5,
      title: "The border trap",
      note: "A cafe 30 m away sits in the next cell, and the prefix scan never sees it.",
      alarm: true,
      links: [],
      monitor: () => 4,
      nodes: () => gone,
      traffic: d => {
        d.text("query: geohash like 'u173z%'", 400, 148, violet);
        neighbours(d, (r, c) => d.t >= 1.2 && r === 1 && c === 1, false);
        if (d.t >= 2.2) d.text("the cafe is in u179b: not found", 400, 408, red);
      }
    },
    {
      seconds: 6.5,
      title: "Query the 8 neighbours",
      note: "Scan the cell and its 8 neighbours, then filter by real distance.",
      links: [],
      monitor: () => 40,
      nodes: () => gone,
      traffic: d => {
        const order = [[1, 1], [0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]];
        const shown = order.filter((cell, i) => d.t >= 0.3 + i * 0.35);
        d.text("query: the 9 cells, one prefix scan each", 400, 148, violet);
        neighbours(d, (r, c) => shown.some(([sr, sc]) => sr === r && sc === c), d.t >= 3.8);
        if (d.t >= 3.8) d.text("then filter by distance: cafe is 30 m away", 400, 408, green);
      }
    }
  ]
});
