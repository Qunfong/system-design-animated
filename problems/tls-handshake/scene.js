const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const route = ["clients", "api"];
const gone = {clients: {hidden: true}, api: {hidden: true}, attacker: {hidden: true}};
const ask = {color: violet, back: green};

const ladder = d => {
  d.box(150, 155, 110, 30, {fill: "#e9e6ff", stroke: violet, text: "Client"});
  d.box(650, 155, 110, 30, {fill: "#d9f7ea", stroke: green, text: "API"});
  d.line(150, 172, 150, 405, "#c9cee3", 2);
  d.line(650, 172, 650, 405, "#c9cee3", 2);
  const messages = [
    {from: 150, to: 650, y: 185, at: 0.2, text: "ClientHello + key share", tone: violet},
    {from: 650, to: 150, y: 245, at: 1.4, text: "key share, certificate, proof", tone: green},
    {from: 150, to: 650, y: 305, at: 2.8, text: "Finished + GET /orders", tone: violet},
    {from: 650, to: 150, y: 365, at: 4, text: "200 OK, encrypted", tone: green}
  ];
  messages.forEach(({from, to, y, at, text, tone}) => {
    const progress = ease((d.t - at) / 1);
    if (progress <= 0) return;
    d.line(from, y, lerp(from, to, progress), y + 34 * progress, tone, 3);
    if (progress > 0.5) d.box(400, y + 17, text.length * 9 + 20, 30, {stroke: tone, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "0-RTT data can be replayed: allow it only for idempotent requests.",
    "Long-lived connections stick to one server behind an L4 load balancer.",
    "An idle timeout can close a pooled connection just as you reuse it."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 290], caption: "Client", color: violet, metric: "RTT 80 ms"},
    api: {kind: "service", at: [650, 230], caption: "API", color: green, metric: ""},
    attacker: {kind: "clients", at: [400, 322], caption: "Attacker", color: red, hidden: true}
  },
  links: [["clients", "api"]],
  monitor: {title: "WAIT MS", rest: 80, max: 400, alarmAbove: 250},
  steps: [
    {
      seconds: 4,
      title: "TCP opens first",
      note: "A new connection starts with the TCP handshake: one round trip of 80 ms.",
      monitor: t => t < 2.8 ? 0 : 80,
      nodes: t => ({api: {metric: t > 2.8 ? "TCP open" : "new connection"}}),
      traffic: d => d.trip(route, (d.t - 0.3) / 2.6, {...ask, label: "SYN", backLabel: "SYN-ACK"})
    },
    {
      seconds: 6,
      title: "TLS 1.2 adds two more",
      note: "TCP 1, TLS 2, request 1: four round trips, 320 ms per new connection.",
      alarm: true,
      monitor: t => t < 1.9 ? 80 : t < 3.7 ? 160 : t < 5.5 ? 240 : 320,
      nodes: t => ({api: {color: amber, metric: t < 1.9 ? "TLS 1 of 2" : t < 3.7 ? "TLS 2 of 2" : "request"}}),
      traffic: d => {
        d.trip(route, (d.t - 0.1) / 1.8, {...ask, label: "hello", backLabel: "certificate"});
        d.trip(route, (d.t - 1.9) / 1.8, {...ask, label: "key", backLabel: "finished"});
        d.trip(route, (d.t - 3.7) / 1.8, {...ask, label: "GET", backLabel: "200"});
      }
    },
    {
      seconds: 6,
      title: "TLS 1.3: one round trip",
      note: "The key share is in the first message: TLS takes one round trip, 240 ms in all.",
      links: [],
      monitor: () => 240,
      nodes: () => gone,
      traffic: ladder
    },
    {
      seconds: 5,
      title: "Keep the connection",
      note: "Reuse it: later calls skip both handshakes and cost one round trip.",
      monitor: t => lerp(240, 80, ease(t / 0.8)),
      nodes: () => ({api: {metric: "connection open"}}),
      traffic: d => [0.3, 1.8, 3.3].forEach(delay => d.trip(route, (d.t - delay) / 1.5, {...ask, label: "GET", backLabel: "200"}))
    },
    {
      seconds: 6,
      title: "0-RTT can be replayed",
      note: "Resumed TLS 1.3 may send data with its hello. A copy can be sent again.",
      alarm: true,
      links: [["clients", "api"], ["attacker", "api"]],
      monitor: () => 160,
      nodes: t => ({attacker: {hidden: false}, api: {color: t > 4.6 ? red : green, metric: t > 4.6 ? "paid twice" : t > 1.3 ? "paid once" : "resumed"}}),
      traffic: d => {
        d.trip(route, (d.t - 0.2) / 2.2, {...ask, label: "POST /pay", backLabel: "200"});
        d.trip(["attacker", "api"], (d.t - 3) / 2.6, {color: red, label: "same bytes", backLabel: "200"});
      }
    }
  ]
});
