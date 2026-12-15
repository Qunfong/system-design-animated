const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const ink = "#0b1020";
const full = ["clients", "app", "api"];
const gone = {clients: {hidden: true}, app: {hidden: true}, api: {hidden: true}};
const good = {fill: "#d9f7ea", stroke: green};
const bad = {fill: "#fde3e8", stroke: red};

const lanes = {browser: 110, app: 290, auth: 480, api: 670};
const heads = [["browser", "Browser", 100], ["app", "App backend", 130], ["auth", "Auth server", 130], ["api", "API", 90]];
const thiefLanes = {thief: 190, auth: 560};
const thiefHeads = [["thief", "Attacker", 110], ["auth", "Auth server", 130]];

const background = "#f7f8fc";

const plate = (d, text, x, y, color) => {
  d.box(x, y, text.length * 8 + 16, 18, {fill: background, stroke: background});
  d.text(text, x, y, color);
};

const lifelines = (d, map, list) => list.forEach(([name, text, width]) => {
  d.line(map[name], 180, map[name], 385, "#c9cee3", 2);
  d.box(map[name], 160, width, 34, {text});
});

const sender = map => (d, from, to, y, text, color, at, sub) => {
  if (d.t < at) return;
  const progress = ease((d.t - at) / 0.8);
  const start = map[from], finish = map[to], direction = Math.sign(finish - start);
  const end = lerp(start, finish, progress);
  d.line(start, y, end, y, color, 3);
  d.line(end, y, end - direction * 10, y - 6, color, 3);
  d.line(end, y, end - direction * 10, y + 6, color, 3);
  if (progress < 0.5) return;
  plate(d, text, (start + finish) / 2, y - 14, ink);
  if (sub) plate(d, sub, (start + finish) / 2, y + 17, idle);
};

const send = sender(lanes);
const sendStolen = sender(thiefLanes);

const authorize = d => {
  lifelines(d, lanes, heads);
  send(d, "browser", "app", 215, "GET /login", violet, 0.4);
  send(d, "app", "browser", 270, "302 redirect", green, 1.6, "state + code challenge");
  if (d.t > 2.6) d.box(290, 378, 215, 30, {...good, text: "saves state, verifier"});
  send(d, "browser", "auth", 330, "GET /authorize", violet, 3, "state, code_challenge");
  if (d.t > 4.6) d.box(480, 378, 140, 30, {text: "login+consent"});
};

const callback = d => {
  lifelines(d, lanes, heads);
  send(d, "auth", "browser", 230, "302 ?code=abc&state=xyz", green, 0.4);
  send(d, "browser", "app", 290, "GET /cb?code&state", violet, 2);
  if (d.t > 3.6) d.box(290, 345, 160, 34, {...good, text: "state matches"});
  if (d.t > 4.4) d.text("code: short lived, single use", 400, 402, idle);
};

const exchange = d => {
  lifelines(d, lanes, heads);
  send(d, "app", "auth", 225, "POST /token", violet, 0.4, "code + verifier");
  if (d.t > 2.4) d.box(480, 292, 210, 34, {...good, text: "hash(v) = challenge?"});
  send(d, "auth", "app", 350, "200 tokens", green, 3.4, "access + refresh");
  if (d.t > 4.8) d.text("browser sees no tokens. Scope: read events, 4 endpoints", 400, 402, idle);
};

const useToken = d => {
  lifelines(d, lanes, heads);
  send(d, "app", "api", 205, "GET /events", violet, 0.4, "Bearer access token");
  send(d, "api", "app", 255, "200 events", green, 1.9);
  if (d.t > 3.2) plate(d, "5 minutes later: access token expired", 400, 288, amber);
  send(d, "app", "auth", 322, "POST /token", violet, 4, "refresh_token");
  send(d, "auth", "app", 378, "200 new tokens", green, 5.2, "access + new refresh");
};

const stolen = d => {
  lifelines(d, thiefLanes, thiefHeads);
  plate(d, "code=abc leaked from a URL: history, logs, referrer", 400, 205, amber);
  if (d.t < 3.3) {
    sendStolen(d, "thief", "auth", 262, "POST /token", violet, 0.4, "code=abc, no verifier");
    if (d.t > 1.8) d.box(560, 312, 240, 34, {...bad, text: "no PKCE: nothing to check"});
    sendStolen(d, "auth", "thief", 366, "200 tokens", red, 2.2);
    if (d.t > 2.8) d.text("without PKCE: attacker gets tokens", 400, 402, red);
    return;
  }
  sendStolen(d, "thief", "auth", 262, "POST /token", violet, 3.4, "code=abc, wrong v");
  if (d.t > 4.6) d.box(560, 312, 240, 34, {...good, text: "hash(v) != challenge"});
  sendStolen(d, "auth", "thief", 366, "400 invalid_grant", green, 5.2);
  if (d.t > 5.8) d.text("with PKCE: the code alone is useless", 400, 402, green);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Tokens in a URL or in localStorage leak through history, logs, referrer or XSS.",
    "Without state and PKCE a forged or stolen redirect can be turned into a login.",
    "An access token is not proof of identity: use the OpenID Connect ID token."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "User", color: violet, metric: "types password"},
    app: {kind: "service", at: [400, 256], caption: "Calendar app", color: green, metric: "stores it"},
    api: {kind: "service", at: [650, 204], caption: "Calendar API", color: cyan, metric: "all endpoints"}
  },
  links: [["clients", "app"], ["app", "api"]],
  monitor: {title: "ENDPOINTS OPEN", rest: 4, max: 120, alarmAbove: 10},
  steps: [
    {
      seconds: 5,
      title: "Give the app your password",
      note: "The app stores it and can do anything you can, until you change it.",
      alarm: true,
      monitor: () => 120,
      nodes: () => ({app: {color: red}}),
      traffic: d => d.flow(full, [0.3], 4, {color: red, back: amber, label: "user:password", backLabel: "200"})
    },
    {
      seconds: 6.5,
      title: "Send the user to sign in",
      note: "The app redirects the browser to sign in, with a state and a challenge.",
      links: [],
      monitor: t => lerp(120, 0, ease(t / 1.5)),
      nodes: () => gone,
      traffic: authorize
    },
    {
      seconds: 5.5,
      title: "The code comes back",
      note: "A one-time code returns in the URL. The app checks that state matches.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: callback
    },
    {
      seconds: 6,
      title: "Swap code for tokens",
      note: "A direct call swaps code and verifier for tokens, away from the browser.",
      links: [],
      monitor: t => t < 4.2 ? 0 : 4,
      nodes: () => gone,
      traffic: exchange
    },
    {
      seconds: 7,
      title: "Call the API, then refresh",
      note: "Access tokens expire fast. A refresh token gets a new one and is rotated.",
      links: [],
      monitor: () => 4,
      nodes: () => gone,
      traffic: useToken
    },
    {
      seconds: 7,
      title: "Why PKCE matters",
      note: "A stolen code is enough to get tokens without PKCE. With PKCE it is rejected.",
      alarm: true,
      links: [],
      monitor: () => 4,
      nodes: () => gone,
      traffic: stolen
    }
  ]
});
