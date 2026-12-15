const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const old = ["older", "api"];
const fresh = ["newer", "api"];
const flat = [["older", "api"], ["newer", "api"]];
const layered = [["older", "api"], ["newer", "api"], ["api", "core"]];
const ask = {color: violet, back: green, label: "GET"};

const both = (d, first, second) => {
  d.trip(old, (d.t - 0.2) / 2.8, {...ask, ...first});
  d.trip(fresh, (d.t - 2.4) / 2.8, {...ask, ...second});
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A new required field or a stricter check is a breaking change too.",
    "A client with a strict parser can fail even on an added field.",
    "Without usage data per client you cannot tell when v1 is safe to remove."
  ]},
  nodes: {
    older: {kind: "clients", at: [140, 190], caption: "Old app", color: violet},
    newer: {kind: "clients", at: [140, 320], caption: "New app", color: cyan},
    api: {kind: "service", at: [430, 256], caption: "API", color: green, metric: ""},
    core: {kind: "service", at: [670, 256], caption: "Order core", color: cyan, hidden: true}
  },
  links: flat,
  monitor: {title: "BROKEN CALLS %", rest: 0, max: 100, alarmAbove: 1},
  steps: [
    {
      seconds: 5.5,
      title: "One API, many clients",
      note: "Old app builds stay installed for months. Both read price as a number.",
      nodes: () => ({api: {metric: "price: 10"}}),
      traffic: d => both(d, {backLabel: "price:10"}, {backLabel: "price:10"})
    },
    {
      seconds: 5.5,
      title: "A breaking change",
      note: "Price becomes an object for currencies. The old app cannot parse it.",
      alarm: true,
      monitor: t => lerp(0, 60, ease((t - 1.6) / 0.8)),
      nodes: t => ({api: {color: amber, metric: "price: {...}"}, older: {color: t > 3 ? red : violet, shake: t > 3 && t < 4.5}}),
      traffic: d => both(d, {back: red, backLabel: "price:{}"}, {backLabel: "price:{}"})
    },
    {
      seconds: 5.5,
      title: "Add, do not change",
      note: "Keep price, add a money object. Old apps ignore the field they do not know.",
      nodes: () => ({api: {metric: "price + money"}}),
      traffic: d => both(d, {backLabel: "price money"}, {backLabel: "price money"})
    },
    {
      seconds: 5.5,
      title: "New version, old kept",
      note: "If adding is not enough: /v2 gets the new shape, /v1 is translated from it.",
      links: layered,
      nodes: () => ({api: {caption: "v1 / v2 layer", metric: "two contracts"}, core: {hidden: false}}),
      traffic: d => {
        d.trip(["older", "api", "core"], (d.t - 0.2) / 3, {...ask, label: "/v1", backLabel: "price:10"});
        d.trip(["newer", "api", "core"], (d.t - 2.2) / 3, {...ask, label: "/v2", backLabel: "price:{}"});
      }
    },
    {
      seconds: 6.5,
      title: "Retiring v1 costs",
      note: "Trade-off: keep v1 and maintain it, or remove it and break the clients left.",
      alarm: true,
      links: layered,
      monitor: t => lerp(0, 3, ease((t - 2.4) / 0.6)),
      nodes: t => ({
        api: {caption: "v1 / v2 layer", metric: t > 1.2 ? "v1 removed" : "v1 deprecated"},
        core: {hidden: false},
        older: {color: t > 2.6 ? red : violet, caption: "3% on v1"}
      }),
      traffic: d => {
        d.trip(old, (d.t - 1.4) / 2.4, {color: violet, back: red, label: "/v1", backLabel: "410 Gone"});
        d.trip(["newer", "api", "core"], (d.t - 3) / 3, {...ask, label: "/v2", backLabel: "200"});
      }
    }
  ]
});
