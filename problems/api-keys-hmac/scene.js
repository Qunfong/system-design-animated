const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {partner: {hidden: true}, api: {hidden: true}, logs: {hidden: true}, thief: {hidden: true}};
const direct = ["partner", "api"];
const attack = ["thief", "api"];

const rows = (d, title, list) => {
  d.text(title, 400, 160, idle);
  list.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 600, 38, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 5,
  route: true,
  risk: {items: [
    "The server must hold the secret itself to recompute the HMAC: keep it encrypted.",
    "Sign a canonical string: same header order and the exact body bytes on both sides.",
    "Clock skew and the replay window are linked: keep the nonce list as long as the window."
  ]},
  nodes: {
    partner: {kind: "clients", at: [130, 310], caption: "Partner", color: violet, metric: "static key"},
    api: {kind: "service", at: [400, 262], caption: "API", color: green, metric: "checks key"},
    logs: {kind: "database", at: [670, 310], caption: "Log store", color: cyan, metric: "request logs"},
    thief: {kind: "clients", at: [650, 160], caption: "Stranger", color: red, metric: "no key yet", hidden: true}
  },
  links: [["partner", "api"], ["api", "logs"]],
  monitor: {title: "STOLEN-KEY CALLS", rest: 0, max: 3, alarmAbove: 0},
  steps: [
    {
      seconds: 4,
      title: "One static key",
      note: "Every call carries the same key in a header. Simple, and it works.",
      monitor: () => 0,
      traffic: d => d.flow(direct, [0.3], 3.2, {color: violet, back: green, label: "key sk_9f2", backLabel: "orders"})
    },
    {
      seconds: 6,
      title: "The key lands in a log",
      note: "A proxy or debug log records the header. Now the key sits there as text.",
      monitor: () => 0,
      nodes: t => ({logs: {color: t > 3.4 ? red : cyan, metric: t > 3.4 ? "key in clear" : "request logs"}}),
      traffic: d => {
        d.flow(direct, [0.3], 2.6, {color: violet, back: green, label: "key sk_9f2", backLabel: "orders"});
        d.hop(["api", "logs"], [1.6], 2.2, {color: amber, label: "sk_9f2"});
      }
    },
    {
      seconds: 6.5,
      title: "Anyone, for ever",
      note: "The key never expires and covers every endpoint. A copied call works again.",
      alarm: true,
      links: [["partner", "api"], ["api", "logs"], ["thief", "api"]],
      monitor: t => Math.min(3, Math.floor(t / 1.6)),
      nodes: t => ({thief: {hidden: false, metric: "has sk_9f2"}, logs: {color: red, metric: "key in clear"}, api: {color: t > 1 ? amber : green, metric: "accepts it"}}),
      traffic: d => d.flow(attack, [0.4, 2.4, 4.4], 2.2, {color: red, back: amber, label: "sk_9f2", backLabel: "all data"})
    },
    {
      seconds: 6,
      title: "Id, hashed secret, scope",
      note: "Split the key. Store only a hash of the secret, and give it limited rights.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => rows(d, "bearer key, server side", [
        [0.4, 205, "key = id k_71 + secret, shown once at creation", "#ffffff", violet],
        [1.8, 255, "store: k_71 | hash(secret) | scope orders:read", "#ffffff", cyan],
        [3.2, 305, "call: find k_71, hash the secret, compare, check scope", "#d9f7ea", green],
        [4.6, 355, "leak: revoke k_71, the new key overlaps for a while", "#d9f7ea", green]
      ])
    },
    {
      seconds: 6.5,
      title: "Sign, do not send",
      note: "The secret stays home. The request carries a proof that is tied to its content.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => rows(d, "HMAC signed request", [
        [0.4, 205, "text = method + path + time + nonce + sha256(body)", "#ffffff", violet],
        [1.8, 255, "sig = HMAC-SHA256(secret, text), sent with id k_71", "#ffffff", violet],
        [3.2, 305, "server: rebuild text, recompute sig, compare in constant time", "#d9f7ea", green],
        [4.6, 355, "refuse: time older than 5 min, or nonce already seen", "#fde4e4", red]
      ])
    },
    {
      seconds: 6.5,
      title: "A copied call fails",
      note: "The stranger has the old call and its signature. Time and nonce reject it.",
      links: [["partner", "api"], ["thief", "api"]],
      monitor: () => 0,
      nodes: () => ({
        partner: {metric: "signs each call"},
        api: {color: green, metric: "keeps secret"},
        logs: {hidden: true},
        thief: {hidden: false, metric: "old call, sig"}
      }),
      traffic: d => {
        d.flow(direct, [0.3], 2.6, {color: violet, back: green, label: "sig 7c1e", backLabel: "orders"});
        d.flow(attack, [3.2], 2.4, {color: red, back: green, label: "sig 7c1e", backLabel: "401"});
        if (d.t > 4.2) {
          d.block("thief", "api", red);
          d.text("nonce already seen", 540, 215, red);
        }
      }
    }
  ]
});
