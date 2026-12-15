const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const direct = [["clients", "service"], ["service", "database"]];
const filtered = [["clients", "service"], ["service", "filter"], ["filter", "database"]];
const noFilter = {filter: {hidden: true}};
const gone = {clients: {hidden: true}, service: {hidden: true}, filter: {hidden: true}, database: {hidden: true}};
const lookup = ["clients", "service", "database"];
const stopped = ["clients", "service", "filter"];
const through = ["clients", "service", "filter", "database"];

const slot = i => 100 + i * 40;

const bits = (d, set, probes = [], color = violet) => {
  for (let i = 0; i < 16; i++) {
    const on = set.includes(i), probed = probes.includes(i);
    d.box(slot(i), 300, 34, 34, {
      fill: probed ? (on ? "#fff3cc" : "#fde3e8") : on ? "#d9f7ea" : "#ffffff",
      stroke: probed ? (on ? color : red) : on ? green : "#c9cee3",
      text: on ? "1" : "0"
    });
    d.text(`${i}`, slot(i), 332, idle);
  }
};

const hashed = (d, key, targets, color) => {
  targets.forEach(i => d.line(400, 195, slot(i), 282, color, 2));
  d.box(400, 178, 190, 34, {stroke: color, text: key});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "You cannot remove a key: clearing its bits can erase other keys.",
    "More keys than planned fill the array, and false positives climb.",
    "A key written to the database but not to the filter looks missing."
  ]},
  nodes: {
    clients: {kind: "clients", at: [110, 314], caption: "Clients", color: violet, metric: "find user"},
    service: {kind: "service", at: [300, 282], caption: "Service", color: green, metric: ""},
    filter: {kind: "cache", at: [485, 244], caption: "Bloom filter", color: green, metric: "in memory", scale: 0.85},
    database: {kind: "database", at: [675, 204], caption: "Database", color: cyan, metric: "users"}
  },
  links: direct,
  monitor: {title: "DB READS/S", rest: 1000, max: 1200, alarmAbove: 500},
  steps: [
    {
      seconds: 5,
      title: "Reads that find nothing",
      note: "9 in 10 lookups ask for a user that does not exist. All of them read disk.",
      alarm: true,
      nodes: () => ({...noFilter, database: {color: red, metric: "mostly misses", shake: true}}),
      traffic: d => {
        d.flow(lookup, [0.2], 2, {color: violet, back: red, label: "zed", backLabel: "none"});
        d.flow(lookup, [1.2], 2, {color: violet, back: red, label: "kim", backLabel: "none"});
        d.flow(lookup, [2.4], 2, {color: violet, back: green, label: "ann", backLabel: "row"});
      }
    },
    {
      seconds: 6,
      title: "Add a Bloom filter",
      note: "A bit array in memory. Each key sets 3 bits, chosen by 3 hashes.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        const second = d.t > 3;
        bits(d, d.t < 1.2 ? [] : d.t < 4.2 ? [1, 6, 11] : [1, 3, 6, 11, 14]);
        if (d.t > 0.5) hashed(d, second ? "add 'bob'" : "add 'ann'", second ? [3, 6, 14] : [1, 6, 11], green);
      }
    },
    {
      seconds: 5.5,
      title: "Check a missing key",
      note: "One of zed's bits is 0, so zed was never added. No database read.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        const checked = d.t > 1.4;
        bits(d, [1, 3, 6, 11, 14], checked ? [3, 9, 14] : [], amber);
        hashed(d, "is 'zed' there?", [3, 9, 14], violet);
        if (checked) d.box(400, 384, 240, 34, {fill: "#d9f7ea", stroke: green, text: "bit 9 is 0: no"});
      }
    },
    {
      seconds: 5,
      title: "Skip the database",
      note: "Only a \"maybe\" reads the database. Missing keys stop in memory.",
      links: filtered,
      monitor: t => lerp(1000, 109, ease(t / 1.5)),
      nodes: t => ({filter: {scale: lerp(0.3, 0.85, ease(t / 0.6))}}),
      traffic: d => {
        d.flow(stopped, [0.5], 1.6, {color: violet, back: amber, label: "zed", backLabel: "no"});
        d.flow(stopped, [1.5], 1.6, {color: violet, back: amber, label: "kim", backLabel: "no"});
        d.flow(through, [2.5], 2.3, {color: violet, back: green, label: "ann", backLabel: "row"});
      }
    },
    {
      seconds: 6,
      title: "False positive",
      note: "Trade-off: other keys set all of eve's bits, so eve costs a useless read.",
      alarm: true,
      links: [],
      monitor: () => 109,
      nodes: () => gone,
      traffic: d => {
        const checked = d.t > 1.4;
        bits(d, [1, 3, 6, 11, 14], checked ? [1, 3, 11] : [], amber);
        hashed(d, "is 'eve' there?", [1, 3, 11], violet);
        if (checked) d.box(230, 384, 240, 34, {fill: "#fff3cc", stroke: amber, text: "all 1: maybe"});
        if (d.t > 3) d.box(550, 384, 300, 34, {fill: "#fde3e8", stroke: red, text: "database: no such user"});
      }
    }
  ]
});
