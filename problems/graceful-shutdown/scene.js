const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {client: {hidden: true}, lb: {hidden: true}, a: {hidden: true}, b: {hidden: true}};
const toA = ["client", "lb", "a"];
const toB = ["client", "lb", "b"];

const phases = (d, rows) => {
  rows.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 540, 38, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Grace period = wait for the LB + longest request + cleanup, with some margin.",
    "SIGKILL cannot be caught: whatever is still running is cut without cleanup.",
    "Streams and background jobs need an explicit close and must be safe to re-run."
  ]},
  nodes: {
    client: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "orders"},
    lb: {kind: "service", at: [400, 256], caption: "Load balancer", color: green, metric: "A and B"},
    a: {kind: "service", at: [650, 174], caption: "Instance A", color: cyan, metric: "v1 running", scale: 0.85},
    b: {kind: "service", at: [650, 322], caption: "Instance B", color: cyan, metric: "v2 running", scale: 0.85}
  },
  links: [["client", "lb"], ["lb", "a"], ["lb", "b"]],
  monitor: {title: "FAILED REQUESTS", rest: 0, max: 6, alarmAbove: 0},
  steps: [
    {
      seconds: 4.5,
      title: "Rolling deploy starts",
      note: "Two instances serve traffic. The orchestrator will now replace A.",
      traffic: d => {
        d.flow(toA, [0.2], 2.6, {color: violet, back: green, label: "order 16", backLabel: "ok"});
        d.flow(toB, [1.5], 2.6, {color: violet, back: green, label: "order 17", backLabel: "ok"});
      }
    },
    {
      seconds: 6,
      title: "SIGTERM, exit at once",
      note: "A dies with a request in flight. The LB still sends new ones to it.",
      alarm: true,
      monitor: t => t > 4 ? 4 : t > 1.6 ? 2 : 0,
      nodes: t => ({
        a: t > 1.4 ? {color: red, metric: "exited"} : {color: amber, metric: "SIGTERM"},
        lb: t > 3.2 ? {color: amber, metric: "still sends to A"} : {}
      }),
      traffic: d => {
        d.hop(toA, [0], 1.2, {color: violet, label: "order 18"});
        if (d.t > 1.5 && d.t < 2.6) {
          d.text("in flight: dropped", 525, 165, red);
        }
        d.hop(toA, [2.4], 1.6, {color: amber, label: "order 19"});
        if (d.t > 3.8) {
          d.block("lb", "a", red);
          d.text("502 bad gateway", 525, 165, red);
        }
      }
    },
    {
      seconds: 5.8,
      title: "Readiness fails first",
      note: "A stops being ready, but the LB needs time to notice. A still serves.",
      nodes: t => ({
        a: {color: amber, metric: t < 0.8 ? "SIGTERM" : "not ready, alive"},
        lb: t < 3 ? {color: amber, metric: "still sends to A"} : {metric: "A removed"}
      }),
      traffic: d => {
        d.flow(toA, [0.3, 1.3], 2.2, {color: violet, back: green, label: "order 20", backLabel: "ok"});
        d.flow(toB, [3.2], 2.2, {color: violet, back: green, label: "order 21", backLabel: "ok"});
      }
    },
    {
      seconds: 6.5,
      title: "Drain with a deadline",
      note: "No new requests. A finishes its last ones, closes streams, then exits.",
      nodes: t => ({
        a: t < 2.8 ? {color: amber, metric: "2 in flight"} : t < 4.8 ? {color: amber, metric: "0 left, closing"} : {color: green, metric: "exit 0"},
        lb: {metric: "A removed"}
      }),
      traffic: d => {
        d.flow(toA, [-0.8, -0.3], 3.2, {color: violet, back: green, label: "order 22", backLabel: "ok"});
        d.flow(toB, [0.6, 2.4], 2.4, {color: violet, back: green, label: "order 23", backLabel: "ok"});
      }
    },
    {
      seconds: 6.5,
      title: "The shutdown sequence",
      note: "Each phase has its own job. All of them must fit in the grace period.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        d.text("grace period: 30 s, then SIGKILL", 400, 160, idle);
        phases(d, [
          [0.4, 195, "1 SIGTERM: readiness check fails", "#ffffff", violet],
          [1.4, 240, "2 wait for the LB to drop us: 10 s", "#fff3d6", amber],
          [2.6, 285, "3 stop accepting, finish requests", "#ffffff", cyan],
          [3.8, 330, "4 close streams and pools, flush", "#ffffff", cyan],
          [5, 375, "5 exit 0", "#d9f7ea", green]
        ]);
      }
    },
    {
      seconds: 6.5,
      title: "Grace period too short",
      note: "The kill comes at 30 s. A slow request and a job are cut in the middle.",
      alarm: true,
      links: [],
      monitor: t => t > 3.6 ? 2 : 0,
      nodes: () => gone,
      traffic: d => {
        d.text("wait 10 s + longest request 28 s = 38 s", 400, 160, idle);
        phases(d, [
          [0.4, 210, "SIGKILL at 30 s: no handler runs", "#fde2e2", red],
          [1.8, 265, "request needs 8 more s: cut, client sees error", "#fde2e2", red],
          [3.2, 320, "job half done: no cleanup, no ack", "#fff3d6", amber],
          [4.6, 375, "next start must re-run it safely", "#ffffff", violet]
        ]);
      }
    }
  ]
});
