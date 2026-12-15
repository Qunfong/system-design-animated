const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {orders: {hidden: true}, balancer: {hidden: true}, inventory: {hidden: true}, second: {hidden: true}};
const plain = {balancer: {hidden: true}, second: {hidden: true}};
const direct = [["orders", "inventory"]];
const balanced = [["orders", "balancer"], ["balancer", "inventory"], ["balancer", "second"]];
const call = ["orders", "inventory"];
const pinned = ["orders", "balancer", "inventory"];

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "One long connection sticks to one instance: balance per request.",
    "Browsers cannot call gRPC directly: you need gRPC-Web or a gateway.",
    "Never reuse a field number, or old clients read the wrong value."
  ]},
  nodes: {
    orders: {kind: "service", at: [170, 290], caption: "Orders", color: violet, metric: "JSON, HTTP/1.1"},
    balancer: {kind: "service", at: [400, 256], caption: "L4 balancer", color: green, metric: "per connection"},
    inventory: {kind: "service", at: [640, 190], caption: "Inventory", color: cyan, metric: "instance A", scale: 0.85},
    second: {kind: "service", at: [640, 322], caption: "Inventory", color: cyan, metric: "instance B", scale: 0.85}
  },
  links: direct,
  monitor: {title: "CALL MS", rest: 12, max: 100, alarmAbove: 40},
  steps: [
    {
      seconds: 4,
      title: "JSON over HTTP",
      note: "Simple and readable: one request and one answer at a time per connection.",
      nodes: () => plain,
      traffic: d => d.flow(call, [0.3], 3.2, {color: violet, back: green, label: "JSON"})
    },
    {
      seconds: 6,
      title: "Calls wait in line",
      note: "A page needs five stock checks, and they go one after the other.",
      alarm: true,
      monitor: t => lerp(12, 60, ease(t / 4)),
      nodes: () => plain,
      traffic: d => [0, 1, 2, 3, 4].forEach(i => d.trip(call, (d.t - i * 1.1) / 1.1, {color: red, label: `${i + 1}`}))
    },
    {
      seconds: 6,
      title: "Write a contract first",
      note: "Fields and methods are declared once, and code is generated from it.",
      links: [],
      monitor: () => 60,
      nodes: () => gone,
      traffic: d => {
        ["message Item { int32 id = 1; int32 qty = 2; }", "service Stock { rpc Check(Item) returns (Item); }"].forEach((text, i) => {
          if (d.t > i * 1) d.box(400, 190 + i * 52, 560, 40, {stroke: violet, text});
        });
        if (d.t > 2.4) d.box(230, 340, 240, 44, {fill: "#ebe8ff", stroke: violet, text: "client code"});
        if (d.t > 2.4) d.box(570, 340, 240, 44, {fill: "#d9f7ea", stroke: green, text: "server code"});
      }
    },
    {
      seconds: 5,
      title: "Many at once",
      note: "HTTP/2 sends all five calls over one connection at the same time.",
      monitor: t => lerp(60, 12, ease(t / 1)),
      nodes: () => ({...plain, orders: {metric: "gRPC, HTTP/2"}}),
      traffic: d => d.flow(call, [0.3, 0.55, 0.8, 1.05, 1.3, 2.6, 2.85, 3.1], 1.9, {color: violet, back: green})
    },
    {
      seconds: 6,
      title: "Smaller on the wire",
      note: "Numbers replace field names, so less is sent and parsed.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        d.text("JSON, 17 bytes", 400, 175, idle);
        d.box(400, 215, 320, 42, {stroke: red, text: '{"id":42,"qty":3}'});
        if (d.t > 1.5) d.text("protobuf, 4 bytes", 400, 285, green);
        if (d.t > 1.5) ["08", "2A", "10", "03"].forEach((byte, i) => d.box(304 + i * 64, 325, 54, 42, {fill: "#d9f7ea", stroke: green, text: byte}));
        if (d.t > 3) d.text("field 1 = 42, field 2 = 3", 400, 380, idle);
      }
    },
    {
      seconds: 6,
      title: "All on one instance",
      note: "A connection-level balancer sends every call to the same place.",
      alarm: true,
      links: balanced,
      monitor: t => lerp(12, 70, ease(t / 3)),
      nodes: () => ({orders: {metric: "one connection"}, inventory: {color: red, metric: "A: 100%", shake: true}, second: {color: idle, metric: "B: 0%"}}),
      traffic: d => d.flow(pinned, [0, 0.4, 0.8, 1.2, 1.6, 2, 2.4, 2.8, 3.2], 2.2, {color: red})
    }
  ]
});
