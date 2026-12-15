const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const full = ["client", "service", "database"];
const base = [["client", "service"], ["service", "database"]];
const noAttacker = {attacker: {hidden: true}};
const gone = {client: {hidden: true}, service: {hidden: true}, database: {hidden: true}, attacker: {hidden: true}};

const record = (d, rows) => {
  d.text("one row in the users table", 400, 165, idle);
  rows.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 460, 38, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Each login now costs about 100 ms of CPU and memory: raise the cost over time, and limit login attempts.",
    "bcrypt only reads the first 72 bytes of a password, so long passwords are cut.",
    "A hash cannot stop reused passwords: add rate limits, a breached-password check and MFA."
  ]},
  nodes: {
    client: {kind: "clients", at: [150, 308], caption: "User", color: violet, metric: "alice"},
    service: {kind: "service", at: [400, 256], caption: "Login API", color: green, metric: "checks password"},
    database: {kind: "database", at: [650, 204], caption: "Users table", color: cyan, metric: "plain text"},
    attacker: {kind: "clients", at: [150, 180], caption: "Attacker", color: red, metric: "has the dump"}
  },
  links: base,
  monitor: {title: "READABLE PASSWORDS", rest: 0, max: 100, alarmAbove: 0},
  steps: [
    {
      seconds: 4,
      title: "Plain text passwords",
      note: "The users table holds each password exactly as typed.",
      nodes: () => noAttacker,
      traffic: d => d.flow(full, [0.3], 3.2, {color: violet, back: green, label: "alice + hunter2", backLabel: "ok"})
    },
    {
      seconds: 5.5,
      title: "A dump leaks",
      note: "A SQL injection or a lost backup gives the attacker every row.",
      alarm: true,
      links: [["database", "attacker"], ...base],
      monitor: t => t > 2.6 ? 100 : 0,
      nodes: t => ({
        database: {color: t > 2 ? red : cyan, metric: "plain text"},
        attacker: {metric: t > 2.6 ? "reads all" : "has the dump"}
      }),
      traffic: d => d.hop(["database", "attacker"], [0.4], 2.4, {color: red, label: "users table"})
    },
    {
      seconds: 6,
      title: "A fast hash falls in hours",
      note: "Unsalted SHA-256 is built for speed: GPUs test billions of guesses a second.",
      alarm: true,
      links: [["database", "attacker"], ...base],
      monitor: t => 100 - Math.min(t, 4) * 5,
      nodes: t => ({
        database: {color: amber, metric: "sha-256"},
        attacker: {metric: t > 3 ? "most cracked" : "billions/s"}
      }),
      traffic: d => {
        d.text("sha256(guess) == stored hash ?", 400, 380, amber);
        d.hop(["database", "attacker"], [0.3], 2, {color: amber, label: "hashes"});
      }
    },
    {
      seconds: 6.5,
      title: "Slow, salted hash",
      note: "A random salt per user, and a cost that makes one guess take about 100 ms.",
      links: [["database", "attacker"], ...base],
      monitor: () => 0,
      nodes: t => ({
        service: {metric: "argon2id"},
        database: {color: green, metric: "salt + hash"},
        attacker: {metric: t > 3 ? "1 guess = 100 ms" : "has the dump"}
      }),
      traffic: d => {
        d.flow(full, [0.3], 3, {color: violet, back: green, label: "alice + pw", backLabel: "ok"});
        if (d.t > 3.4) {
          d.block("database", "attacker", red);
          d.text("each guess: 100 ms, 64 MB", 400, 380, green);
        }
      }
    },
    {
      seconds: 6,
      title: "One stored record",
      note: "The salt is not secret but unique. The cost is stored inside the record.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => record(d, [
        [0.5, 215, "salt: 16 random bytes, per user", "#ffffff", violet],
        [2, 265, "hash = argon2id(pw, salt, cost)", "#d9f7ea", green],
        [3.5, 315, "stored: cost + salt + hash", "#ffffff", cyan],
        [4.8, 365, "next login: weak cost, so rehash", "#d9f7ea", green]
      ])
    },
    {
      seconds: 6.5,
      title: "Stuffing, and the price",
      note: "Reused passwords still log in. Each check costs real CPU, so limit tries.",
      links: [["attacker", "service"], ...base],
      monitor: () => 0,
      nodes: t => ({
        service: {color: t > 3.4 ? amber : green, metric: "100 ms CPU / login"},
        database: {color: green, metric: "salt + hash"},
        attacker: {metric: "reused pw list"}
      }),
      traffic: d => {
        d.flow(["attacker", "service"], [0.4], 2.4, {color: amber, back: green, label: "alice + reused pw", backLabel: "ok"});
        if (d.t > 3.4) {
          d.block("attacker", "service", red);
          d.text("rate limit + breached list + MFA", 400, 380, red);
        }
      }
    }
  ]
});
