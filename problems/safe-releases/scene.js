const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, balancer: {hidden: true}, v1: {hidden: true}, v2: {hidden: true}};
const toV1 = ["clients", "balancer", "v1"];
const toV2 = ["clients", "balancer", "v2"];
const both = [["clients", "balancer"], ["balancer", "v1"], ["balancer", "v2"]];
const ok = {color: violet, back: green};
const tested = {color: amber, back: amber};
const canaryShare = t => t < 1.5 ? 1 : t < 3 ? 5 : 25;

const traffic = (d, share) => {
  d.flow(toV1, [0, 0.5, 1, 1.5, 2, 2.5, 3].slice(0, Math.round(7 * (1 - share))), 1.8, ok);
  d.flow(toV2, [0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.25].slice(0, Math.ceil(7 * share)), 1.8, tested);
};

const users = (d, share) => {
  const chosen = Math.round(share * 100);
  for (let i = 0; i < 100; i++) d.box(232 + (i % 20) * 18, 205 + Math.floor(i / 20) * 24, 13, 18, {
    fill: (i * 37) % 100 < chosen ? "#fbbf24" : "#ebe8ff",
    stroke: (i * 37) % 100 < chosen ? amber : "#ebe8ff"
  });
  d.text(`${chosen}% of users get version 2`, 400, 345, amber);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 1,
  route: true,
  risk: {items: [
    "Both versions run together: database changes must work for both.",
    "A small canary may not hit the rare path, or show a rare error.",
    "Without per-version metrics you cannot tell which version is failing."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: ""},
    balancer: {kind: "service", at: [400, 256], caption: "Load balancer", color: green, metric: "100% to v1"},
    v1: {kind: "service", at: [650, 174], caption: "Version 1", color: cyan, metric: "live", scale: 0.85},
    v2: {kind: "service", at: [650, 322], caption: "Version 2", color: amber, metric: "ready, no traffic", scale: 0.85}
  },
  links: [["clients", "balancer"], ["balancer", "v1"]],
  monitor: {title: "USERS ON V2 %", rest: 0, max: 100, alarmAbove: 100},
  steps: [
    {
      seconds: 4,
      title: "A new version is ready",
      note: "Version 2 passed its tests. Real traffic has not touched it yet.",
      links: both,
      traffic: d => d.flow(toV1, [0.2, 1.2, 2.2], 1.8, ok)
    },
    {
      seconds: 5,
      title: "Canary: 1% first",
      note: "A small group of users tries version 2. Everyone else stays on 1.",
      links: both,
      monitor: () => 1,
      nodes: () => ({balancer: {metric: "99% / 1%"}, v2: {metric: "1% of users"}}),
      traffic: d => {
        d.flow(toV1, [0, 0.5, 1, 1.5, 2, 2.5, 3], 1.8, ok);
        d.flow(toV2, [1.2], 2.6, {...tested, label: "canary"});
      }
    },
    {
      seconds: 5,
      title: "Who is in the group?",
      note: "Choose by a hash of the user id, so a user keeps the same version.",
      links: [],
      monitor: canaryShare,
      nodes: () => gone,
      traffic: d => users(d, canaryShare(d.t) / 100)
    },
    {
      seconds: 6,
      title: "Compare the two",
      note: "Watch errors and latency per version before you widen the group.",
      links: [],
      monitor: () => 5,
      nodes: () => gone,
      traffic: d => {
        d.text("version 1", 330, 165, cyan);
        d.text("version 2", 560, 165, amber);
        [["error rate", "0.2%", "0.2%"], ["p99 latency", "180 ms", "175 ms"], ["orders / min", "42", "43"]].forEach(([name, a, b], i) => {
          if (d.t > 0.5 + i) {
            d.box(140, 215 + i * 50, 170, 36, {fill: "#eef0f7", text: name});
            d.box(330, 215 + i * 50, 170, 36, {stroke: cyan, text: a});
            d.box(560, 215 + i * 50, 170, 36, {stroke: amber, text: b});
          }
        });
        if (d.t > 4) d.text("no worse than version 1: go on", 400, 385, green);
      }
    },
    {
      seconds: 5,
      title: "Widen step by step",
      note: "5%, 25%, 100%. Keep version 1 running until you are sure.",
      links: both,
      monitor: t => t < 1.6 ? 5 : t < 3.2 ? 25 : 100,
      nodes: t => ({balancer: {metric: t < 1.6 ? "95% / 5%" : t < 3.2 ? "75% / 25%" : "100% to v2"}, v2: {metric: "live", color: t < 3.2 ? amber : green}, v1: {metric: t < 3.2 ? "live" : "standby", color: t < 3.2 ? cyan : idle}}),
      traffic: d => traffic(d, d.t < 1.6 ? 0.1 : d.t < 3.2 ? 0.3 : 1)
    },
    {
      seconds: 5,
      title: "Or go back",
      note: "If version 2 is worse, send all traffic to version 1 again.",
      links: both,
      monitor: t => t < 2 ? 5 : 0,
      nodes: t => ({balancer: {metric: t < 2 ? "95% / 5%" : "100% to v1"}, v2: t < 2 ? {color: red, metric: "errors up"} : {color: idle, metric: "rolled back"}}),
      traffic: d => {
        d.flow(toV1, [0, 0.6, 1.2, 1.8, 2.4, 3], 1.8, ok);
        d.flow(toV2, [0.2], 1.8, {color: amber, back: red, backLabel: "500"});
      }
    }
  ]
});
