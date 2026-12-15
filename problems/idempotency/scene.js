const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {client: {hidden: true}, payments: {hidden: true}, ledger: {hidden: true}};
const toService = ["client", "payments"];
const toLedger = ["payments", "ledger"];
const full = ["client", "payments", "ledger"];

const keys = (d, rows) => {
  d.text("idempotency keys, unique", 400, 165, idle);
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
    "Two requests with one key can arrive together: a unique index decides.",
    "Save the key and do the work in one transaction, or a crash splits them.",
    "A repeat with the same key must get the stored answer, not a new charge."
  ]},
  nodes: {
    client: {kind: "clients", at: [150, 308], caption: "Client", color: violet, metric: "order 42"},
    payments: {kind: "service", at: [400, 256], caption: "Payments", color: green, metric: "no memory"},
    ledger: {kind: "database", at: [650, 204], caption: "Ledger", color: cyan, metric: "0 charges"}
  },
  links: [["client", "payments"], ["payments", "ledger"]],
  monitor: {title: "DOUBLE CHARGES", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 4,
      title: "Pay once",
      note: "One request, one charge, one answer.",
      nodes: t => ({ledger: t > 2 ? {metric: "1 charge"} : {}}),
      traffic: d => d.flow(full, [0.3], 3.2, {color: violet, back: green, label: "pay €10", backLabel: "ok"})
    },
    {
      seconds: 6,
      title: "The answer gets lost",
      note: "The charge is made, but the client sees a timeout and tries again.",
      alarm: true,
      monitor: t => t > 4.4 ? 1 : 0,
      nodes: t => ({ledger: {color: t > 4.4 ? red : amber, metric: t > 4.4 ? "2 charges" : "1 charge"}}),
      traffic: d => {
        d.hop(full, [0.3], 1.6, {color: violet, label: "pay €10"});
        if (d.t > 2 && d.t < 3.2) {
          d.block("client", "payments", red);
          d.text("answer lost", 275, 215, red);
        }
        d.flow(full, [3.2], 2.6, {color: amber, back: green, label: "pay €10", backLabel: "ok"});
      }
    },
    {
      seconds: 4.5,
      title: "Send a key with it",
      note: "The client names this payment payment-A, on every attempt.",
      monitor: () => 0,
      nodes: t => ({payments: {metric: "stores keys"}, client: {metric: "key payment-A"}, ledger: {metric: t > 2.4 ? "1 charge" : "0 charges"}}),
      traffic: d => d.flow(full, [0.4], 3.8, {color: violet, back: green, label: "payment-A: €10", backLabel: "ok"})
    },
    {
      seconds: 6,
      title: "Same key again",
      note: "payment-A is already done, so the stored result comes back. No new charge.",
      monitor: () => 0,
      nodes: t => ({payments: t > 2.4 ? {color: amber, metric: "payment-A known"} : {metric: "key payment-A"}, client: {metric: "key payment-A"}, ledger: {metric: "1 charge"}}),
      traffic: d => {
        d.flow(toService, [0.6, 3.2], 2.4, {color: amber, back: green, label: "payment-A again", backLabel: "same answer"});
        if (d.t > 1.8) {
          d.block("payments", "ledger", red);
          d.text("never reaches the ledger", 525, 165, red);
        }
      }
    },
    {
      seconds: 6,
      title: "The key table",
      note: "The key is unique and saved in the same transaction as the charge.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => keys(d, [
        [0.5, 215, "payment-A: unknown, so charge", "#ffffff", violet],
        [2, 265, "payment-A | charged €10", "#d9f7ea", green],
        [3.5, 325, "payment-A again: key exists", "#ffffff", amber],
        [4.8, 375, "same answer again, no charge", "#d9f7ea", green]
      ])
    }
  ]
});
