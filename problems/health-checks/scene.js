const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const part = (d, from, to) => (d.t - from) / (to - from);
const toFirst = ["clients", "lb", "app1"];
const toSecond = ["clients", "lb", "app2"];
const serving = [["clients", "lb"], ["lb", "app1"], ["lb", "app2"]];
const withPlatform = [...serving, ["platform", "app2"]];
const deep = [...serving, ["app1", "db"], ["app2", "db"]];
const get = {color: violet, back: green, label: "GET", backLabel: "200"};
const hang = {color: red, label: "GET", backLabel: "timeout"};
const noExtras = {db: {hidden: true}, platform: {hidden: true}};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Readiness on a shared database removes every instance when it is only slow.",
    "A liveness check that is too strict restarts healthy but busy processes.",
    "Detection takes several probes, and requests fail in the meantime."
  ]},
  nodes: {
    clients: {kind: "clients", at: [85, 262], caption: "Clients", color: violet, metric: ""},
    lb: {kind: "service", at: [250, 262], caption: "Load balancer", color: violet, metric: ""},
    app1: {kind: "service", at: [450, 175], caption: "App 1", color: green, metric: ""},
    app2: {kind: "service", at: [450, 320], caption: "App 2", color: green, metric: ""},
    db: {kind: "database", at: [670, 182], caption: "Database", color: cyan, metric: ""},
    platform: {kind: "service", at: [670, 320], caption: "Platform", color: cyan, metric: ""}
  },
  links: serving,
  monitor: {title: "FAILED REQUESTS %", rest: 0, max: 100, alarmAbove: 1},
  steps: [
    {
      seconds: 4,
      title: "Two instances",
      note: "The load balancer sends requests to each instance in turn.",
      nodes: () => noExtras,
      traffic: d => {
        d.trip(toFirst, part(d, 0.2, 2), get);
        d.trip(toSecond, part(d, 1.8, 3.8), get);
      }
    },
    {
      seconds: 5,
      title: "One instance hangs",
      note: "Its process still runs, so it keeps getting traffic. Half of it fails.",
      alarm: true,
      monitor: t => lerp(0, 50, ease((t - 2.4) / 0.8)),
      nodes: () => ({...noExtras, app2: {color: red, metric: "deadlocked"}}),
      traffic: d => {
        d.trip(toSecond, part(d, 0.3, 4), hang);
        d.trip(toFirst, part(d, 2, 3.8), get);
      }
    },
    {
      seconds: 6,
      title: "Add a readiness check",
      note: "Three failed probes in a row: no more traffic for App 2. App 1 takes it.",
      monitor: t => t < 3.4 ? 50 : 0,
      nodes: t => ({...noExtras, app2: {color: red, metric: t > 3.4 ? "not ready" : `probe fail ${Math.min(3, Math.floor(t / 1.1))}/3`}}),
      traffic: d => {
        [0.1, 1.2, 2.3].forEach(delay => d.trip(["lb", "app2"], part(d, delay, delay + 1.1), {color: amber, back: red, label: "ready?"}));
        if (d.t > 3.4) d.block("lb", "app2", red);
        d.trip(toFirst, part(d, 3.5, 5.7), get);
      }
    },
    {
      seconds: 7,
      title: "Liveness restarts it",
      note: "The platform restarts the hung process. Once ready, it serves again.",
      links: withPlatform,
      nodes: t => ({
        db: {hidden: true},
        app2: t < 1.8 ? {color: red, metric: "not ready"} : t < 3.6 ? {color: amber, metric: "restarting"} : {color: green, metric: "ready"}
      }),
      traffic: d => {
        d.trip(["platform", "app2"], part(d, 0.2, 1.8), {color: amber, back: red, label: "alive?", backLabel: "timeout"});
        d.trip(["lb", "app2"], part(d, 3.6, 5), {color: amber, back: green, label: "ready?", backLabel: "yes"});
        d.trip(toSecond, part(d, 5, 6.8), get);
      }
    },
    {
      seconds: 7,
      title: "The deep check trap",
      note: "Ready pings the shared database. It is slow, so every instance drops out.",
      alarm: true,
      links: deep,
      monitor: t => lerp(0, 100, ease((t - 3) / 0.6)),
      nodes: t => ({
        platform: {hidden: true},
        db: {color: amber, metric: "slow"},
        app1: t > 2.8 ? {color: red, metric: "not ready"} : {},
        app2: t > 2.8 ? {color: red, metric: "not ready"} : {}
      }),
      traffic: d => {
        d.trip(["app1", "db"], part(d, 0.3, 2.8), {color: amber, back: red, label: "ping", backLabel: "timeout"});
        d.trip(["app2", "db"], part(d, 0.3, 2.8), {color: amber, back: red, label: "ping", backLabel: "timeout"});
        if (d.t > 2.8) {
          d.block("lb", "app1", red);
          d.block("lb", "app2", red);
        }
        d.trip(["clients", "lb"], part(d, 3.4, 5.4), {color: violet, back: red, label: "GET", backLabel: "503"});
      }
    }
  ]
});
