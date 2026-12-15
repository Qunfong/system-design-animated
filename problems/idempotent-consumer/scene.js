const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {queue: {hidden: true}, consumer: {hidden: true}, ledger: {hidden: true}, inbox: {hidden: true}};
const toConsumer = ["queue", "consumer"];
const full = ["queue", "consumer", "ledger"];
const withInbox = [["queue", "consumer"], ["consumer", "ledger"], ["consumer", "inbox"]];
const white = "#ffffff";
const okFill = "#d9f7ea";

const rows = (d, title, list) => {
  d.text(title, 400, 165, idle);
  list.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 500, 38, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Keep inbox rows longer than the longest redelivery, or an old duplicate gets through.",
    "Write the inbox row and the business change in one transaction, never apart.",
    "The id must be the same on every retry of one business action."
  ]},
  nodes: {
    queue: {kind: "queue", at: [150, 308], caption: "Queue", color: violet, metric: "at least once", fill: 0.3},
    consumer: {kind: "service", at: [400, 256], caption: "Consumer", color: green, metric: "no memory"},
    ledger: {kind: "database", at: [650, 176], caption: "Ledger", color: cyan, metric: "0 charges"},
    inbox: {kind: "database", at: [650, 345], caption: "Inbox", color: amber, hidden: true}
  },
  links: [["queue", "consumer"], ["consumer", "ledger"]],
  monitor: {title: "DOUBLE CHARGES", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 4,
      title: "One message, one charge",
      note: "Message m-17 arrives, the consumer charges once and acknowledges.",
      nodes: t => ({ledger: t > 2.2 ? {metric: "1 charge"} : {}}),
      traffic: d => d.flow(full, [0.3], 3.2, {color: violet, back: green, label: "m-17: charge", backLabel: "ack"})
    },
    {
      seconds: 6,
      title: "The ack gets lost",
      note: "The charge is made, the ack times out, and the queue sends m-17 again.",
      alarm: true,
      monitor: t => t > 4.4 ? 1 : 0,
      nodes: t => ({ledger: {color: t > 4.4 ? red : amber, metric: t > 4.4 ? "2 charges" : "1 charge"}}),
      traffic: d => {
        d.hop(full, [0.3], 1.6, {color: violet, label: "m-17: charge"});
        if (d.t > 2 && d.t < 3.2) {
          d.block("consumer", "queue", red);
          d.text("ack lost", 275, 215, red);
        }
        d.flow(full, [3.2], 2.6, {color: amber, back: green, label: "m-17 again", backLabel: "ack"});
      }
    },
    {
      seconds: 5,
      title: "Record the message id",
      note: "The consumer keeps an inbox: m-17 is written together with the charge.",
      links: withInbox,
      monitor: () => 0,
      nodes: t => ({
        inbox: {hidden: false, metric: t > 2.6 ? "m-17" : "empty"},
        consumer: {metric: "checks inbox"},
        ledger: {metric: t > 2.6 ? "1 charge" : "0 charges"}
      }),
      traffic: d => {
        d.flow(full, [0.4], 3.8, {color: violet, back: green, label: "m-17: charge", backLabel: "ack"});
        d.hop(["consumer", "inbox"], [1.6], 1.6, {color: amber, label: "m-17"});
      }
    },
    {
      seconds: 6,
      title: "The duplicate is skipped",
      note: "m-17 is in the inbox. No new charge, but the consumer still acks.",
      links: withInbox,
      monitor: () => 0,
      nodes: t => ({
        inbox: {hidden: false, metric: "m-17"},
        consumer: t > 2.4 ? {color: amber, metric: "m-17 known"} : {metric: "checks inbox"},
        ledger: {metric: "1 charge"}
      }),
      traffic: d => {
        d.flow(toConsumer, [0.6, 3.2], 2.4, {color: amber, back: green, label: "m-17 again", backLabel: "ack"});
        if (d.t > 1.8) {
          d.block("consumer", "ledger", red);
          d.text("never reaches the ledger", 525, 165, red);
        }
      }
    },
    {
      seconds: 6.5,
      title: "One transaction",
      note: "A unique key on the id makes the second insert fail, so nothing else runs.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => rows(d, "database transaction", [
        [0.4, 215, "BEGIN, insert inbox m-17 (unique)", white, violet],
        [1.6, 265, "update balance -10, COMMIT", okFill, green],
        [3.2, 325, "m-17 again: insert fails, ROLLBACK", white, red],
        [4.8, 375, "ack the message, no charge", okFill, green]
      ])
    },
    {
      seconds: 6.5,
      title: "The price of the inbox",
      note: "Each message adds a row. Rows must outlive the longest redelivery.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => rows(d, "inbox cost", [
        [0.4, 215, "one extra row and write per message", white, amber],
        [1.8, 265, "purge rows older than the retention", okFill, green],
        [3.2, 325, "retention 1 d, redelivery after 3 d", white, red],
        [4.8, 375, "m-17 comes back: charged twice", "#ffe1e1", red]
      ])
    }
  ]
});
