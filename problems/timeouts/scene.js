const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, checkout: {hidden: true}, payment: {hidden: true}};
const pay = ["clients", "checkout", "payment"];
const slow = {color: amber, metric: "answers in 30 s"};

const pool = (d, busy, color, fill) => {
  d.text("checkout thread pool: 200 threads, one square is 5", 400, 165, idle);
  for (let i = 0; i < 40; i++) d.box(229 + (i % 10) * 38, 200 + Math.floor(i / 10) * 38, 32, 32, {
    fill: i < busy ? fill : "#ffffff",
    stroke: i < busy ? color : "#e3e6f1"
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "After a timeout the outcome is unknown: the payment may have succeeded.",
    "Too short cuts off normal slow calls: set it from the measured p99.",
    "An inner timeout longer than the caller's timeout is wasted work."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "100 requests/s"},
    checkout: {kind: "service", at: [400, 256], caption: "Checkout", color: green, metric: "threads 10/200"},
    payment: {kind: "service", at: [650, 204], caption: "Payment API", color: cyan, metric: "answers in 0.1 s"}
  },
  links: [["clients", "checkout"], ["checkout", "payment"]],
  monitor: {title: "BUSY THREADS", rest: 10, max: 200, alarmAbove: 150},
  steps: [
    {
      seconds: 3.5,
      title: "Healthy",
      note: "A payment answers in 0.1 s, so only a few threads are busy.",
      traffic: d => d.flow(pay, [0.2, 1.6], 1.8, {color: violet, back: green, label: "pay"})
    },
    {
      seconds: 4,
      title: "The dependency slows",
      note: "The call no longer returns. The thread waits with it.",
      monitor: t => lerp(10, 80, ease(t / 3.5)),
      nodes: () => ({payment: slow, checkout: {color: amber, metric: "threads filling"}}),
      traffic: d => [0.2, 1, 1.8].forEach(delay => {
        if (d.t > delay) d.trip(pay, Math.min(0.5, (d.t - delay) / 2), {color: amber, label: "waiting"});
      })
    },
    {
      seconds: 5,
      title: "Pool exhausted",
      note: "No free thread is left, so requests that never pay fail as well.",
      alarm: true,
      links: [],
      monitor: t => lerp(80, 200, ease(t / 2.5)),
      nodes: () => gone,
      traffic: d => {
        const busy = Math.min(40, Math.floor(16 + d.t * 9));
        pool(d, busy, red, "#fde3e8");
        if (busy === 40) d.box(400, 375, 320, 38, {fill: "#fde3e8", stroke: red, text: "request 201: rejected"});
      }
    },
    {
      seconds: 5,
      title: "Timeout of 1 second",
      note: "Give up after one second, answer with an error and free the thread.",
      monitor: t => lerp(200, 100, ease(t / 1.2)),
      nodes: () => ({payment: slow, checkout: {metric: "timeout 1 s"}}),
      traffic: d => {
        d.hop(pay, [0.3], 1.6, {color: violet, label: "pay"});
        if (d.t > 1.9 && d.t < 3.1) d.text("1 s passed", 525, 180, amber);
        d.hop(["checkout", "clients"], [3.1], 1, {color: red, label: "503"});
      }
    },
    {
      seconds: 5.5,
      title: "Was it charged?",
      note: "The provider finishes anyway. You saw a timeout, the money moved.",
      alarm: true,
      monitor: () => 100,
      nodes: t => ({
        payment: t > 3 ? {color: amber, metric: "charged €10"} : slow,
        checkout: t > 2.2 ? {color: red, metric: "timeout: failed?"} : {metric: "timeout 1 s"}
      }),
      traffic: d => {
        d.hop(pay, [0.3], 2.2, {color: violet, label: "pay"});
        d.hop(["checkout", "clients"], [2.4], 1.2, {color: red, label: "503"});
      }
    }
  ]
});
