const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const part = (d, from, to) => (d.t - from) / (to - from);
const first = ["orders", "p1"];
const second = ["orders", "p2"];
const lookup = ["orders", "registry"];
const beats = [["p1", "registry"], ["p2", "registry"]];
const wired = [first, second, lookup, ...beats];
const call = {color: violet, back: green, label: "pay", backLabel: "ok"};
const lost = {color: red, label: "pay", backLabel: "timeout"};
const register = {color: violet, back: green, backLabel: "ok"};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A dead instance stays listed until its heartbeats time out.",
    "Callers cache the list, so they act on old data for a while.",
    "A registry that drops every silent instance can empty the list during a network split."
  ]},
  nodes: {
    orders: {kind: "service", at: [120, 212], caption: "Orders", color: violet, metric: ""},
    registry: {kind: "database", at: [310, 322], caption: "Registry", color: violet, metric: ""},
    p1: {kind: "service", at: [650, 182], caption: "Payments 1", color: green, metric: "10.0.0.1"},
    p2: {kind: "service", at: [650, 320], caption: "Payments 2", color: cyan, metric: "10.0.0.7"}
  },
  links: wired,
  monitor: {title: "FAILED CALLS %", rest: 0, max: 100, alarmAbove: 1},
  steps: [
    {
      seconds: 4,
      title: "A fixed address",
      note: "Orders reads the address of Payments from its config: 10.0.0.1.",
      links: [first],
      nodes: () => ({orders: {metric: "config: .1"}, registry: {hidden: true}, p2: {hidden: true}}),
      traffic: d => d.trip(first, part(d, 0.4, 3.4), call)
    },
    {
      seconds: 5,
      title: "The instance is replaced",
      note: "A deploy replaces Payments 1. Orders still calls its old address, 10.0.0.1.",
      alarm: true,
      links: [first],
      monitor: t => lerp(0, 100, ease((t - 2.4) / 0.8)),
      nodes: () => ({
        orders: {color: red, metric: "config: .1"},
        registry: {hidden: true},
        p1: {color: idle, metric: "gone"}
      }),
      traffic: d => d.trip(first, part(d, 0.4, 4.4), lost)
    },
    {
      seconds: 5,
      title: "Add a registry",
      note: "Each instance registers its address and keeps sending heartbeats.",
      links: beats,
      nodes: t => ({
        p1: {metric: "10.0.0.9"},
        registry: {metric: t > 2.2 ? "2 instances" : "empty"}
      }),
      traffic: d => {
        d.trip(["p1", "registry"], part(d, 0.3, 2.3), {...register, label: ".9"});
        d.trip(["p2", "registry"], part(d, 0.6, 2.6), {...register, label: ".7"});
        d.trip(["p1", "registry"], part(d, 2.8, 4.6), {...register, label: "beat"});
        d.trip(["p2", "registry"], part(d, 3, 4.8), {...register, label: "beat"});
      }
    },
    {
      seconds: 6,
      title: "Look up, then call",
      note: "Orders asks for live instances, caches the list and picks one per call.",
      nodes: t => ({
        orders: {metric: t > 1.8 ? "list: .7 .9" : ""},
        p1: {metric: "10.0.0.9"},
        registry: {metric: "2 instances"}
      }),
      traffic: d => {
        d.trip(lookup, part(d, 0.2, 1.8), {color: violet, back: green, label: "where?", backLabel: ".7 .9"});
        d.trip(second, part(d, 2, 3.9), call);
        d.trip(first, part(d, 3.9, 5.8), call);
      }
    },
    {
      seconds: 7,
      title: "The list can be stale",
      note: "An instance dies. Until it is removed, calls fail there and need a retry.",
      alarm: true,
      monitor: t => t > 1.8 && t < 4.6 ? 50 : 0,
      nodes: t => ({
        orders: {metric: t > 6 ? "list: .9" : "list: .7 .9"},
        p1: {metric: "10.0.0.9"},
        p2: {color: red, metric: "crashed"},
        registry: {metric: t > 4.4 ? "1 instance" : "2 instances"}
      }),
      traffic: d => {
        d.trip(second, part(d, 0.3, 2.5), lost);
        d.trip(first, part(d, 2.6, 4.4), {...call, label: "retry"});
        d.trip(lookup, part(d, 4.8, 6.4), {color: violet, back: green, label: "where?", backLabel: ".9"});
      }
    }
  ]
});
