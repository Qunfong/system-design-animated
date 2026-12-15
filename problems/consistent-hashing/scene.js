const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, app: {hidden: true}, caches: {hidden: true}};
const read = ["clients", "app", "caches"];
const tints = {A: ["#ebe8ff", violet], B: ["#d9f7ea", green], C: ["#d7f5fb", cyan], D: ["#fff3cc", amber]};
const servers = [["A", 0.08], ["B", 0.42], ["C", 0.75]];
const grown = [...servers, ["D", 0.66]];
const keys = [0.02, 0.14, 0.2, 0.3, 0.36, 0.48, 0.56, 0.64, 0.7, 0.8, 0.88, 0.95];
const owner = (key, ring) => {
  const sorted = [...ring].sort((a, b) => a[1] - b[1]);
  return (sorted.find(([, at]) => at >= key) ?? sorted[0])[0];
};
const spot = (at, radius) => [280 + Math.cos(at * Math.PI * 2 - Math.PI / 2) * radius, 278 + Math.sin(at * Math.PI * 2 - Math.PI / 2) * radius];

const ringLine = d => {
  for (let i = 0; i < 48; i++) d.line(...spot(i / 48, 100), ...spot((i + 1) / 48, 100), "#c9cee3", 3);
};

const modulo = (d, count, moved) => {
  const names = ["A", "B", "C", "D"].slice(0, count);
  names.forEach((name, column) => d.box(400 + (column - (count - 1) / 2) * 150, 170, 130, 34, {stroke: tints[name][1], text: `cache ${name}`}));
  for (let key = 0; key < 12; key++) {
    const column = key % count, row = Math.floor(key / count);
    const stayed = key % 3 === key % count;
    d.box(400 + (column - (count - 1) / 2) * 150, 215 + row * 38, 130, 30, {
      fill: !moved ? "#ffffff" : stayed ? "#d9f7ea" : "#fde3e8",
      stroke: !moved ? "#c9cee3" : stayed ? green : red,
      text: `key ${key}`
    });
  }
};

const ring = (d, members, before) => {
  ringLine(d);
  keys.forEach(key => {
    const name = owner(key, members);
    const [x, y] = spot(key, 100);
    const moved = before && owner(key, before) !== name;
    d.box(x, y, moved ? 22 : 16, moved ? 22 : 16, {fill: tints[name][1], stroke: moved ? red : "#ffffff"});
  });
  members.forEach(([name, at]) => {
    const [x, y] = spot(at, 128);
    d.box(x, y, 34, 30, {fill: tints[name][0], stroke: tints[name][1], text: name});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "The keys that move still miss once: add servers one at a time.",
    "It spreads keys, not traffic: one hot key still lands on one server.",
    "With one point per server the load is uneven: use virtual nodes."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: ""},
    app: {kind: "service", at: [400, 256], caption: "App", color: green, metric: "hash(key) mod 3"},
    caches: {kind: "cache", at: [650, 204], caption: "Cache servers", color: cyan, metric: "A, B, C"}
  },
  links: [["clients", "app"], ["app", "caches"]],
  monitor: {title: "KEYS MOVED %", rest: 0, max: 100, alarmAbove: 40},
  steps: [
    {
      seconds: 4,
      title: "Spread over three",
      note: "The hash of a key, modulo 3, says which cache holds it.",
      traffic: d => d.flow(read, [0.2, 1.6], 2, {color: violet, back: green, label: "key 7"})
    },
    {
      seconds: 6,
      title: "Add a fourth server",
      note: "Now it is modulo 4, and most keys point to a different server.",
      alarm: true,
      links: [],
      monitor: t => t > 2.5 ? 75 : 0,
      nodes: () => gone,
      traffic: d => modulo(d, d.t > 2.5 ? 4 : 3, d.t > 2.5)
    },
    {
      seconds: 6,
      title: "Put them on a ring",
      note: "Servers and keys get a place on a circle. A key goes clockwise.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        ring(d, servers);
        const key = keys[Math.floor(d.t * 1.2) % keys.length];
        d.line(280, 278, ...spot(key, 86), idle, 2);
        d.text("this key belongs to", 600, 250, idle);
        d.box(600, 290, 150, 42, {fill: tints[owner(key, servers)][0], stroke: tints[owner(key, servers)][1], text: `cache ${owner(key, servers)}`});
      }
    },
    {
      seconds: 6,
      title: "Now add server D",
      note: "Only the keys just before D on the ring move to it. The rest stay put.",
      links: [],
      monitor: t => t > 2 ? 25 : 0,
      nodes: () => gone,
      traffic: d => {
        ring(d, d.t > 2 ? grown : servers, d.t > 2 ? servers : null);
        d.text(d.t > 2 ? "3 of 12 keys moved" : "D joins the ring", 600, 278, d.t > 2 ? green : amber);
      }
    },
    {
      seconds: 6,
      title: "Many points per server",
      note: "Each server appears many times on the ring, so the arcs even out.",
      links: [],
      monitor: () => 25,
      nodes: () => gone,
      traffic: d => {
        ringLine(d);
        const points = Math.min(36, 3 + Math.floor(d.t * 9));
        for (let i = 0; i < points; i++) {
          const name = "ABC"[i % 3];
          const [x, y] = spot((i * 0.618) % 1, 100);
          d.box(x, y, 14, 14, {fill: tints[name][1], stroke: "#ffffff"});
        }
        const shares = points < 12 ? [61, 27, 12] : [34, 33, 33];
        ["A", "B", "C"].forEach((name, i) => d.box(600, 230 + i * 50, 190, 40, {fill: tints[name][0], stroke: tints[name][1], text: `${name}: ${shares[i]}%`}));
      }
    }
  ]
});
