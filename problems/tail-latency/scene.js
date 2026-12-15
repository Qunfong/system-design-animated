const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, api: {hidden: true}, a: {hidden: true}, b: {hidden: true}};
const noClients = {clients: {hidden: true}};
const noReplicaB = {b: {hidden: true}};
const toReplica = ["clients", "api", "a"];

const GOOD = "#d9f7ea";
const BAD = "#fde3e8";
const WARN = "#fff3cc";
const slowCall = 13;
const slowPages = [3, 11, 17, 24, 29, 36, 41, 47, 52, 58, 63, 66, 72, 77, 81, 86, 92, 97];
const hedged = [7, 23, 48, 66, 91];

const callSlot = i => [400 + ((i % 10) - 4.5) * 68, 235 + Math.floor(i / 10) * 50];
const pageSlot = i => [150 + (i % 10) * 40, 150 + Math.floor(i / 10) * 26];

const fanOut = d => {
  d.box(400, 160, 200, 32, {text: "GET /home"});
  for (let i = 0; i < 20; i++) {
    const [x, y] = callSlot(i);
    const answered = i === slowCall ? d.t > 4 : d.t > 0.4 + i * 0.12;
    if (!answered) d.box(x, y, 60, 34, {text: "...", fill: i === slowCall && d.t > 2.6 ? WARN : "#ffffff"});
    else if (i === slowCall) d.box(x, y, 60, 34, {text: "1000", fill: BAD, stroke: red});
    else d.box(x, y, 60, 34, {text: "30", fill: GOOD, stroke: green});
  }
  d.text("each call: 30 ms, but 1 in 100 takes 1,000 ms", 400, 335, idle);
  if (d.t > 4) d.box(400, 380, 420, 34, {text: "page ready after 1,000 ms", fill: BAD, stroke: red});
  else if (d.t > 2.6) d.box(400, 380, 420, 34, {text: "waiting for the slowest call", fill: WARN, stroke: amber});
};

const pageGrid = (d, marked, fill, stroke) => {
  for (let i = 0; i < 100; i++) {
    const [x, y] = pageSlot(i);
    d.box(x, y, 34, 20, marked(i) ? {fill, stroke} : {fill: GOOD, stroke: green});
  }
};

const percentiles = d => {
  if (d.t > 0.3) {
    d.box(170, 175, 240, 34, {text: "A: 980 requests, fast"});
    d.box(560, 175, 200, 34, {text: "p99 = 10 ms", fill: GOOD, stroke: green});
  }
  if (d.t > 1.4) {
    d.box(170, 225, 240, 34, {text: "B: 20 requests, all slow"});
    d.box(560, 225, 200, 34, {text: "p99 = 1,000 ms", fill: BAD, stroke: red});
  }
  if (d.t > 2.8) d.box(400, 290, 360, 34, {text: "average of p99s = 505 ms", fill: WARN, stroke: amber});
  if (d.t > 4.3) d.box(400, 340, 440, 34, {text: "real p99 of all 1,000 = 1,000 ms", fill: GOOD, stroke: green});
  if (d.t > 5.4) d.text("keep histograms, merge them, then read the percentile", 400, 395, idle);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "A percentile cannot be averaged or summed: merge histograms, then read it.",
    "Hedge only idempotent calls. A duplicate payment is worse than a slow one.",
    "Copies help against a slow replica, not against a shared cause such as an overloaded database."
  ]},
  nodes: {
    clients: {kind: "clients", at: [100, 305], caption: "Clients", color: violet},
    api: {kind: "service", at: [320, 250], caption: "API", color: green},
    a: {kind: "service", at: [560, 175], caption: "Replica A", color: cyan},
    b: {kind: "service", at: [560, 310], caption: "Replica B", color: cyan}
  },
  links: [["clients", "api"], ["api", "a"]],
  monitor: {title: "SLOW PAGES /1000", rest: 10, max: 200, alarmAbove: 50},
  steps: [
    {
      seconds: 6.5,
      title: "p50 looks fine",
      note: "p50 is 30 ms and the mean 40 ms. One call in 100 takes 1,000 ms.",
      monitor: () => 10,
      nodes: () => ({...noReplicaB, clients: {metric: "mean 40 ms"}, api: {metric: "p50 30 ms"}, a: {metric: "p99 ~1,000 ms"}}),
      traffic: d => {
        d.flow(toReplica, [0.2, 1], 1.6, {color: violet, back: green, label: "GET", backLabel: "30 ms"});
        d.flow(toReplica, [2], 4, {color: violet, back: red, label: "GET", backLabel: "1,000 ms"});
      }
    },
    {
      seconds: 6,
      title: "One page, 20 calls",
      note: "A page needs 20 backend calls. It is ready when the slowest one answers.",
      links: [],
      monitor: () => 10,
      nodes: () => gone,
      traffic: fanOut
    },
    {
      seconds: 6.5,
      title: "The tail is the norm",
      note: "Each call is slow 1% of the time, yet 18 of 100 pages hit a slow call.",
      alarm: true,
      links: [],
      monitor: t => lerp(10, 182, ease((t - 0.8) / 2.9)),
      nodes: () => gone,
      traffic: d => {
        pageGrid(d, i => {
          const order = slowPages.indexOf(i);
          return order >= 0 && d.t > 0.8 + order * 0.16;
        }, BAD, red);
        const shown = slowPages.filter((_, order) => d.t > 0.8 + order * 0.16).length;
        d.text("100 page loads", 670, 150, idle);
        d.text("20 calls per page", 670, 185, idle);
        d.text("1 in 100 calls slow", 670, 215, idle);
        d.text("1 - 0.99^20 = 18%", 670, 265, amber);
        d.text(`${shown} of 100 pages slow`, 670, 310, red);
      }
    },
    {
      seconds: 7,
      title: "Do not average p99",
      note: "Per-instance p99 values cannot be averaged. Merge the raw data or histograms.",
      links: [],
      monitor: () => 182,
      nodes: () => gone,
      traffic: percentiles
    },
    {
      seconds: 6.5,
      title: "Hedged request",
      note: "No answer after the p95? Send a copy to another replica. First answer wins.",
      links: [["api", "a"], ["api", "b"]],
      monitor: t => lerp(182, 2, ease((t - 3.6) / 1.4)),
      nodes: t => ({
        ...noClients,
        api: {metric: t > 5 ? "first answer wins" : "waits for p95"},
        a: t > 1.2 ? {color: amber, metric: t > 5 ? "cancelled" : "stalled"} : {metric: "p99 ~1,000 ms"},
        b: {metric: t > 3.6 ? "serves the copy" : "idle"}
      }),
      traffic: d => {
        if (d.t < 5) d.trip(["api", "a"], Math.min(0.5, d.t / 2.4), {color: violet, label: "GET"});
        if (d.t > 1.5 && d.t < 5) d.text("no answer after 60 ms (p95)", 300, 165, amber);
        if (d.t > 5) d.text("slow call ends after about 90 ms", 300, 165, green);
        d.trip(["api", "b"], (d.t - 2.2) / 2.8, {color: amber, back: green, label: "copy", backLabel: "30 ms"});
      }
    },
    {
      seconds: 5.5,
      title: "The price",
      note: "About 5% more load, and only safe for idempotent calls.",
      links: [],
      monitor: () => 2,
      nodes: () => gone,
      traffic: d => {
        pageGrid(d, i => hedged.includes(i) && d.t > 0.8 + hedged.indexOf(i) * 0.3, WARN, amber);
        d.text("100 calls", 670, 150, idle);
        d.text("95 answer in time", 670, 195, idle);
        d.text("5 get a second copy", 670, 235, amber);
        d.text("load: +5%", 670, 285, red);
        d.text("idempotent calls only", 650, 325, idle);
        d.text("needs spare capacity", 650, 350, idle);
        d.text("assumes independent slowness", 650, 375, amber);
      }
    }
  ]
});
