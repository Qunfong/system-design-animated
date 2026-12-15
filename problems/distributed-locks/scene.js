const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const part = (d, from, to) => (d.t - from) / (to - from);
const direct = [["a", "store"], ["b", "store"]];
const all = [["a", "store"], ["b", "store"], ["a", "lock"], ["b", "lock"]];
const acquire = {color: violet, back: green, label: "lock"};
const busy = {color: violet, back: amber, label: "lock", backLabel: "busy"};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 5,
  route: true,
  risk: {items: [
    "No TTL is long enough to cover every pause or network delay.",
    "Storage that does not check the token gets no protection from it.",
    "The lock service is on the critical path: if it is down, work stops."
  ]},
  nodes: {
    a: {kind: "service", at: [140, 262], caption: "Worker A", color: green, metric: ""},
    b: {kind: "service", at: [660, 262], caption: "Worker B", color: cyan, metric: ""},
    lock: {kind: "cache", at: [470, 182], caption: "Lock service", color: violet, metric: "free"},
    store: {kind: "database", at: [330, 322], caption: "Storage", color: cyan, metric: "stock 10"}
  },
  links: all,
  monitor: {title: "LOST UPDATES", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 5.5,
      title: "Two workers, one row",
      note: "Both read stock 10 and both write 9. One sale has disappeared.",
      alarm: true,
      links: direct,
      monitor: t => t > 4 ? 1 : 0,
      nodes: t => ({lock: {hidden: true}, store: {color: t > 4 ? red : cyan, metric: t > 3.6 ? "stock 9" : "stock 10"}}),
      traffic: d => {
        d.trip(["a", "store"], part(d, 0.2, 2), {color: violet, back: green, label: "read", backLabel: "10"});
        d.trip(["b", "store"], part(d, 0.4, 2.2), {color: violet, back: green, label: "read", backLabel: "10"});
        d.trip(["a", "store"], part(d, 2.4, 4.4), {color: violet, back: green, label: "set 9", backLabel: "ok"});
        d.trip(["b", "store"], part(d, 2.9, 4.9), {color: red, label: "set 9", backLabel: "ok"});
      }
    },
    {
      seconds: 7,
      title: "Add a lock",
      note: "Take the lock, read, write, release. The other worker has to wait.",
      nodes: t => ({
        a: {metric: t > 1.4 && t < 5.5 ? "holds lock" : ""},
        b: {metric: t > 2 && t < 5.5 ? "waits" : "", color: t > 2 && t < 5.5 ? idle : cyan},
        lock: {metric: t < 0.9 ? "free" : t < 5.5 ? "held by A" : "free"},
        store: {metric: t > 4 ? "stock 9" : "stock 10"}
      }),
      traffic: d => {
        d.trip(["a", "lock"], part(d, 0.1, 1.6), {...acquire, backLabel: "yours"});
        d.trip(["b", "lock"], part(d, 0.5, 2), busy);
        d.trip(["a", "store"], part(d, 1.7, 3.1), {color: violet, back: green, label: "read", backLabel: "10"});
        d.trip(["a", "store"], part(d, 3.2, 4.8), {color: violet, back: green, label: "set 9", backLabel: "ok"});
        d.trip(["a", "lock"], part(d, 4.7, 6.3), {color: violet, back: green, label: "unlock", backLabel: "ok"});
      }
    },
    {
      seconds: 5,
      title: "The holder crashes",
      note: "A dies while it holds the lock. Nobody ever releases it.",
      alarm: true,
      nodes: () => ({
        a: {color: red, metric: "crashed"},
        b: {color: amber, metric: "waits"},
        lock: {color: red, metric: "held by A"},
        store: {metric: "stock 9"}
      }),
      traffic: d => [0.3, 2.3].forEach(delay => d.trip(["b", "lock"], part(d, delay, delay + 1.9), busy))
    },
    {
      seconds: 5,
      title: "Give the lock a TTL",
      note: "The lock expires by itself after 10 s, and B can take it.",
      nodes: t => ({
        a: {color: idle, metric: "crashed"},
        b: {metric: t > 3 ? "holds lock" : "waits", color: t > 3 ? green : amber},
        lock: {color: t < 1.4 ? amber : violet, metric: t < 0.6 ? "A, 1 s left" : t < 2.2 ? "expired" : "held by B"},
        store: {metric: "stock 9"}
      }),
      traffic: d => d.trip(["b", "lock"], part(d, 1.3, 3.5), {...acquire, backLabel: "yours"})
    },
    {
      seconds: 6.5,
      title: "A pause outlives the TTL",
      note: "A was only paused. It wakes and writes from its old read, erasing B's sale.",
      alarm: true,
      monitor: t => t > 4.8 ? 1 : 0,
      nodes: t => ({
        a: t < 3.4 ? {color: idle, metric: "paused, read 9"} : {color: red, metric: "thinks: holds"},
        b: {metric: "holds lock"},
        lock: {metric: "held by B"},
        store: {color: t > 4.8 ? red : cyan, metric: t < 2 ? "stock 9" : t < 4.8 ? "stock 7, by B" : "stock 8"}
      }),
      traffic: d => {
        d.trip(["b", "store"], part(d, 0.8, 2.8), {color: violet, back: green, label: "set 7", backLabel: "ok"});
        d.trip(["a", "store"], part(d, 3.6, 6), {color: red, label: "set 8", backLabel: "ok"});
      }
    },
    {
      seconds: 7,
      title: "Fencing token",
      note: "B sends token 34 with its read and write. Price: storage must check tokens.",
      nodes: t => ({
        a: {color: t > 5.3 ? idle : red, metric: t > 5.3 ? "gives up" : "token 33"},
        b: {color: green, metric: "token 34"},
        lock: {metric: "B, token 34"},
        store: {color: green, metric: t < 1.3 ? "seen 33" : "seen 34"}
      }),
      traffic: d => {
        d.trip(["b", "store"], part(d, 0.2, 2.4), {color: violet, back: green, label: "read t=34", backLabel: "9"});
        d.trip(["a", "store"], part(d, 2.6, 5.4), {color: red, label: "set 8, t=33", backLabel: "rejected"});
        d.trip(["b", "store"], part(d, 4.2, 6.6), {color: violet, back: green, label: "set 7, t=34", backLabel: "ok"});
      }
    }
  ]
});
