const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const route = ["clients", "peer"];
const gone = {clients: {hidden: true}, peer: {hidden: true}};
const frame = {color: violet};

const lost = (d, delay) => {
  const progress = (d.t - delay) / 1.6;
  if (progress >= 0 && progress < 0.8) d.trip(route, Math.min(progress, 0.5) / 2, {color: red, label: "2"});
  if (progress >= 0.5) d.text("frame 2 lost", 395, 295, red);
};

const voice = (d, delays, labels) => delays.forEach((delay, i) => d.hop(route, [delay], 1.6, {...frame, label: labels[i]}));

const receiveBuffer = d => {
  const repaired = d.t > 3.4;
  d.text("receive buffer in the receiver's kernel", 400, 160, idle);
  [0, 1, 2, 3].forEach(i => {
    const number = i + 2, missing = i === 0 && !repaired, arrived = d.t > i * 0.6;
    if (!missing && !arrived) return;
    d.box(220 + i * 120, 235, 104, 44, {
      fill: missing ? "#fde3e8" : repaired ? "#d9f7ea" : "#fff3cc",
      stroke: missing ? red : repaired ? green : amber,
      text: missing ? "2 gap" : `${number} ${repaired ? "ok" : "held"}`
    });
  });
  if (d.t > 1.9 && !repaired) {
    const drop = ease((d.t - 1.9) / 1.5);
    d.box(220, lerp(185, 228, drop), 104, 30, {fill: "#ffffff", stroke: violet, text: "resend 2"});
  }
  d.line(400, 270, 400, 335, repaired ? green : "#c9cee3", 4);
  d.box(400, 362, 340, 44, {
    fill: repaired ? "#d9f7ea" : "#ffffff",
    stroke: repaired ? green : red,
    text: repaired ? "app reads 2 3 4 5 at once" : "app reads: nothing"
  });
};

const ownCode = d => {
  d.text("one UDP datagram, your own header", 400, 150, idle);
  d.box(235, 190, 130, 42, {fill: "#e9e6ff", stroke: violet, text: "seq 5"});
  d.box(385, 190, 150, 42, {fill: "#e9e6ff", stroke: violet, text: "timestamp"});
  d.box(575, 190, 210, 42, {text: "20 ms of audio"});
  const rows = [
    ["arrived 1 3 5 4", "jitter buffer sorts them"],
    ["2 never came", "hide the gap"],
    ["loss is growing", "lower the bitrate"]
  ];
  rows.forEach(([seen, action], i) => {
    if (d.t < 0.6 + i * 1.1) return;
    d.box(225, 260 + i * 60, 210, 40, {fill: "#fff3cc", stroke: amber, text: seen});
    d.line(335, 260 + i * 60, 420, 260 + i * 60, "#c9cee3", 3);
    d.box(560, 260 + i * 60, 270, 40, {fill: "#d9f7ea", stroke: green, text: action});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "UDP without congestion control can flood the link and add more loss.",
    "Some firewalls block UDP: keep a TCP fallback.",
    "A datagram above the path MTU is fragmented: one lost piece loses all."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 290], caption: "Caller", color: violet, metric: "20 ms frames"},
    peer: {kind: "service", at: [640, 230], caption: "Receiver", color: green, metric: ""}
  },
  links: [["clients", "peer"]],
  monitor: {title: "DELAY MS", rest: 50, max: 250, alarmAbove: 150},
  steps: [
    {
      seconds: 4,
      title: "Voice call over TCP",
      note: "A call sends one audio frame every 20 ms. One way takes 50 ms.",
      nodes: t => ({peer: {metric: t < 1 ? "waiting" : t < 1.5 ? "plays 1" : t < 2 ? "plays 1 2" : t < 2.5 ? "plays 1 2 3" : "plays 1 2 3 4"}}),
      traffic: d => voice(d, [0.2, 0.7, 1.2, 1.7], ["1", "2", "3", "4"])
    },
    {
      seconds: 4.5,
      title: "One packet is lost",
      note: "Frame 2 is lost. Frames 3 to 5 wait for it: at 100 ms RTT, about 210 ms delay.",
      alarm: true,
      monitor: t => lerp(50, 210, ease((t - 1.2) / 2.5)),
      nodes: t => ({peer: {color: t > 1.4 ? amber : green, metric: t > 1.4 ? "waiting for 2" : "plays 1"}}),
      traffic: d => {
        voice(d, [0], ["1"]);
        lost(d, 0.5);
        voice(d, [1, 1.5, 2], ["3", "4", "5"]);
      }
    },
    {
      seconds: 5.5,
      title: "Head-of-line blocking",
      note: "TCP delivers in order: one gap holds back everything until the resend.",
      alarm: true,
      links: [],
      monitor: t => t < 3.4 ? 210 : lerp(210, 50, ease((t - 4.2) / 1)),
      nodes: () => gone,
      traffic: receiveBuffer
    },
    {
      seconds: 5,
      title: "Send frames over UDP",
      note: "Each datagram stands alone: 3, 4 and 5 play on time. Frame 2 is skipped.",
      nodes: t => ({peer: {metric: t > 2.6 ? "plays 1 3 4 5" : "plays 1"}}),
      traffic: d => {
        voice(d, [0], ["1"]);
        lost(d, 0.5);
        voice(d, [1, 1.5, 2], ["3", "4", "5"]);
      }
    },
    {
      seconds: 6,
      title: "You build the rest",
      note: "Trade-off: gaps, order and send rate are now the job of your code.",
      links: [],
      nodes: () => gone,
      traffic: ownCode
    }
  ]
});
