const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, cache: {hidden: true}, database: {hidden: true}, report: {hidden: true}};
const noReport = {report: {hidden: true}};
const usual = [["clients", "cache"], ["cache", "database"]];
const scanning = [...usual, ["report", "cache"]];
const read = ["clients", "cache"];
const miss = ["clients", "cache", "database"];
const scan = ["report", "cache", "database"];
const hot = ["home", "cart", "sale", "top", "faq", "shop"];

const slot = i => 130 + i * 108;
const kept = {fill: "#d9f7ea", stroke: green};
const cold = {fill: "#fde3e8", stroke: red};

const slots = (d, entries) => entries.forEach(([text, style, count], i) => {
  d.box(slot(i), 245, 96, 44, {...style, text});
  if (count) d.text(count, slot(i), 285, idle);
});

const recency = d => {
  const scanned = Math.max(0, Math.min(6, Math.floor((d.t - 0.6) / 0.7)));
  const arrived = Array.from({length: scanned}, (_, i) => [`p${scanned - i}`, cold]);
  slots(d, [...arrived, ...hot.map(key => [key, kept])].slice(0, 6));
  d.text("used last", slot(0), 200, idle);
  d.text("next to go", slot(5), 200, idle);
  if (scanned) d.text(`evicted: ${hot.slice(6 - scanned).reverse().join(", ")}`, 400, 340, red);
  if (scanned === 6) d.box(400, 385, 340, 34, {...cold, text: "not one hot key is left"});
};

const frequency = d => {
  const newest = Math.floor((d.t - 1.4) / 0.9) + 1;
  d.text("reads per key", 400, 195, idle);
  slots(d, [
    ["home", kept, "900"],
    ["cart", kept, "700"],
    ["sale", kept, "500"],
    ["top", kept, "300"],
    ["faq", kept, "200"],
    newest > 0 ? [`p${newest}`, cold, "1"] : ["shop", kept, "100"]
  ]);
  if (newest < 1) {
    d.text("next to go", slot(5), 340, amber);
    return;
  }
  d.text("only shop was lost", slot(1), 340, red);
  d.text("scan keys replace each other", slot(4) + 20, 340, red);
};

const aging = d => {
  const halved = Math.max(0, Math.min(5, Math.floor((d.t - 3) / 0.6)));
  const fresh = Math.floor(d.t / 0.8) % 2 ? "drop" : "news";
  d.text("reads per key", 400, 195, idle);
  slots(d, [
    ["launch", {fill: "#fff3cc", stroke: amber}, `${Math.floor(5000 / 2 ** halved)}`],
    ["home", kept, "900"],
    ["cart", kept, "700"],
    ["sale", kept, "500"],
    ["top", kept, "300"],
    [fresh, cold, "3"]
  ]);
  d.text("over, but stays", slot(0) + 20, 322, amber);
  d.text("new keys fight", slot(5) - 20, 322, red);
  if (d.t > 3) d.box(400, 383, 420, 34, {fill: "#fff3cc", stroke: amber, text: "decay: halve old counts over time"});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Without decay, keys that were popular last week block the new ones.",
    "A new key starts with a low count and can be evicted before it proves itself.",
    "Counters cost memory and CPU, so real caches only estimate the frequency."
  ]},
  nodes: {
    clients: {kind: "clients", at: [110, 312], caption: "Clients", color: violet, metric: "1,000 reads/s"},
    cache: {kind: "cache", at: [340, 236], caption: "Cache", color: green, metric: "full, LRU"},
    database: {kind: "database", at: [675, 208], caption: "Database", color: cyan, metric: ""},
    report: {kind: "service", at: [510, 320], caption: "Report job", color: amber, metric: "", scale: 0.85}
  },
  links: usual,
  monitor: {title: "DB QUERIES/S", rest: 50, max: 1000, alarmAbove: 300},
  steps: [
    {
      seconds: 4,
      title: "Hot keys stay cached",
      note: "The cache is full, and it answers 95 of every 100 reads.",
      nodes: () => noReport,
      traffic: d => {
        d.flow(read, [0.2], 1.6, {color: violet, back: green, label: "home", backLabel: "hit"});
        d.flow(read, [1.6], 1.6, {color: violet, back: green, label: "cart", backLabel: "hit"});
      }
    },
    {
      seconds: 5.5,
      title: "A report reads it all",
      note: "A job reads every product once, through the same cache.",
      alarm: true,
      links: scanning,
      monitor: t => lerp(50, 900, ease((t - 0.8) / 3)),
      nodes: t => ({cache: t > 2.5 ? {color: red} : {}}),
      traffic: d => {
        [0.2, 0.9, 1.6, 2.3, 3].forEach((delay, i) => d.flow(scan, [delay], 1.8, {color: amber, label: `p${i + 1}`}));
        d.flow(miss, [3], 2.2, {color: violet, back: red, label: "home", backLabel: "miss"});
      }
    },
    {
      seconds: 6.5,
      title: "LRU drops the hot keys",
      note: "LRU evicts the oldest-used key. A cache-sized scan pushes out every hot key.",
      alarm: true,
      links: [],
      monitor: () => 900,
      nodes: () => gone,
      traffic: recency
    },
    {
      seconds: 6,
      title: "Count the uses: LFU",
      note: "LFU evicts the lowest count. The scan takes one slot and reuses it.",
      links: [],
      monitor: () => 900,
      nodes: () => gone,
      traffic: frequency
    },
    {
      seconds: 5.5,
      title: "The scan passes by",
      note: "The report still reads the database, but nearly all hot keys stay cached.",
      links: scanning,
      monitor: t => lerp(900, 150, ease(t / 1.5)),
      nodes: () => ({cache: {metric: "full, LFU"}}),
      traffic: d => {
        [0.3, 2.3].forEach((delay, i) => d.flow(scan, [delay], 2.4, {color: amber, label: `p${i + 8}`}));
        d.flow(read, [0.8], 1.6, {color: violet, back: green, label: "home", backLabel: "hit"});
        d.flow(read, [2.8], 1.6, {color: violet, back: green, label: "cart", backLabel: "hit"});
      }
    },
    {
      seconds: 7,
      title: "Old favourites stay",
      note: "Trade-off: old counts stay high, so LFU needs decay to follow new traffic.",
      alarm: true,
      links: [],
      monitor: t => lerp(150, 350, ease(t / 3)) - (t > 4 ? lerp(0, 250, ease((t - 4) / 2)) : 0),
      nodes: () => gone,
      traffic: aging
    }
  ]
});
