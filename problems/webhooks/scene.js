const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {shop: {hidden: true}, queue: {hidden: true}, provider: {hidden: true}};
const noQueue = {queue: {hidden: true}};
const direct = [["shop", "provider"]];
const queued = [["shop", "provider"], ["shop", "queue"]];
const ask = ["shop", "provider"];
const push = ["provider", "shop"];

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 1,
  route: true,
  risk: {items: [
    "Events can arrive twice or out of order: store each event id.",
    "Anyone can post to your URL: verify the signature before you act.",
    "An event can be lost for good: also compare with the provider daily."
  ]},
  nodes: {
    shop: {kind: "service", at: [220, 256], caption: "Your shop", color: violet, metric: "order 42 open"},
    queue: {kind: "queue", at: [220, 322], caption: "Queue", color: green, metric: "", fill: 0.2, scale: 0.6, hidden: true},
    provider: {kind: "service", at: [620, 230], caption: "Payment provider", color: cyan, metric: ""}
  },
  links: direct,
  monitor: {title: "CALLS PER PAYMENT", rest: 1, max: 30, alarmAbove: 5},
  steps: [
    {
      seconds: 6,
      title: "Are you done yet?",
      note: "The shop asks again and again, and the answer is almost always no.",
      alarm: true,
      monitor: t => Math.min(30, 1 + Math.floor(t * 5)),
      nodes: () => noQueue,
      traffic: d => d.flow(ask, [0, 1.4, 2.8, 4.2], 1.4, {color: violet, back: amber, label: "paid?", backLabel: "no"})
    },
    {
      seconds: 6,
      title: "Let them call you",
      note: "You register a URL, and the provider posts an event when it happens.",
      nodes: t => ({...noQueue, shop: t > 3.4 ? {color: green, metric: "order 42 paid"} : {}}),
      traffic: d => {
        d.hop(ask, [0.2], 1.2, {color: violet, label: "my URL"});
        d.flow(push, [2], 2.6, {color: cyan, back: green, label: "paid 42", backLabel: "200"});
      }
    },
    {
      seconds: 6,
      title: "You were down",
      note: "Without a 200 the provider tries again, waiting longer each time.",
      links: [],
      nodes: () => gone,
      traffic: d => {
        d.text("delivery of event evt_7", 400, 165, idle);
        [["12:00", "no answer"], ["12:01", "500"], ["12:06", "500"], ["12:36", "200 ok"]].forEach(([time, result], i) => {
          const good = i === 3;
          if (d.t > i * 1.2) d.box(400, 205 + i * 50, 340, 40, {fill: good ? "#d9f7ea" : "#fde3e8", stroke: good ? green : red, text: `${time}  ${result}`});
        });
      }
    },
    {
      seconds: 6,
      title: "Answer fast, work later",
      note: "Store the event, reply 200 at once, then do the slow work.",
      links: queued,
      nodes: () => ({shop: {at: [220, 210], metric: ""}, provider: {at: [620, 210]}, queue: {hidden: false}}),
      traffic: d => {
        d.flow(push, [0.3, 2.8], 2, {color: cyan, back: green, label: "paid", backLabel: "200"});
        d.hop(["shop", "queue"], [1.5, 4], 0.9, {color: violet});
      }
    },
    {
      seconds: 6,
      title: "A forged event",
      note: "The signature is made with a shared secret that an attacker lacks.",
      alarm: true,
      links: [],
      nodes: () => gone,
      traffic: d => {
        d.box(400, 185, 420, 40, {stroke: red, text: "POST /hooks  {paid: order 99}"});
        if (d.t > 1.2) d.box(400, 250, 420, 40, {stroke: idle, text: "expected = HMAC(secret, body)"});
        if (d.t > 2.6) d.box(400, 315, 420, 40, {fill: "#fde3e8", stroke: red, text: "signature does not match"});
        if (d.t > 3.8) d.box(400, 380, 420, 40, {fill: "#d9f7ea", stroke: green, text: "401, order stays unpaid"});
      }
    }
  ]
});
