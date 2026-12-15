const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const part = (d, from, to) => (d.t - from) / (to - from);
const direct = ["clients", "server"];
const viaNetwork = ["clients", "network", "server"];
const gone = {clients: {hidden: true}, network: {hidden: true}, server: {hidden: true}};
const noNetwork = {network: {hidden: true}};
const streams = {
  A: {fill: "#e6e2ff", stroke: violet},
  B: {fill: "#d8f6fb", stroke: cyan},
  C: {fill: "#d9f7ea", stroke: green}
};
const held = {fill: "#fff3cc", stroke: amber};
const lost = {fill: "#fde3e8", stroke: red};
const done = {fill: "#d9f7ea", stroke: green};
const order = ["A", "B", "C", "A", "B", "C", "A", "B", "C"];

const pipe = d => d.box(400, 270, 640, 78, {fill: "#f7f8fc", stroke: "#c9cee3"});

const requests = (d, rows) => {
  d.text("one HTTP/1.1 connection, answers in order", 400, 160, idle);
  rows.forEach(({at, name, state, look}, i) => {
    if (d.t < at) return;
    const y = 205 + i * 56;
    d.box(190, y, 220, 38, {text: name});
    d.box(560, y, 340, 38, {...look, text: state});
  });
};

const legend = d => {
  d.box(190, 355, 150, 34, {...streams.A, text: "A /report"});
  d.box(400, 355, 150, 34, {...streams.B, text: "B /app.js"});
  d.box(610, 355, 150, 34, {...streams.C, text: "C /logo.png"});
};

const multiplexed = d => {
  d.text("frames of 3 streams share one TCP connection", 400, 160, idle);
  pipe(d);
  order.forEach((stream, i) => {
    if (d.t > 0.4 + i * 0.35) d.box(120 + i * 64, 270, 56, 40, {...streams[stream], text: `${stream}${Math.floor(i / 3) + 1}`});
  });
  legend(d);
  if (d.t > 4) d.text("all three answers make progress together", 400, 395, green);
};

const tcpLoss = d => {
  const repaired = d.t > 4.8;
  d.text("TCP hands bytes to HTTP/2 strictly in order", 400, 160, idle);
  pipe(d);
  order.slice(0, 8).forEach((stream, i) => {
    if (d.t < 0.4 + i * 0.4) return;
    const broken = i === 2 && !repaired;
    const look = broken ? lost : i > 2 && !repaired ? held : streams[stream];
    d.box(124 + i * 70, 270, 56, 40, {...look, text: broken ? "lost" : `${i + 1}${stream}`});
  });
  if (d.t > 2.4) {
    ["A", "B", "C"].forEach((stream, i) => d.box(190 + i * 210, 355, 150, 34, {...(repaired ? done : held), text: repaired ? `${stream}: delivered` : `${stream}: data held`}));
  }
  if (d.t > 2.6 && !repaired) d.text("packets 4 to 8 arrived but wait for packet 3", 400, 395, amber);
  if (repaired) d.text("packet 3 resent: everything is released", 400, 395, green);
};

const independent = d => {
  const repaired = d.t > 4.4;
  d.text("QUIC: each stream keeps its own order", 400, 160, idle);
  ["A", "B", "C"].forEach((stream, row) => {
    const y = 205 + row * 65;
    d.box(95, y, 110, 34, {text: `stream ${stream}`});
    for (let k = 0; k < 7; k++) {
      if (d.t < 0.3 + k * 0.5 + row * 0.1) continue;
      const broken = stream === "A" && k === 2 && !repaired;
      const waiting = stream === "A" && k > 2 && !repaired;
      const look = broken ? lost : waiting ? held : streams[stream];
      d.box(230 + k * 75, y, 60, 40, {...look, text: broken ? "lost" : `${stream}${k + 1}`});
    }
  });
  if (d.t > 3.4 && !repaired) d.text("only A had data in the lost packet: it waits", 400, 395, amber);
  if (repaired) d.text("A is complete, B and C never waited", 400, 395, green);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "UDP is blocked or throttled on some networks: keep HTTP/2 over TCP as fallback.",
    "QUIC encrypts every packet and often runs outside the kernel: expect more CPU.",
    "0-RTT data can be replayed: allow it only for safe, idempotent requests."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Browser", color: violet, metric: "6 files"},
    network: {kind: "service", at: [400, 256], caption: "Office network", color: amber, metric: "drops UDP"},
    server: {kind: "service", at: [650, 204], caption: "Server", color: green, metric: "HTTP/1.1"}
  },
  links: [["clients", "network"], ["network", "server"]],
  monitor: {title: "PAGE LOAD MS", rest: 300, max: 1500, alarmAbove: 800},
  steps: [
    {
      seconds: 5.5,
      title: "One request at a time",
      note: "On an HTTP/1.1 connection each request waits for the previous response.",
      links: [direct],
      nodes: () => noNetwork,
      traffic: d => ["app.css", "app.js", "logo.png"].forEach((name, i) => {
        d.trip(direct, part(d, 0.2 + i * 1.6, 1.7 + i * 1.6), {color: violet, back: green, label: `GET ${name}`, backLabel: "200"});
      })
    },
    {
      seconds: 5.5,
      title: "One slow response blocks",
      note: "A slow response holds back every request queued behind it.",
      alarm: true,
      links: [],
      monitor: t => lerp(300, 1200, ease(t / 3)),
      nodes: () => gone,
      traffic: d => requests(d, [
        {at: 0.3, name: "GET /report", state: d.t < 4.2 ? "slow: server still working" : "answered after 900 ms", look: d.t < 4.2 ? lost : done},
        {at: 1, name: "GET /app.js", state: d.t < 4.2 ? "queued behind /report" : "sent now, waited 900 ms", look: held},
        {at: 1.6, name: "GET /logo.png", state: "queued behind /report", look: held},
        {at: 2.2, name: "GET /style.css", state: "queued behind /report", look: held}
      ])
    },
    {
      seconds: 5.5,
      title: "HTTP/2: one connection",
      note: "Many streams share one TCP connection, cut into frames that interleave.",
      links: [],
      monitor: t => lerp(1200, 400, ease(t / 2)),
      nodes: () => gone,
      traffic: multiplexed
    },
    {
      seconds: 6.5,
      title: "One lost packet stalls all",
      note: "TCP keeps bytes in order, so one lost segment holds back every stream.",
      alarm: true,
      links: [],
      monitor: t => t < 4.8 ? lerp(400, 1000, ease((t - 1.2) / 2)) : lerp(1000, 450, ease((t - 4.8) / 1)),
      nodes: () => gone,
      traffic: tcpLoss
    },
    {
      seconds: 6.5,
      title: "HTTP/3: loss stays local",
      note: "Per-stream ordering: a lost packet delays only the streams with data in it.",
      links: [],
      monitor: t => lerp(450, 380, ease(t / 2)),
      nodes: () => gone,
      traffic: independent
    },
    {
      seconds: 7,
      title: "UDP blocked: fall back",
      note: "Some networks drop UDP. The client retries on TCP with HTTP/2.",
      monitor: () => 380,
      nodes: t => ({
        clients: {metric: t > 3 ? "HTTP/2, TCP" : "tries HTTP/3"},
        server: {metric: "h3 and h2"}
      }),
      traffic: d => {
        if (d.t < 2.8) d.trip(viaNetwork, Math.min(0.075, part(d, 0.4, 1.8) * 0.075), {color: violet, label: "HTTP/3, UDP"});
        if (d.t > 1.6 && d.t < 3.2) {
          d.block("clients", "network", red);
          d.text("UDP dropped", 275, 215, red);
        }
        d.trip(viaNetwork, part(d, 3, 6.6), {color: amber, back: green, label: "HTTP/2, TCP", backLabel: "200"});
      }
    }
  ]
});
