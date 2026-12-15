const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, router: {hidden: true}, a: {hidden: true}, b: {hidden: true}};
const noShards = {router: {hidden: true}, b: {hidden: true}};
const sharded = [["clients", "router"], ["router", "a"], ["router", "b"]];
const toA = ["clients", "router", "a"];
const toB = ["clients", "router", "b"];
const write = {color: violet, back: green};
const viral = {color: amber, metric: "one big shop"};

const placement = (d, keys, note) => {
  d.box(230, 190, 220, 38, {stroke: cyan, text: "shard A"});
  d.box(570, 190, 220, 38, {stroke: cyan, text: "shard B"});
  keys.forEach(([name, side, color], i) => {
    if (d.t > i * 0.45) d.box(side ? 570 : 230, 236 + (keys.slice(0, i).filter(key => key[1] === side).length) * 34, 220, 28, {stroke: color, text: name});
  });
  d.text(note, 400, 392, idle);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 1,
  route: true,
  risk: {items: [
    "Reading a salted shop means asking every shard and merging the results.",
    "Changing the number of shards moves data: plan it, or use consistent hashing.",
    "Transactions and joins across shards are slow or not possible."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "many shops"},
    router: {kind: "service", at: [400, 256], caption: "Shard router", color: green, metric: "key: shop id"},
    a: {kind: "database", at: [650, 174], caption: "Shard A", color: cyan, metric: "CPU 50%", scale: 0.85},
    b: {kind: "database", at: [650, 322], caption: "Shard B", color: cyan, metric: "CPU 50%", scale: 0.85}
  },
  links: [["clients", "a"]],
  monitor: {title: "SHARD A CPU %", rest: 50, max: 100, alarmAbove: 80},
  steps: [
    {
      seconds: 3.5,
      title: "One database is full",
      note: "Writes outgrow what a single machine can do.",
      monitor: t => lerp(60, 98, ease(t / 2.5)),
      nodes: () => ({...noShards, a: {caption: "Database", color: amber, metric: "CPU 98%"}}),
      traffic: d => d.flow(["clients", "a"], [0, 0.4, 0.8, 1.2, 1.6, 2], 1.4, {color: amber})
    },
    {
      seconds: 4.5,
      title: "Split it into shards",
      note: "A router picks the shard from a key, here the shop id.",
      links: sharded,
      monitor: t => lerp(98, 50, ease(t / 1.2)),
      nodes: t => ({router: {scale: lerp(0.3, 1, ease(t / 0.6))}}),
      traffic: d => {
        d.flow(toA, [0.8, 2.2], 2, {...write, label: "shop 7"});
        d.flow(toB, [1.5, 2.9], 1.6, {...write, label: "shop 8"});
      }
    },
    {
      seconds: 5,
      title: "How the key is placed",
      note: "A hash of the key decides the shard. The same key always lands together.",
      links: [],
      nodes: () => gone,
      traffic: d => placement(d, [["shop 7: order 1", 0, violet], ["shop 8: order 1", 1, violet], ["shop 9: order 1", 0, violet], ["shop 7: order 2", 0, violet], ["shop 8: order 2", 1, violet]], "hash(shop id) mod 2")
    },
    {
      seconds: 5,
      title: "One shop goes viral",
      note: "All its orders share one key, so one shard takes nearly everything.",
      alarm: true,
      links: sharded,
      monitor: t => lerp(50, 98, ease(t / 2)),
      nodes: () => ({clients: viral, a: {color: red, metric: "CPU 98%", shake: true}, b: {color: idle, metric: "CPU 5%"}}),
      traffic: d => d.flow(toA, [0, 0.4, 0.8, 1.2, 1.6, 2, 2.4], 1.8, {color: red, label: "shop 7"})
    },
    {
      seconds: 5,
      title: "Salt the hot key",
      note: "Add a small bucket number, so that one shop spreads over both shards.",
      links: [],
      monitor: t => lerp(98, 55, ease(t / 2)),
      nodes: () => gone,
      traffic: d => placement(d, [["shop 7#0: order 1", 0, amber], ["shop 7#1: order 2", 1, amber], ["shop 7#0: order 3", 0, amber], ["shop 7#1: order 4", 1, amber], ["shop 7#0: order 5", 0, amber]], "hash(shop id + order id mod 2)")
    },
    {
      seconds: 5,
      title: "Reads now ask everyone",
      note: "To list the orders of that shop, the router asks both shards and merges.",
      links: sharded,
      monitor: () => 55,
      nodes: () => ({clients: viral, a: {metric: "CPU 55%"}, b: {metric: "CPU 48%"}}),
      traffic: d => {
        d.hop(["clients", "router"], [0.2], 0.9, {color: violet, label: "orders?"});
        d.flow(["router", "a"], [1.2], 1.8, {...write, label: "shop 7#0"});
        d.flow(["router", "b"], [1.2], 1.8, {...write, label: "shop 7#1"});
        d.hop(["router", "clients"], [3.2], 1, {color: green, label: "merged"});
      }
    }
  ]
});
