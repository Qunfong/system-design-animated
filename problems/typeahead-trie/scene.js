const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const names = ["client", "api", "db", "trie", "logs", "builder", "s1", "s2", "s3"];
const only = (...shown) => Object.fromEntries(names.filter(n => !shown.includes(n)).map(n => [n, {hidden: true}]));
const show = (...shown) => ({...only(...shown), ...Object.fromEntries(shown.map(n => [n, {hidden: false}]))});

const columns = [
  [130, "root", ["weather", "news", "maps"]],
  [310, "a", ["air fryer", "apple pie", "autumn"]],
  [490, "ab", ["abs workout", "about us", "abba"]],
  [670, "abc", ["abc song", "abc order", "abc kids"]]
];

const drawTrie = d => {
  d.text("top 3 stored at every node", 400, 150, idle);
  columns.forEach(([x, name, list], i) => {
    const at = 0.3 + i * 0.9;
    if (d.t < at) return;
    const onPath = d.t > 4.4 && i >= 1 && i <= 2;
    if (i > 0) d.line(columns[i - 1][0] + 50, 190, x - 50, 190, onPath ? green : undefined);
    d.box(x, 190, 100, 38, {fill: "#ffffff", stroke: onPath ? green : violet, text: name});
    list.forEach((entry, row) => {
      if (d.t > at + 0.4 + row * 0.25) d.box(x, 245 + row * 45, 150, 36, {fill: onPath ? "#d9f7ea" : "#ffffff", stroke: onPath ? green : idle, text: entry});
    });
  });
  if (d.t > 4.4) d.text("lookup ab: walk 2 edges, read the list", 400, 395, green);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A prefix like a is hot: split it by hash of the prefix, or replicate the shard.",
    "A rebuild takes time, so new trends are late: weigh build rate against cost.",
    "Filter offensive and private queries, and treat the query log as personal data."
  ]},
  nodes: {
    client: {kind: "clients", at: [140, 300], caption: "Browser", color: violet, metric: "types: abc"},
    api: {kind: "service", at: [400, 256], caption: "Suggest API", color: green, metric: "SQL"},
    db: {kind: "database", at: [650, 204], caption: "Query table", color: cyan, metric: "100M rows"},
    trie: {kind: "cache", at: [650, 204], caption: "Trie in memory", color: cyan, hidden: true, metric: "top 3 per node"},
    logs: {kind: "database", at: [140, 300], caption: "Query log", color: amber, hidden: true, metric: "all searches"},
    builder: {kind: "service", at: [400, 256], caption: "Batch job", color: green, hidden: true, metric: "filter + decay"},
    s1: {kind: "cache", at: [480, 165], caption: "Shard a-c", color: cyan, hidden: true, metric: "load 70%"},
    s2: {kind: "cache", at: [600, 195], caption: "Shard d-m", color: cyan, hidden: true, metric: "load 15%"},
    s3: {kind: "cache", at: [710, 300], caption: "Shard n-z", color: cyan, hidden: true, metric: "load 15%"}
  },
  links: [["client", "api"], ["api", "db"]],
  monitor: {title: "SUGGEST MS", rest: 0, max: 400, alarmAbove: 50},
  steps: [
    {
      seconds: 5,
      title: "One scan per key",
      note: "Each key needs 10 hints in 50 ms. Here every key runs a LIKE query.",
      monitor: t => t > 2.4 ? 380 : 10,
      nodes: () => show("client", "api", "db"),
      traffic: d => d.flow(["client", "api", "db"], [0.3], 4, {color: violet, back: amber, label: "LIKE 'a%'", backLabel: "380 ms"})
    },
    {
      seconds: 6.5,
      title: "Every key, a new scan",
      note: "Typing abc is three queries. The index finds rows, but ranking reads them all.",
      alarm: true,
      monitor: () => 380,
      nodes: t => ({...show("client", "api", "db"), db: {metric: t > 3 ? "3 ranked scans" : "100M rows", color: t > 3 ? red : cyan}}),
      traffic: d => {
        const route = ["client", "api", "db"];
        d.flow(route, [0.3], 3, {color: amber, back: amber, label: "LIKE 'a%'", backLabel: "slow"});
        d.flow(route, [1.5], 3, {color: amber, back: amber, label: "LIKE 'ab%'", backLabel: "slow"});
        d.flow(route, [2.7], 3, {color: amber, back: amber, label: "LIKE 'abc%'", backLabel: "slow"});
      }
    },
    {
      seconds: 7,
      title: "Top 3 inside each node",
      note: "A trie keeps the best hints at every prefix, so no scan or ranking at read time.",
      links: [],
      monitor: () => 8,
      nodes: () => only(),
      traffic: drawTrie
    },
    {
      seconds: 6.5,
      title: "Read from memory",
      note: "Walk the prefix, return the stored list. Cost depends on prefix length only.",
      links: [["client", "api"], ["api", "trie"]],
      monitor: () => 8,
      nodes: () => ({...show("client", "api", "trie"), client: {metric: "debounce 150 ms"}, api: {metric: "no DB read"}}),
      traffic: d => {
        const route = ["client", "api", "trie"];
        d.flow(route, [0.3], 2.8, {color: violet, back: green, label: "ab", backLabel: "3 hints"});
        d.flow(route, [3.2], 2.8, {color: violet, back: green, label: "abc", backLabel: "3 hints"});
      }
    },
    {
      seconds: 6,
      title: "Build it offline",
      note: "A batch job counts the log with decay, filters it, and swaps in a new trie.",
      links: [["logs", "builder"], ["builder", "trie"]],
      monitor: () => 8,
      nodes: t => ({...show("logs", "builder", "trie"), trie: {hidden: false, metric: t > 4 ? "new build" : "last build"}}),
      traffic: d => d.hop(["logs", "builder", "trie"], [0.4], 4.4, {color: amber, label: "counts"})
    },
    {
      seconds: 6.5,
      title: "The price",
      note: "Prefix a is hot, and a new trend waits for the next build.",
      alarm: true,
      links: [["client", "api"], ["api", "s1"], ["api", "s2"], ["api", "s3"]],
      monitor: t => t > 2.6 ? 90 : 8,
      nodes: t => ({...show("client", "api", "s1", "s2", "s3"), client: {metric: "types: a"}, api: {at: [290, 230], metric: "split by range"}, s1: {hidden: false, color: t > 2 ? red : cyan, metric: t > 2 ? "load 70%" : "load 33%"}}),
      traffic: d => {
        const hot = ["client", "api", "s1"];
        d.flow(hot, [0.2, 0.9, 1.6, 2.3, 3.0], 2.2, {color: amber, back: green, label: "a", backLabel: "hints"});
        d.flow(["client", "api", "s2"], [1.2], 2.2, {color: violet, back: green, label: "d", backLabel: "hints"});
        d.flow(["client", "api", "s3"], [2.6], 2.2, {color: violet, back: green, label: "n", backLabel: "hints"});
        if (d.t > 4) d.text("new trend: missing until next build", 400, 395, red);
      }
    }
  ]
});
