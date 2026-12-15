const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, service: {hidden: true}};
const route = ["clients", "service"];
const pushed = ["service", "clients"];

const open = (d, color) => d.line(226, 283, 550, 248, color, 9);

const column = (d, x, color, fill, title, rows) => {
  d.box(x, 162, 210, 36, {fill, stroke: color, text: title});
  rows.forEach((text, i) => {
    if (d.t > 0.4 + i * 0.6) d.box(x, 215 + i * 48, 210, 34, {stroke: color, text, size: 12});
  });
};

const arrow = (d, x, y, down, color) => {
  const tip = down ? y + 12 : y - 12, base = down ? y - 12 : y + 12, head = down ? -8 : 8;
  d.line(x, base, x, tip, color, 3);
  d.line(x, tip, x - 6, tip + head, color, 3);
  d.line(x, tip, x + 6, tip + head, color, 3);
};

const timeline = (d, now) => {
  const event = 420;
  const lanes = [
    {y: 182, name: "polling", color: violet, price: "late by up to one interval, mostly empty requests"},
    {y: 270, name: "SSE", color: green, price: "one open connection per client, server to client"},
    {y: 358, name: "WebSockets", color: amber, price: "open connection, reconnect and protocol are yours"}
  ];
  d.text("down: client sends, up: server sends", 200, 142, idle);
  d.text("job done", event, 142, red);
  [[152, 198], [242, 286], [330, 374]].forEach(([top, bottom]) => d.line(event, top, event, bottom, red, 2));
  lanes.forEach(({y, name, color, price}) => {
    d.text(name, 100, y, color);
    d.line(170, y, 730, y, "#c9cee3", 2);
    d.text(price, 450, y + 32, idle);
  });
  [200, 340, 480, 620].forEach(x => {
    if (now < x) return;
    arrow(d, x, 182, true, x === 480 ? green : "#a7adc4");
    d.text(x < event ? "no" : x === 480 ? "yes" : "", x + 20, 168, x < event ? idle : green);
  });
  [270, 358].forEach(y => d.line(170, y, Math.min(now, 730), y, y === 270 ? green : amber, 7));
  if (now > event) {
    arrow(d, event + 8, 270, false, green);
    arrow(d, event + 8, 358, false, amber);
  }
  [250, 340, 560, 650].forEach((x, i) => {
    if (now > x) arrow(d, x, 358, i % 2 === 0, amber);
  });
  lanes.forEach(({y}) => d.line(now, y - 20, now, y + 16, violet, 2));
};

Diagram.run({
  risk: {items: [
    "Polling: most requests find nothing and still cost capacity.",
    "SSE and WebSockets: proxies may close idle or buffered connections.",
    "After a reconnect the client needs what it missed."
  ]},
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  nodes: {
    clients: {kind: "clients", at: [170, 290], caption: "Client", color: violet},
    service: {kind: "service", at: [610, 240], caption: "Server", color: cyan, metric: "job running"}
  },
  links: [["clients", "service"]],
  monitor: {title: "REQUESTS/S", rest: 0, max: 2000, alarmAbove: 500},
  steps: [
    {
      seconds: 4,
      title: "A job you wait for",
      note: "It ends at an unknown time. 10,000 clients want to know when.",
      nodes: () => ({clients: {metric: "10,000 clients"}}),
      traffic: d => {
        d.flow(route, [0.2], 2, {color: violet, back: green, label: "start", backLabel: "accepted"});
        if (d.t > 2.4) d.text("how will the client find out?", 390, 160, idle);
      }
    },
    {
      seconds: 6.5,
      title: "Polling",
      note: "Ask every 5 s. Mostly the answer is no: 2,000 requests/s for 10,000.",
      monitor: t => lerp(0, 2000, ease(t / 1.5)),
      nodes: t => ({clients: {metric: "asks every 5 s"}, service: {metric: t > 3.9 ? "job done" : "job running"}}),
      traffic: d => {
        d.flow(route, [0.2, 1.7, 3.2], 1.4, {color: violet, back: idle, label: "done?", backLabel: "no"});
        d.flow(route, [4.8], 1.4, {color: violet, back: green, label: "done?", backLabel: "yes"});
        if (d.t > 3.9) d.text("done, but nobody has asked yet", 390, 160, red);
      }
    },
    {
      seconds: 6,
      title: "Server-sent events",
      note: "One request stays open. The server pushes each event when it happens.",
      nodes: t => ({clients: {metric: "1 open stream"}, service: {metric: t > 4.2 ? "job done" : "job running"}}),
      traffic: d => {
        if (d.t > 1.2) open(d, "#34d39955");
        d.hop(route, [0.2], 1, {color: violet, label: "subscribe"});
        d.hop(pushed, [1.6], 1, {color: green, label: "40%"});
        d.hop(pushed, [2.9], 1, {color: green, label: "80%"});
        d.hop(pushed, [4.2], 1, {color: green, label: "done"});
        d.text("server to client only", 390, 160, green);
      }
    },
    {
      seconds: 6,
      title: "WebSockets",
      note: "One connection, both sides send at any time, in a format you design.",
      nodes: () => ({clients: {metric: "1 open socket"}, service: {metric: "pushes too"}}),
      traffic: d => {
        if (d.t > 0.8) open(d, "#fbbf2466");
        d.hop(route, [0.1], 0.8, {color: violet, label: "upgrade"});
        d.hop(route, [1.2, 3.6], 1, {color: violet, label: "typing"});
        d.hop(pushed, [2.4, 4.8], 1, {color: amber, label: "message"});
        d.text("both directions", 390, 160, amber);
      }
    },
    {
      seconds: 7,
      title: "Same event, three ways",
      note: "Polling pays in delay and requests. The others pay in open connections.",
      links: [],
      nodes: () => gone,
      traffic: d => timeline(d, lerp(170, 730, Math.min(1, d.t / 4.5)))
    },
    {
      seconds: 6,
      title: "How to choose",
      note: "Take the simplest one that meets the delay you actually need.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        column(d, 160, violet, "#eeecff", "Polling", ["changes are rare", "seconds of delay are ok", "very little effort"]);
        column(d, 400, green, "#d9f7ea", "Server-sent events", ["live server updates", "progress, notifications", "browser reconnects"]);
        column(d, 640, amber, "#fff3cc", "WebSockets", ["frequent, both ways", "chat, co-editing", "you handle reconnect"]);
      }
    }
  ]
});
