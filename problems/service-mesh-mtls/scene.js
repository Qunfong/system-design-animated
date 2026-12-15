const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const shown = {hidden: false};
const gone = {orders: {hidden: true}, payments: {hidden: true}, rogue: {hidden: true}, po: {hidden: true}, pp: {hidden: true}, cp: {hidden: true}};
const direct = ["orders", "payments"];
const meshed = ["orders", "po", "pp", "payments"];
const meshLinks = [["orders", "po"], ["po", "pp"], ["pp", "payments"]];
const alarmFill = "#fde2e2";
const okFill = "#d9f7ea";
const plain = "#ffffff";

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Sidecars add a hop, memory per pod and one more thing to upgrade.",
    "Retries in the app and in the proxy multiply: 3 times 3 is 9 calls.",
    "mTLS proves which service calls, not which user is allowed."
  ]},
  nodes: {
    orders: {kind: "service", at: [110, 300], caption: "Orders", color: violet, metric: "own retry code"},
    payments: {kind: "service", at: [690, 300], caption: "Payments", color: green, metric: "own TLS code"},
    rogue: {kind: "clients", at: [400, 200], caption: "Rogue pod", color: red, metric: "no identity", hidden: true},
    po: {kind: "service", at: [280, 300], caption: "Proxy", color: cyan, metric: "idle", hidden: true},
    pp: {kind: "service", at: [520, 300], caption: "Proxy", color: cyan, metric: "idle", hidden: true},
    cp: {kind: "database", at: [400, 190], caption: "Control plane", color: amber, metric: "policy v7", hidden: true}
  },
  links: [["orders", "payments"]],
  monitor: {title: "UNKNOWN CALLERS", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 5,
      title: "Each service does it alone",
      note: "Retry, timeout, TLS and metrics live in a library inside each service.",
      traffic: d => d.flow(direct, [0.4], 3.6, {color: violet, back: green, label: "GET /pay", backLabel: "ok"})
    },
    {
      seconds: 6,
      title: "Inside means trusted",
      note: "Four languages, different bugs. Any pod in the network can call payments.",
      alarm: true,
      links: [["orders", "payments"], ["rogue", "payments"]],
      monitor: t => t > 2.3 ? 1 : 0,
      nodes: t => ({
        rogue: shown,
        payments: {color: t > 2.3 ? red : green, metric: t > 2.3 ? "paid a stranger" : "own TLS code"}
      }),
      traffic: d => d.flow(["rogue", "payments"], [0.5], 3.4, {color: red, label: "GET /pay", backLabel: "paid"})
    },
    {
      seconds: 5,
      title: "Add a sidecar proxy",
      note: "A proxy beside each service does retry, timeout and metrics for it.",
      links: meshLinks,
      monitor: () => 0,
      nodes: t => ({
        po: {...shown, metric: t > 1.5 ? "retry, timeout" : "idle"},
        pp: {...shown, metric: t > 1.5 ? "metrics" : "idle"},
        orders: {metric: "app code only"},
        payments: {metric: "app code only"}
      }),
      traffic: d => d.flow(meshed, [0.4], 4, {color: violet, back: green, label: "GET /pay", backLabel: "ok"})
    },
    {
      seconds: 6,
      title: "Control plane sets policy",
      note: "One place sets routes, retries and timeouts. Proxies apply them.",
      links: [...meshLinks, ["cp", "po"], ["cp", "pp"]],
      monitor: () => 0,
      nodes: t => ({
        cp: shown,
        po: {...shown, metric: t > 2.2 ? "timeout 1s" : "idle"},
        pp: {...shown, metric: t > 4.2 ? "retry 2" : "idle"},
        orders: {metric: "app code only"},
        payments: {metric: "app code only"}
      }),
      traffic: d => {
        d.hop(["cp", "po"], [0.4], 3, {color: amber, label: "timeout 1s"});
        d.hop(["cp", "pp"], [2.4], 3, {color: amber, label: "retry 2"});
      }
    },
    {
      seconds: 7,
      title: "mTLS gives each side an ID",
      note: "Each proxy gets a short-lived certificate. Both sides prove who they are.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        if (d.t > 0.4) d.box(400, 165, 300, 34, {fill: plain, stroke: amber, text: "control plane CA"});
        if (d.t > 1.2) {
          d.line(300, 182, 200, 220, amber);
          d.line(500, 182, 600, 220, amber);
          d.box(200, 240, 200, 34, {fill: plain, stroke: amber, text: "cert: orders, 24h"});
          d.box(600, 240, 200, 34, {fill: plain, stroke: amber, text: "cert: payments, 24h"});
        }
        if (d.t > 2.2) {
          d.box(200, 310, 150, 34, {fill: plain, stroke: cyan, text: "orders proxy"});
          d.box(600, 310, 150, 34, {fill: plain, stroke: cyan, text: "pay proxy"});
        }
        if (d.t > 3.2) {
          d.line(275, 310, 525, 310, green, 3);
          d.text("both check certs", 400, 290, green);
        }
        if (d.t > 4.4) d.box(400, 360, 400, 34, {fill: okFill, stroke: green, text: "orders -> payments: allow"});
        if (d.t > 5.6) d.box(400, 400, 400, 34, {fill: alarmFill, stroke: red, text: "rogue pod -> payments: deny"});
      }
    },
    {
      seconds: 7,
      title: "What the mesh costs",
      note: "Retries stack, every call has more hops, and mTLS is not a user check.",
      alarm: true,
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        if (d.t > 0.4) d.box(400, 165, 480, 34, {fill: plain, stroke: amber, text: "app: 3 attempts per call"});
        if (d.t > 1.4) d.box(400, 210, 480, 34, {fill: plain, stroke: amber, text: "sidecar: 3 attempts per attempt"});
        if (d.t > 2.4) d.box(400, 255, 480, 34, {fill: alarmFill, stroke: red, text: "payments can see 9 calls"});
        if (d.t > 3.8) d.box(400, 315, 480, 34, {fill: plain, stroke: idle, text: "2 extra hops, memory per pod"});
        if (d.t > 5) d.box(400, 360, 480, 34, {fill: plain, stroke: idle, text: "CA down: certs expire in 24h"});
        if (d.t > 6) d.text("proves the service, not the user", 400, 400, red);
      }
    }
  ]
});
