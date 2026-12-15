const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {producers: {hidden: true}, queue: {hidden: true}, worker: {hidden: true}};
const direct = {queue: {hidden: true}};
const viaQueue = [["producers", "queue"], ["queue", "worker"]];
const fast = [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7];
const twice = {metric: "200 jobs/s"};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "Rejected work is lost unless producers retry, with backoff.",
    "A limit set too high only hides the problem: size it from the wait you accept.",
    "If the producer is a user request, the refusal reaches the user."
  ]},
  nodes: {
    producers: {kind: "clients", at: [150, 308], caption: "Producers", color: violet, metric: "80 jobs/s"},
    queue: {kind: "queue", at: [400, 256], caption: "Queue", color: green, metric: "wait 0 s", fill: 0.1},
    worker: {kind: "service", at: [650, 204], caption: "Worker", color: cyan, metric: "max 100 jobs/s"}
  },
  links: [["producers", "worker"]],
  monitor: {title: "QUEUE DEPTH", rest: 0, max: 10000, alarmAbove: 1000},
  steps: [
    {
      seconds: 3.5,
      title: "Jobs done on arrival",
      note: "80 jobs arrive per second and one worker can do 100.",
      nodes: () => direct,
      traffic: d => d.hop(["producers", "worker"], [0.2, 0.8, 1.4, 2], 1.2, {color: violet, label: "job"})
    },
    {
      seconds: 4.5,
      title: "Put a queue between",
      note: "A short burst waits in the queue instead of failing.",
      links: viaQueue,
      nodes: t => ({queue: {scale: lerp(0.3, 1, ease(t / 0.6)), fill: t < 2.5 ? ease(t / 2.5) * 0.6 : 0.6 * (1 - ease((t - 2.5) / 1.5))}}),
      traffic: d => {
        d.hop(["producers", "queue"], fast.slice(0, 6), 1, {color: violet});
        d.hop(["queue", "worker"], [1, 1.6, 2.2, 2.8, 3.4], 0.9, {color: cyan});
      }
    },
    {
      seconds: 5,
      title: "The queue only grows",
      note: "200 jobs per second in, 100 out: after 100 s, 10,000 jobs wait.",
      alarm: true,
      links: viaQueue,
      monitor: t => lerp(0, 10000, ease(t / 4)),
      nodes: t => ({producers: twice, queue: {fill: ease(t / 2), color: t > 2 ? red : amber, metric: `wait ${Math.round(100 * ease(t / 4))} s`, shake: t > 2.5}, worker: {color: amber, metric: "100 jobs/s"}}),
      traffic: d => {
        d.hop(["producers", "queue"], fast, 0.9, {color: red});
        d.hop(["queue", "worker"], [0.2, 1.2, 2.2, 3.2], 1, {color: amber});
      }
    },
    {
      seconds: 5,
      title: "Bound the queue",
      note: "Hold at most 500 jobs. When it is full, tell the producer to slow down.",
      links: viaQueue,
      monitor: t => lerp(10000, 500, ease(t / 1.2)),
      nodes: () => ({producers: twice, queue: {fill: 1, color: amber, metric: "max 500, wait 5 s"}, worker: {metric: "100 jobs/s"}}),
      traffic: d => {
        d.flow(["producers", "queue"], [0.4, 1.4, 2.4, 3.4], 1.4, {color: violet, back: red, label: "job", backLabel: "429"});
        d.hop(["queue", "worker"], [0.2, 1.2, 2.2, 3.2], 1, {color: cyan});
      }
    },
    {
      seconds: 5,
      title: "Producers slow down",
      note: "They retry later at the pace of the worker. That signal is backpressure.",
      links: viaQueue,
      monitor: t => lerp(500, 100, ease(t / 3)),
      nodes: t => ({producers: {metric: t < 2 ? "backing off" : "100 jobs/s"}, queue: {fill: lerp(1, 0.2, ease(t / 3)), metric: "wait 1 s"}, worker: {metric: "100 jobs/s"}}),
      traffic: d => {
        d.hop(["producers", "queue"], [0.3, 1.3, 2.3, 3.3], 1, {color: green, label: "job"});
        d.hop(["queue", "worker"], [0.2, 1.2, 2.2, 3.2], 1, {color: cyan});
      }
    }
  ]
});
