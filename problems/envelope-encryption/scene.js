const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const noKms = {kms: {hidden: true}};
const toDb = ["app", "db"];
const toKms = ["app", "kms"];
const noNodes = {app: {hidden: true}, db: {hidden: true}, kms: {hidden: true}};

const envelope = d => {
  d.text("one record, one data key (DEK)", 400, 165, idle);
  const rows = [
    [0.4, 150, 215, 130, "plain record", "#ffffff", violet],
    [1.2, 400, 215, 170, "encrypt with DEK", "#ffffff", amber],
    [2, 650, 215, 130, "ciphertext", "#d9f7ea", green],
    [3, 400, 290, 220, "KEK in KMS wraps DEK", "#e3f3fb", cyan],
    [4, 650, 290, 130, "wrapped DEK", "#d9f7ea", green],
    [5.2, 400, 375, 290, "rotate KEK: rewrap DEKs only", "#ffffff", amber]
  ];
  rows.forEach(([at, x, y, w, text, fill, stroke]) => {
    if (d.t > at) d.box(x, y, w, 38, {fill, stroke, text});
  });
  if (d.t > 1.2) d.line(215, 215, 315, 215, amber);
  if (d.t > 2) d.line(485, 215, 585, 215, amber);
  if (d.t > 3) d.line(400, 234, 400, 271, cyan);
  if (d.t > 4) {
    d.line(510, 290, 585, 290, green);
    d.line(650, 234, 650, 271, green);
  }
  if (d.t > 5.2) d.line(400, 309, 400, 356, amber);
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Every read needs an unwrap call: cache DEKs briefly or the KMS becomes the limit.",
    "If the KEK is lost or deleted, every wrapped DEK and all data is gone for good.",
    "Encrypted fields cannot be indexed or searched, and a repeated nonce breaks GCM."
  ]},
  nodes: {
    app: {kind: "service", at: [150, 308], caption: "App", color: green, metric: "reads and writes"},
    db: {kind: "database", at: [400, 256], caption: "Database", color: cyan, metric: "1 master key"},
    kms: {kind: "service", at: [650, 204], caption: "KMS", color: violet, metric: "holds the KEK"}
  },
  links: [["app", "db"], ["app", "kms"]],
  monitor: {title: "READABLE DATA", rest: 0, max: 1, alarmAbove: 0},
  steps: [
    {
      seconds: 4.5,
      title: "One master key",
      note: "The disk is encrypted, and the key sits on the same host.",
      links: [toDb],
      nodes: () => noKms,
      traffic: d => {
        d.flow(toDb, [0.3], 3, {color: violet, back: green, label: "save order", backLabel: "ok"});
        d.text("key file next to the data", 400, 165, idle);
      }
    },
    {
      seconds: 6,
      title: "Backup and key leak",
      note: "A stolen backup plus the key next to it opens everything.",
      alarm: true,
      links: [toDb],
      monitor: t => t > 3.2 ? 1 : 0,
      nodes: t => ({...noKms, db: {color: t > 3.2 ? red : amber, metric: t > 3.2 ? "all readable" : "backup stolen"}}),
      traffic: d => {
        d.hop(["db", "app"], [0.4], 2.4, {color: red, label: "backup + key"});
        if (d.t > 3.2) d.text("one key, so all tenants exposed", 400, 165, red);
      }
    },
    {
      seconds: 5.5,
      title: "Rotation rewrites it all",
      note: "A new master key means reading and rewriting every byte.",
      links: [toDb],
      monitor: () => 0,
      nodes: t => ({...noKms, db: {color: amber, metric: t > 2.5 ? "40 TB to rewrite" : "10 TB to rewrite"}}),
      traffic: d => d.flow(toDb, [0.3, 1.5, 2.7, 3.9], 1.8, {color: amber, back: amber, label: "re-encrypt", backLabel: "block"})
    },
    {
      seconds: 6.5,
      title: "Add a KMS and DEKs",
      note: "A small data key encrypts the data. The KMS holds the key that wraps it.",
      links: [toDb, toKms],
      monitor: () => 0,
      nodes: t => ({
        app: {metric: t > 1.6 ? "has DEK for now" : "needs DEK"},
        db: {metric: "data + wrapped DEK"},
        kms: {metric: "holds the KEK"}
      }),
      traffic: d => {
        d.flow(toKms, [0.4], 2.4, {color: violet, back: green, label: "unwrap DEK", backLabel: "DEK"});
        d.flow(toDb, [3], 3, {color: violet, back: green, label: "read order", backLabel: "plain order"});
      }
    },
    {
      seconds: 7,
      title: "Zoom: the envelope",
      note: "The KEK only wraps small keys, so rotating it never touches the data.",
      links: [],
      monitor: () => 0,
      nodes: () => noNodes,
      traffic: envelope
    },
    {
      seconds: 6.5,
      title: "The price",
      note: "Every read needs the KMS. Lose the KEK and you lose the data.",
      links: [toDb, toKms],
      monitor: () => 0,
      nodes: t => ({
        app: {metric: "one unwrap per read"},
        db: {metric: "40 TB untouched"},
        kms: {color: t > 3.2 ? red : violet, metric: t > 3.2 ? "unreachable" : "audited calls"}
      }),
      traffic: d => {
        d.flow(toKms, [0.4], 2.2, {color: violet, back: green, label: "unwrap DEK", backLabel: "DEK"});
        if (d.t > 3.2) {
          d.block("app", "kms", red);
          d.text("no unwrap, no reads", 400, 165, red);
        }
      }
    }
  ]
});
