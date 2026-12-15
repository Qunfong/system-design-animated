const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const near = ["clients", "service"];
const call = ["clients", "service", "database"];
const noStore = {database: {hidden: true}};
const oneLink = [["clients", "service"]];
const ask = {color: violet, back: green};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 2,
  route: true,
  risk: {items: [
    "A revoked user keeps access until the access token expires.",
    "A stolen token works for anyone who holds it: protect it.",
    "A leaked signing key lets an attacker create any user: rotate keys."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Client", color: violet, metric: "session id"},
    service: {kind: "service", at: [400, 256], caption: "API", color: green, metric: "2 servers"},
    database: {kind: "database", at: [650, 204], caption: "Session store", color: cyan, metric: "2,000 reads/s"}
  },
  links: [["clients", "service"], ["service", "database"]],
  monitor: {title: "STORE READS/S", rest: 2000, max: 20000, alarmAbove: 10000},
  steps: [
    {
      seconds: 4.5,
      title: "Server-side sessions",
      note: "The cookie is a random id. The API looks up the user for every request.",
      traffic: d => d.trip(call, (d.t - 0.2) / 3.8, {...ask, label: "id 7f3a", backLabel: "user 42"})
    },
    {
      seconds: 5,
      title: "One store for every call",
      note: "Traffic grows tenfold. Every server depends on the store being fast and up.",
      alarm: true,
      monitor: t => lerp(2000, 20000, ease(t / 3)),
      nodes: () => ({service: {metric: "20 servers"}, database: {color: red, metric: "20,000 reads/s", shake: true}}),
      traffic: d => d.flow(call, [0.1, 0.7, 1.3, 1.9, 2.5, 3.1], 1.8, {color: red, label: "id"})
    },
    {
      seconds: 5,
      title: "Signed token",
      note: "A signed token holds user and expiry. Any server checks it with no lookup.",
      links: oneLink,
      monitor: t => lerp(20000, 0, ease(t / 1)),
      nodes: () => ({database: {hidden: true}, clients: {metric: "JWT, 24 h"}, service: {metric: "public key"}}),
      traffic: d => {
        [0.6, 2.6].forEach(delay => d.trip(near, (d.t - delay) / 2, {...ask, label: "JWT", backLabel: "200"}));
        if (d.t > 1.4) d.text("checks signature and exp itself", 570, 190, green);
      }
    },
    {
      seconds: 5,
      title: "You cannot take it back",
      note: "The account is banned, but the signature is still valid: the API says 200.",
      alarm: true,
      links: oneLink,
      monitor: () => 0,
      nodes: () => ({database: {hidden: true}, clients: {color: red, caption: "Banned user", metric: "JWT, 23 h left"}, service: {color: amber, metric: "public key"}}),
      traffic: d => [0.4, 2.6].forEach(delay => d.trip(near, (d.t - delay) / 2, {color: red, back: amber, label: "JWT", backLabel: "200"}))
    },
    {
      seconds: 7,
      title: "Short life plus refresh",
      note: "Trade-off: a banned user stays in for up to 5 minutes, until refresh fails.",
      monitor: t => lerp(0, 200, ease(t / 1)),
      nodes: t => ({
        clients: {color: t > 5.6 ? red : amber, caption: "Banned user", metric: t > 5.6 ? "signed out" : "JWT, 5 min"},
        service: {metric: "public key"},
        database: {caption: "Refresh tokens", color: t > 4.4 ? red : cyan, metric: t > 4.4 ? "revoked" : "200 reads/s"}
      }),
      traffic: d => {
        d.trip(near, (d.t - 0.2) / 2, {color: amber, back: amber, label: "JWT", backLabel: "200"});
        if (d.t > 2.2 && d.t < 3) d.text("5 minutes later", 280, 180, idle);
        d.trip(call, (d.t - 2.9) / 3.2, {color: amber, back: red, label: "refresh", backLabel: "401"});
      }
    }
  ]
});
