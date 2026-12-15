const {violet, cyan, green, red, amber} = Diagram.colors;
const {idle} = Diagram.colors;

const both = {server4: {hidden: false}};
const withBus = {server4: {hidden: false}, bus: {hidden: false}};
const gone = {
  userA: {hidden: true},
  userB: {hidden: true},
  server1: {hidden: true},
  server4: {hidden: true},
  bus: {hidden: true}
};
const viaBus = ["userA", "server1", "bus", "server4", "userB"];

const registry = (d, rows) => {
  d.text("connection registry: user -> server", 400, 165, idle);
  rows.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 460, 38, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 5,
  route: true,
  risk: {items: [
    "Each socket costs memory and a file descriptor: set a limit per node and keep headroom.",
    "A replay buffer must cover the longest outage you accept, or messages are lost.",
    "Proxies close idle sockets: send ping and pong faster than their idle timeout."
  ]},
  nodes: {
    userA: {kind: "clients", at: [110, 175], caption: "User A", color: violet},
    userB: {kind: "clients", at: [110, 312], caption: "User B", color: violet},
    server1: {kind: "service", at: [340, 165], caption: "Server 1", color: green, metric: "2 sockets"},
    server4: {kind: "service", at: [340, 312], caption: "Server 4", color: green, hidden: true},
    bus: {kind: "queue", at: [600, 245], caption: "Pub/sub", color: cyan, hidden: true}
  },
  links: [["userA", "server1"], ["server1", "userB"]],
  monitor: {title: "CONNECT/S", rest: 0, max: 100000, alarmAbove: 20000},
  steps: [
    {
      seconds: 4.5,
      title: "One server, it works",
      note: "Both users hold a socket on the same server, so it can push to B.",
      traffic: d => d.hop(["userA", "server1", "userB"], [0.4], 3.6, {color: violet, label: "hi B"})
    },
    {
      seconds: 6,
      title: "Ten servers, message lost",
      note: "A is on server 1, B is on server 4. Server 1 does not know B.",
      alarm: true,
      links: [["userA", "server1"], ["userB", "server4"]],
      nodes: t => ({...both, server1: {metric: "holds A only"}, server4: {hidden: false, metric: t > 2.5 ? "never sees it" : "holds B only"}}),
      traffic: d => {
        d.hop(["userA", "server1"], [0.4], 1.8, {color: violet, label: "hi B"});
        if (d.t > 2.3) {
          d.text("B never gets it", 215, 395, red);
        }
      }
    },
    {
      seconds: 6,
      title: "Add a pub/sub backbone",
      note: "Servers publish to a channel. Servers with subscribers push to their sockets.",
      links: [["userA", "server1"], ["server1", "bus"], ["bus", "server4"], ["server4", "userB"]],
      nodes: t => ({...withBus, bus: {hidden: false, metric: "chat:7"}, server1: {metric: "publishes"}, server4: {hidden: false, metric: t > 3 ? "subscribed" : "holds B"}}),
      traffic: d => d.hop(viaBus, [0.4], 5, {color: violet, label: "hi B"})
    },
    {
      seconds: 6,
      title: "Registry: who is where",
      note: "For one user, look up the server and send directly. Pub/sub fits rooms.",
      links: [],
      nodes: () => gone,
      traffic: d => registry(d, [
        [0.5, 215, "A -> server 1   ttl 30 s", "#ffffff", violet],
        [1.6, 265, "B -> server 4   ttl 30 s", "#ffffff", violet],
        [3, 325, "msg for B: lookup says server 4", "#d9f7ea", green],
        [4.4, 375, "server 4 writes to B's socket", "#d9f7ea", green]
      ])
    },
    {
      seconds: 7,
      title: "Deploy drops every socket",
      note: "All sockets close together. 100,000 clients reconnect in one second.",
      alarm: true,
      links: [["userA", "server1"], ["userB", "server4"], ["server1", "bus"], ["bus", "server4"]],
      monitor: t => t > 2 ? 100000 : 0,
      nodes: t => ({
        ...withBus,
        userA: {color: t > 1 ? red : violet},
        userB: {color: t > 1 ? red : violet},
        server1: {color: t > 3 ? red : green, shake: t > 3, metric: t > 3 ? "overloaded" : t > 1 ? "0 sockets" : "2 sockets"},
        server4: {hidden: false, color: t > 3 ? red : green, shake: t > 3, metric: t > 3 ? "overloaded" : t > 1 ? "0 sockets" : "2 sockets"},
        bus: {hidden: false, metric: "chat:7"}
      }),
      traffic: d => {
        d.hop(["userA", "server1"], [2.2, 2.5, 2.8], 1.6, {color: amber, label: "connect"});
        d.hop(["userB", "server4"], [2.4, 2.7, 3], 1.6, {color: amber, label: "connect"});
        if (d.t > 4.5) d.text("handshakes pile up", 600, 395, red);
      }
    },
    {
      seconds: 7,
      title: "Backoff, jitter, resume",
      note: "Clients wait a random time, then resume from the last event id they saw.",
      monitor: t => t > 1 ? 8000 : 0,
      links: [["userA", "server1"], ["userB", "server4"], ["server1", "bus"], ["bus", "server4"]],
      nodes: () => ({...withBus, bus: {hidden: false, metric: "chat:7"}, server1: {metric: "steady"}, server4: {hidden: false, metric: "keeps last 5 min"}}),
      traffic: d => {
        d.flow(["userB", "server4"], [0.6], 3.4, {color: amber, back: green, label: "resume after #41", backLabel: "replay #42-44"});
        d.flow(["userA", "server1"], [2.2], 3.4, {color: amber, back: green, label: "resume after #17", backLabel: "replay #18"});
        if (d.t > 2) {
          d.text("wait = random(0..30 s)", 600, 380, idle);
          d.text("server keeps a replay log", 600, 400, idle);
        }
      }
    }
  ]
});
