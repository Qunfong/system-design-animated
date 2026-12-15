const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {reader: {hidden: true}, site: {hidden: true}, attacker: {hidden: true}};
const page = ["reader", "site"];
const toAttacker = ["reader", "attacker"];
const post = ["attacker", "site"];

const rows = (d, heading, list) => {
  d.text(heading, 400, 160, idle);
  list.forEach(([at, y, left, right]) => {
    if (d.t > at) {
      d.box(150, y, 190, 38, {fill: "#ffffff", stroke: violet, text: left});
      d.line(245, y, 365, y, idle, 2);
      d.box(530, y, 330, 38, {fill: "#d9f7ea", stroke: green, text: right});
    }
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Sanitising on input breaks data and misses other contexts: encode on output.",
    "SameSite=Lax still sends cookies on top-level GET: GET must not change state.",
    "A token in localStorage is readable by any XSS, and unsafe-inline weakens CSP."
  ]},
  nodes: {
    reader: {kind: "clients", at: [150, 290], caption: "Reader browser", color: violet, metric: "logged in"},
    site: {kind: "service", at: [400, 230], caption: "Shop site", color: green, metric: "raw HTML"},
    attacker: {kind: "service", at: [650, 350], caption: "Attacker", color: red, metric: ""}
  },
  links: [["reader", "site"], ["attacker", "site"], ["reader", "attacker"]],
  monitor: {title: "ACCOUNTS HIT", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 5,
      title: "A comment is saved",
      note: "The site renders comments as raw HTML, so the script is stored as it is.",
      nodes: t => ({site: t > 2.6 ? {color: amber, metric: "script stored"} : {}}),
      traffic: d => d.flow(post, [0.4], 3.4, {color: red, back: green, label: "comment: <script>", backLabel: "saved"})
    },
    {
      seconds: 6.5,
      title: "Every reader runs it",
      note: "The script runs on the site's origin and sends the session cookie away.",
      alarm: true,
      monitor: t => t > 4 ? 1 : 0,
      nodes: t => ({reader: t > 4 ? {color: red, metric: "cookie stolen"} : {}, site: {color: amber, metric: "script stored"}}),
      traffic: d => {
        d.flow(page, [0.3], 2.6, {color: violet, back: amber, label: "GET /post", backLabel: "page + script"});
        d.hop(toAttacker, [3.2], 2.4, {color: red, label: "cookie sid=9f3"});
      }
    },
    {
      seconds: 6.5,
      title: "A forged form",
      note: "An evil page makes the browser send a request. The cookie goes along.",
      alarm: true,
      monitor: t => t > 4.4 ? 2 : 1,
      nodes: t => ({reader: {color: amber, metric: "visits evil page"}, site: t > 4.4 ? {color: red, metric: "email changed"} : {color: amber, metric: "trusts cookie"}}),
      traffic: d => {
        d.flow(toAttacker, [0.2], 2.2, {color: violet, back: red, label: "GET evil page", backLabel: "hidden form"});
        d.flow(page, [3], 3, {color: red, back: green, label: "POST /email +cookie", backLabel: "200 ok"});
      }
    },
    {
      seconds: 6.5,
      title: "Encode by context",
      note: "The same input needs different encoding in each place it is written.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        rows(d, "input: <script>alert(1)</script>", [
          [0.5, 205, "HTML text", "&lt; &gt; shown as text"],
          [1.7, 255, "HTML attribute", "&quot; cannot end value"],
          [2.9, 305, "JS string", "\\u003c, never a raw <"],
          [4.1, 355, "URL parameter", "%3C percent-encoded"]
        ]);
        if (d.t > 5.2) d.text("template engine: escape by default", 400, 398, green);
      }
    },
    {
      seconds: 7,
      title: "Browser rules on",
      note: "HttpOnly hides the cookie, CSP blocks the script, SameSite drops it.",
      links: [["reader", "site"], ["attacker", "site"], ["reader", "attacker"]],
      monitor: () => 0,
      nodes: t => ({
        reader: {color: violet, metric: "HttpOnly cookie"},
        site: {color: green, metric: t > 3.4 ? "SameSite + CSP" : "CSP header"}
      }),
      traffic: d => {
        d.hop(toAttacker, [0.3], 2.2, {color: red, label: "script sends cookie"});
        if (d.t > 1.6 && d.t < 3.4) {
          d.block("reader", "attacker", red);
          d.text("CSP blocks, cookie unreadable", 400, 345, red);
        }
        d.flow(page, [3.6], 3, {color: red, back: red, label: "POST, no cookie", backLabel: "403 no token"});
      }
    },
    {
      seconds: 7,
      title: "What it costs",
      note: "Each defence has a gap you must still close yourself.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        d.text("what still goes wrong", 400, 160, idle);
        [
          [0.5, 205, "sanitise on input: data damaged, wrong context later"],
          [1.8, 255, "SameSite=Lax: sent on top-level GET, so GET must not write"],
          [3.1, 305, "token in localStorage: any XSS can read it"],
          [4.4, 355, "CSP with unsafe-inline: injected scripts run again"]
        ].forEach(([at, y, text]) => {
          if (d.t > at) d.box(400, y, 660, 38, {fill: "#ffffff", stroke: amber, text});
        });
      }
    }
  ]
});
