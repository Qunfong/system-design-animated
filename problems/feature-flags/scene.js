const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {client: {hidden: true}, app: {hidden: true}, flags: {hidden: true}};
const toApp = ["client", "app"];
const full = ["client", "app", "flags"];
const wired = [["client", "app"], ["app", "flags"]];

const rows = (d, title, list) => {
  d.text(title, 400, 165, idle);
  list.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 460, 38, {fill, stroke, text});
  });
};

const clamp = value => Math.min(1, Math.max(0, value));

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Old flags stay in code: every flag doubles the states to test.",
    "Two places reading one flag can disagree inside one request.",
    "If the flag service is down, the code needs a safe default."
  ]},
  nodes: {
    client: {kind: "clients", at: [150, 308], caption: "Users", color: violet, metric: "all users"},
    app: {kind: "service", at: [400, 256], caption: "Shop app", color: green, metric: "v1"},
    flags: {kind: "service", at: [650, 204], caption: "Flag service", color: cyan, metric: "checkout: off", hidden: true}
  },
  links: [["client", "app"]],
  monitor: {title: "ERRORS %", rest: 0, max: 20, alarmAbove: 5},
  steps: [
    {
      seconds: 6.5,
      title: "Deploy is release",
      note: "The new checkout goes live for every user the moment v2 is deployed.",
      monitor: t => lerp(0, 18, ease(clamp((t - 3.4) / 1.6))),
      nodes: t => ({
        flags: {hidden: true},
        app: t > 3.4 ? {color: red, metric: "v2 bug"} : {metric: t > 0.8 ? "v2 for all" : "v1"}
      }),
      traffic: d => {
        d.flow(toApp, [0.9], 2.2, {color: violet, back: green, label: "checkout", backLabel: "ok"});
        d.flow(toApp, [3.8], 2.2, {color: violet, back: red, label: "checkout", backLabel: "500"});
      }
    },
    {
      seconds: 5.5,
      title: "Ship it dark",
      note: "v2 is deployed but the flag is off. Users still get the old checkout.",
      links: wired,
      monitor: () => 0,
      nodes: () => ({app: {metric: "v2 + flag check"}, flags: {hidden: false, metric: "checkout: off"}}),
      traffic: d => d.flow(full, [0.4], 4.4, {color: violet, back: green, label: "user 9", backLabel: "old page"})
    },
    {
      seconds: 6.5,
      title: "Staff first",
      note: "Turn it on for staff only. No deploy is needed, just a config change.",
      links: wired,
      monitor: () => 0,
      nodes: () => ({app: {metric: "v2 + flag check"}, flags: {hidden: false, color: amber, metric: "on: staff"}}),
      traffic: d => {
        d.flow(full, [0.3], 2.8, {color: cyan, back: green, label: "staff 7", backLabel: "new page"});
        d.flow(full, [3.3], 2.8, {color: violet, back: green, label: "user 9", backLabel: "old page"});
      }
    },
    {
      seconds: 6,
      title: "Stable buckets",
      note: "A hash of the user id picks the bucket, so a user keeps the same side.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => rows(d, "rule: bucket < rollout percent means new", [
        [0.4, 215, "bucket = hash(userId) % 100", "#ffffff", violet],
        [1.6, 265, "user 41: bucket 41, rollout 10: old", "#ffffff", amber],
        [2.8, 325, "user 7: bucket 7, rollout 10: new", "#d9f7ea", green],
        [4.2, 375, "rollout 50: users 7 and 41 both new", "#d9f7ea", green]
      ])
    },
    {
      seconds: 6.5,
      title: "Kill switch",
      note: "A bug at 10% rollout: switch the flag off in seconds. No deploy, no rollback.",
      links: wired,
      monitor: t => t < 2.4 ? lerp(0, 8, ease(clamp(t / 2))) : lerp(8, 0, ease(clamp((t - 2.6) / 1.2))),
      nodes: t => ({
        app: t > 3.8 ? {metric: "v2 + flag check"} : {color: red, metric: "new page fails"},
        flags: t > 2.4 ? {hidden: false, color: green, metric: "rollout 0%"} : {hidden: false, color: amber, metric: "rollout 10%"}
      }),
      traffic: d => {
        d.flow(full, [0.2], 2.2, {color: cyan, back: red, label: "user 7", backLabel: "error"});
        d.hop(["flags", "app"], [2.5], 1.2, {color: amber, label: "off"});
        d.flow(full, [4], 2.2, {color: violet, back: green, label: "user 7", backLabel: "old page"});
      }
    },
    {
      seconds: 7,
      title: "The price of flags",
      note: "Every flag adds states to test. Remove it once the rollout is done.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => rows(d, "what flags cost", [
        [0.4, 215, "100% for months, flag still in code", "#ffffff", amber],
        [1.8, 265, "5 flags: 2^5 = 32 states to test", "#ffffff", amber],
        [3.2, 325, "page asks flag: new | API asks: old", "#ffe3e3", red],
        [4.8, 375, "flag service down: serve default off", "#d9f7ea", green]
      ])
    }
  ]
});
