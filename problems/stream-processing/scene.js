const {violet, cyan, green, red, amber, idle} = Diagram.colors;

const gone = {log: {hidden: true}, job: {hidden: true}, board: {hidden: true}};
const toJob = ["log", "job"];
const toBoard = ["job", "board"];
const full = ["log", "job", "board"];

const rows = (d, items) => {
  items.forEach(([at, y, text, fill, stroke]) => {
    if (d.t > at) d.box(400, y, 640, 44, {fill, stroke, text});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 3,
  route: true,
  risk: {items: [
    "A long watermark delay gives complete counts but late results; a short one is fast but drops more.",
    "State per open window grows until the watermark passes it: set cleanup and lateness on purpose.",
    "Exactly once covers state and sinks only: replay needs an idempotent or transactional sink."
  ]},
  nodes: {
    log: {kind: "queue", at: [150, 308], caption: "Click log", color: violet, metric: "events"},
    job: {kind: "service", at: [400, 256], caption: "Counter job", color: green, metric: "by arrival time"},
    board: {kind: "database", at: [650, 204], caption: "Dashboard", color: cyan, metric: "no counts yet"}
  },
  links: [["log", "job"], ["job", "board"]],
  monitor: {title: "WRONG MINUTES", rest: 0, max: 2, alarmAbove: 0},
  steps: [
    {
      seconds: 5,
      title: "Count by arrival time",
      note: "Each click is counted in the minute it arrives. Clicks per minute, 12:00.",
      monitor: () => 0,
      nodes: t => ({board: {metric: t > 3 ? "12:00 = 2" : "no counts yet"}}),
      traffic: d => {
        d.hop(toJob, [0.3, 1.2], 1.8, {color: violet, label: "click 12:00:20"});
        d.hop(toBoard, [3], 1.6, {color: green, label: "12:00 = 2"});
      }
    },
    {
      seconds: 7,
      title: "A late click lands wrong",
      note: "A phone is offline, so a 12:00 click arrives at 12:01. It is counted in 12:01.",
      alarm: true,
      monitor: t => t > 3.8 ? 2 : t > 3.4 ? 1 : 0,
      nodes: t => ({
        job: {metric: t > 3.4 ? "late click: 12:01" : "by arrival time", color: t > 3.4 ? red : green},
        board: {metric: t > 3.6 ? "12:00 = 2, want 3" : "12:00 = 2", color: t > 3.6 ? red : cyan}
      }),
      traffic: d => {
        d.hop(toJob, [0.2], 3.2, {color: amber, label: "click 12:00:58"});
        if (d.t > 0.8 && d.t < 3.2) d.text("phone offline for a while", 270, 215, amber);
        d.hop(toBoard, [1.2], 1.6, {color: green, label: "12:00 = 2"});
        if (d.t > 3.6) d.text("12:00 already reported", 560, 165, red);
      }
    },
    {
      seconds: 6,
      title: "Window by event time",
      note: "Each click carries its own time. The window is chosen by that time, not arrival.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        d.text("arrival order, each event keeps its click time", 400, 150, idle);
        if (d.t > 0.4) d.box(230, 215, 280, 60, {fill: "#ffffff", stroke: violet, text: d.t > 3.4 ? "window 12:00 = 3" : "window 12:00 = 1"});
        if (d.t > 0.4) d.box(570, 215, 280, 60, {fill: "#ffffff", stroke: cyan, text: d.t > 2.2 ? "window 12:01 = 1" : "window 12:01 = 0"});
        if (d.t > 0.8) { d.box(150, 350, 150, 44, {fill: "#d9f7ea", stroke: green, text: "12:00:20"}); d.line(150, 328, 200, 245, green); }
        if (d.t > 1.8) { d.box(400, 350, 150, 44, {fill: "#d9f7ea", stroke: green, text: "12:01:05"}); d.line(400, 328, 540, 245, green); }
        if (d.t > 2.8) { d.box(650, 350, 150, 44, {fill: "#fff3cc", stroke: amber, text: "12:00:58"}); d.line(650, 328, 260, 245, amber); }
      }
    },
    {
      seconds: 7,
      title: "A watermark closes windows",
      note: "The watermark says no older event is expected. Later ones go to a side output.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => rows(d, [
        [0.3, 185, "watermark = newest event time - 10 s", "#ffffff", violet],
        [1.2, 240, "newest 12:01:12 -> watermark 12:01:02", "#ffffff", violet],
        [2.2, 295, "12:01:02 passed 12:01:00: window 12:00 emits 3", "#d9f7ea", green],
        [3.2, 350, "click 12:00:41 arrives now: side output, not lost", "#fff3cc", amber]
      ])
    },
    {
      seconds: 7,
      title: "Crash, restore, replay",
      note: "A checkpoint saves state and log position. After a crash the job resumes from it.",
      monitor: () => 0,
      nodes: t => ({
        log: {metric: t > 4 ? "replay from 41" : "offset 45"},
        job: t < 1.5 ? {metric: "checkpoint 41 saved", color: green}
          : t < 3.2 ? {metric: "crashed", color: red, shake: t < 2.4}
          : {metric: "state of 41 loaded", color: amber},
        board: {metric: t > 6 ? "12:00 = 3, once" : "12:00 = 3"}
      }),
      traffic: d => {
        if (d.t < 1.5) d.hop(toJob, [0.2], 1.2, {color: violet, label: "click 12:01:09"});
        if (d.t > 3.4) d.hop(toJob, [3.8], 1.8, {color: amber, label: "events 42-45"});
        if (d.t > 5.4) d.hop(toBoard, [5.4], 1.4, {color: green, label: "set 12:00 = 3"});
        if (d.t > 2.4 && d.t < 3.4) d.text("job restarts", 400, 165, red);
      }
    },
    {
      seconds: 7,
      title: "Latency, state, sinks",
      note: "Every choice has a bill: waiting time, state size, and what the sink does on replay.",
      links: [],
      monitor: t => t > 3.6 ? 1 : 0,
      alarm: true,
      nodes: () => gone,
      traffic: d => rows(d, [
        [0.3, 185, "delay 10 s: result 10 s late, a few late clicks missed", "#ffffff", violet],
        [1.2, 240, "delay 5 min: nearly complete, result 5 min late", "#ffffff", violet],
        [2.2, 295, "1M users x 2 open windows = 2M counters in state", "#fff3cc", amber],
        [3.2, 350, "sink adds +3 on replay: 12:00 = 6, want 3", "#ffe0e6", red]
      ])
    }
  ]
});
