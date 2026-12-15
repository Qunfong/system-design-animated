const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {client: {hidden: true}, api: {hidden: true}, store: {hidden: true}};
const viaApi = [["client", "api"], ["api", "store"]];
const withDirect = [["client", "api"], ["api", "store"], ["client", "store"]];
const full = ["client", "api", "store"];
const direct = ["client", "store"];
const toApi = ["client", "api"];

const white = "#ffffff";
const okFill = "#d9f7ea";

const parts = (d, states) => {
  d.text("one file, five parts of 400 MB", 400, 165, idle);
  states.forEach(([name, from, fill, stroke], i) => {
    if (d.t > from) d.box(130 + i * 135, 215, 120, 40, {fill, stroke, text: name});
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 4,
  route: true,
  risk: {items: [
    "A presigned URL is a bearer credential: keep it narrow and short-lived.",
    "Do not trust the client's word that it finished: check size, checksum and type.",
    "Parts that are never completed still cost money until a lifecycle rule aborts them."
  ]},
  nodes: {
    client: {kind: "clients", at: [150, 300], caption: "Client", color: violet, metric: "video 2 GB"},
    api: {kind: "service", at: [400, 200], caption: "API server", color: green, metric: "idle"},
    store: {kind: "database", at: [650, 300], caption: "Object storage", color: cyan, metric: "0 GB stored"}
  },
  links: viaApi,
  monitor: {title: "WORKERS HELD", rest: 0, max: 4, alarmAbove: 2},
  steps: [
    {
      seconds: 5.5,
      title: "Upload through the API",
      note: "The 2 GB body passes the API, which holds a worker and a connection.",
      monitor: t => lerp(0, 4, ease(t / 1.5)),
      nodes: t => ({api: {metric: "4 workers held"}, store: {metric: t > 4.5 ? "1.1 GB stored" : "0 GB stored"}}),
      traffic: d => d.flow(full, [0.3], 5, {color: violet, label: "2 GB video", back: green, backLabel: "ok"})
    },
    {
      seconds: 5.5,
      title: "It fails at 99%",
      note: "One dropped connection and the whole file must go again.",
      alarm: true,
      monitor: () => 4,
      nodes: t => ({
        api: {metric: "4 workers held", color: t > 3 ? red : green},
        client: {metric: t > 3 ? "start again" : "99% sent"},
        store: {metric: t > 3 ? "0 GB kept" : "1.9 GB stored"}
      }),
      traffic: d => {
        d.hop(full, [0.2], 3.4, {color: violet, label: "2 GB video"});
        if (d.t > 3) {
          d.block("client", "api", red);
          d.text("connection lost", 275, 215, red);
        }
      }
    },
    {
      seconds: 5,
      title: "Ask for a presigned URL",
      note: "The API checks who you are, then signs a URL for one key, valid 15 minutes.",
      links: withDirect,
      monitor: t => lerp(4, 0, ease(t / 1.5)),
      nodes: () => ({api: {metric: "signs a URL"}, client: {metric: "no URL yet"}}),
      traffic: d => d.flow(toApi, [0.4], 3.6, {color: violet, label: "upload video?", back: green, backLabel: "PUT url, 15 min"})
    },
    {
      seconds: 5,
      title: "Upload straight to storage",
      note: "The bytes skip the API. It holds no worker and no connection.",
      links: withDirect,
      monitor: () => 0,
      nodes: t => ({api: {metric: "idle"}, client: {metric: "has the URL"}, store: {metric: t > 3.6 ? "2 GB stored" : "0 GB stored"}}),
      traffic: d => d.flow(direct, [0.3], 4.2, {color: violet, back: green, label: "PUT 2 GB + signature", backLabel: "200"})
    },
    {
      seconds: 6.5,
      title: "Chunks: retry and resume",
      note: "Parts go one by one. A failed part is sent again, the rest stay.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        parts(d, [
          ["part 1 ok", 0.4, okFill, green],
          ["part 2 ok", 1.1, okFill, green],
          [d.t > 3.2 ? "part 3 retry" : "part 3 fail", 1.8, d.t > 3.2 ? "#fff3d6" : "#fde0e0", d.t > 3.2 ? amber : red],
          ["part 4 ok", 2.6, okFill, green],
          ["part 5 ok", 3.3, okFill, green]
        ]);
        if (d.t > 1.8 && d.t < 3.2) d.text("part 3 failed: 400 MB lost, not 2 GB", 400, 285, red);
        if (d.t > 3.2) d.text("part 3 sent again, others kept", 400, 285, amber);
        if (d.t > 4.6) d.box(400, 350, 460, 38, {fill: okFill, stroke: green, text: "5 of 5 parts stored"});
      }
    },
    {
      seconds: 6.5,
      title: "Complete, verify, clean up",
      note: "Do not trust the client. Check the result, and abort parts nobody finishes.",
      links: [],
      monitor: () => 0,
      nodes: () => gone,
      traffic: d => {
        d.text("price and risk", 400, 165, idle);
        if (d.t > 0.4) d.box(400, 205, 460, 38, {fill: white, stroke: violet, text: "client: complete(list of parts)"});
        if (d.t > 1.8) d.box(400, 255, 460, 38, {fill: okFill, stroke: green, text: "API checks size, checksum, type"});
        if (d.t > 3.2) d.box(400, 315, 460, 38, {fill: "#fff3d6", stroke: amber, text: "abandoned parts still cost money"});
        if (d.t > 4.6) d.box(400, 370, 460, 38, {fill: white, stroke: amber, text: "lifecycle rule: abort after 7 days"});
      }
    }
  ]
});
