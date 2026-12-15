const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {clients: {hidden: true}, proxy: {hidden: true}, app: {hidden: true}};
const direct = [["clients", "app"]];
const behind = [["clients", "proxy"], ["proxy", "app"]];
const through = ["clients", "proxy", "app"];
const edge = ["clients", "proxy"];
const noProxy = {proxy: {hidden: true}};

const workers = (d, busy, color, fill, title) => {
  d.text(title, 400, 165, idle);
  for (let i = 0; i < 20; i++) d.box(229 + (i % 10) * 38, 205 + Math.floor(i / 10) * 40, 32, 34, {
    fill: i < busy ? fill : "#ffffff",
    stroke: i < busy ? color : "#e3e6f1"
  });
};

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 2,
  route: true,
  risk: {items: [
    "The app now sees the proxy's IP: read the forwarded header instead.",
    "Trust that header only from your proxy, since any client can send one.",
    "The proxy is a single point of failure unless you run at least two."
  ]},
  nodes: {
    clients: {kind: "clients", at: [150, 308], caption: "Clients", color: violet, metric: "some on slow mobile"},
    proxy: {kind: "service", at: [400, 256], caption: "Reverse proxy", color: green, metric: "TLS + static files"},
    app: {kind: "service", at: [650, 204], caption: "App server", color: cyan, metric: "20 workers"}
  },
  links: direct,
  monitor: {title: "BUSY WORKERS", rest: 3, max: 20, alarmAbove: 15},
  steps: [
    {
      seconds: 4.5,
      title: "The app does it all",
      note: "It handles encryption, sends images and runs your code.",
      nodes: () => noProxy,
      traffic: d => {
        d.flow(["clients", "app"], [0.2], 2, {color: violet, back: green, label: "logo.png"});
        d.flow(["clients", "app"], [1.4], 2.4, {color: violet, back: green, label: "/cart"});
      }
    },
    {
      seconds: 5,
      title: "Slow clients hold workers",
      note: "A worker stays busy while a phone sends its upload byte by byte.",
      alarm: true,
      links: [],
      monitor: t => lerp(3, 20, ease(t / 3.5)),
      nodes: () => gone,
      traffic: d => workers(d, Math.min(20, Math.floor(3 + d.t * 5)), red, "#fde3e8", "app workers, one per connection")
    },
    {
      seconds: 6,
      title: "Put a proxy in front",
      note: "Encryption ends at the proxy, which also serves files by itself.",
      links: behind,
      monitor: t => lerp(20, 4, ease(t / 1.5)),
      nodes: t => ({proxy: {scale: lerp(0.3, 1, ease(t / 0.6))}}),
      traffic: d => {
        d.flow(edge, [0.8, 1.6], 1.6, {color: violet, back: green, label: "logo.png"});
        d.flow(through, [2.6], 3, {color: violet, back: green, label: "/cart"});
      }
    },
    {
      seconds: 6,
      title: "It buffers the slow part",
      note: "The proxy collects the whole request, then hands it over at once.",
      links: [],
      monitor: () => 4,
      nodes: () => gone,
      traffic: d => {
        const received = Math.min(8, Math.floor(d.t * 2));
        d.text("slow upload from a phone", 400, 165, violet);
        for (let i = 0; i < 8; i++) d.box(253 + i * 42, 205, 36, 34, {fill: i < received ? "#ebe8ff" : "#ffffff", stroke: i < received ? violet : "#e3e6f1"});
        d.box(400, 275, 380, 40, {stroke: green, text: received < 8 ? "proxy is buffering" : "complete: forward to the app"});
        d.box(400, 345, 380, 40, {fill: received < 8 ? "#ffffff" : "#d9f7ea", stroke: cyan, text: received < 8 ? "app worker: free" : "app worker: busy for 5 ms"});
      }
    },
    {
      seconds: 5,
      title: "Who is calling?",
      note: "Every request now arrives from the proxy's address.",
      alarm: true,
      links: behind,
      monitor: () => 4,
      nodes: () => ({app: {color: amber, metric: "sees 10.0.0.5"}, proxy: {metric: "10.0.0.5"}, clients: {metric: "81.2.4.9"}}),
      traffic: d => d.flow(through, [0.4, 2.2], 2.6, {color: violet, back: green, label: "from?"})
    }
  ]
});
