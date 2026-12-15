const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {vault: {hidden: true}, logs: {hidden: true}};
const direct = [["app", "db"]];
const withLogs = [["app", "db"], ["app", "logs"]];
const withVault = [["app", "vault"], ["vault", "db"], ["app", "db"]];

const timeline = (d, rows) => {
  d.text("password rotation, in order", 400, 150, idle);
  rows.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 470, 38, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "Rotation needs an overlap: both old and new must work until every client has switched.",
    "A secret in a log or an image layer stays there: rotate it, and do not rely on deleting it.",
    "The secrets manager is a critical dependency: keep leases long enough to ride out an outage."
  ]},
  nodes: {
    app: {kind: "service", at: [150, 300], caption: "App", color: green, metric: "pw in env file"},
    db: {kind: "database", at: [650, 300], caption: "Database", color: cyan, metric: "password pw1"},
    vault: {kind: "service", at: [400, 200], caption: "Secrets manager", color: violet, hidden: true},
    logs: {kind: "queue", at: [400, 200], caption: "Logs", color: amber, hidden: true}
  },
  links: direct,
  monitor: {title: "SECRET COPIES", rest: 1, max: 6, alarmAbove: 2},
  steps: [
    {
      seconds: 4.5,
      title: "Password in the repo",
      note: "One shared password: in git, in CI and in an env file on every host.",
      monitor: () => 5,
      nodes: () => gone,
      traffic: d => d.flow(direct[0], [0.4], 3.4, {color: violet, back: green, label: "login: pw1", backLabel: "ok"})
    },
    {
      seconds: 5,
      title: "It leaks into a log",
      note: "A debug line prints the connection string. Logs are copied and kept for months.",
      alarm: true,
      monitor: () => 6,
      links: withLogs,
      nodes: t => ({
        vault: {hidden: true},
        logs: {hidden: false, metric: t > 2.6 ? "pw1 in 90 days of logs" : "debug line"},
        app: {color: t > 2.6 ? amber : green}
      }),
      traffic: d => {
        d.hop(["app", "logs"], [0.4], 2.4, {color: amber, label: "url with pw1"});
        if (d.t > 3) d.text("anyone with log access has it", 400, 150, red);
      }
    },
    {
      seconds: 6,
      title: "Rotation breaks logins",
      note: "The password is changed in the database, but the apps still send the old one.",
      alarm: true,
      monitor: () => 6,
      nodes: t => ({
        vault: {hidden: true},
        logs: {hidden: true},
        db: {metric: t > 1.2 ? "password pw2" : "password pw1", color: t > 4 ? red : cyan},
        app: {metric: "pw in env file", color: t > 4 ? red : green}
      }),
      traffic: d => {
        if (d.t > 1.2) d.text("new password set", 400, 165, amber);
        d.hop(["app", "db"], [2.4], 1.8, {color: violet, label: "login: pw1"});
        if (d.t > 3.4) {
          d.block("app", "db", red);
          d.text("login failed: outage until redeploy", 400, 255, red);
        }
      }
    },
    {
      seconds: 6,
      title: "A vault hands it out",
      note: "The app asks at runtime. It gets its own short-lived login, and the call is audited.",
      monitor: () => 1,
      links: withVault,
      nodes: t => ({
        vault: {hidden: false, metric: "access rules + audit"},
        logs: {hidden: true},
        app: {metric: t > 2.6 ? "login u-7f, 1 h" : "no password stored"},
        db: {metric: t > 1.8 ? "user u-7f, ttl 1 h" : "no shared password"}
      }),
      traffic: d => {
        d.flow(["app", "vault"], [0.3], 2.4, {color: violet, back: green, label: "who am I?", backLabel: "u-7f, 1 h"});
        d.flow(["app", "db"], [3.3], 2.4, {color: violet, back: green, label: "login: u-7f", backLabel: "ok"});
      }
    },
    {
      seconds: 7,
      title: "Rotate with an overlap",
      note: "Both old and new work for a while. Clients switch, then the old one is removed.",
      links: [],
      monitor: () => 1,
      nodes: () => ({...gone, app: {hidden: true}, db: {hidden: true}}),
      traffic: d => timeline(d, [
        [0.4, 195, "1 db accepts pw1 and pw2", "#ffffff", violet],
        [2, 245, "2 apps fetch pw2 when they renew", "#ffffff", violet],
        [3.6, 295, "3 nobody sends pw1 any more", "#d9f7ea", green],
        [5.2, 345, "4 remove pw1: the leaked copy is dead", "#d9f7ea", green]
      ])
    },
    {
      seconds: 6.5,
      title: "The vault must stay up",
      note: "Now every start and renewal depends on it. Plan for it to be unreachable.",
      alarm: true,
      monitor: () => 1,
      links: withVault,
      nodes: t => ({
        vault: {hidden: false, color: red, metric: "unreachable"},
        logs: {hidden: true},
        app: {metric: t > 3 ? "lease ends in 5 min" : "lease ends in 40 min"},
        db: {metric: "user u-7f, ttl 1 h"}
      }),
      traffic: d => {
        d.flow(["app", "db"], [0.3], 2.4, {color: violet, back: green, label: "login: u-7f", backLabel: "ok"});
        d.hop(["app", "vault"], [2.6], 1.6, {color: amber, label: "renew lease"});
        if (d.t > 3.4) {
          d.block("app", "vault", red);
          d.text("no renewal: logins stop when the lease ends", 400, 150, red);
        }
      }
    }
  ]
});
