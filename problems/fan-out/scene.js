const {violet, cyan, green, red, amber, idle} = Diagram.colors;
const {ease, lerp} = Diagram;

const gone = {author: {hidden: true}, reader: {hidden: true}, feed: {hidden: true}, posts: {hidden: true}, timelines: {hidden: true}};

const climb = (t, from, to, top) => Math.round(top * ease(Math.max(0, Math.min(1, (t - from) / to))));

const arrow = (d, x1, y1, x2, y2, color) => d.line(x1, y1, x2, y2, color, 2);

Diagram.run({
  kicker: "SYSTEM DESIGN",
  pace: 1,
  result: 5,
  route: true,
  risk: {items: [
    "One post by an account with millions of followers becomes millions of writes.",
    "Pushed timelines must be trimmed, and deletes and unfollows must reach them.",
    "The hybrid has two paths and a merge on every read, so test both."
  ]},
  nodes: {
    author: {kind: "clients", at: [110, 200], caption: "Author", color: violet, metric: "500 followers"},
    reader: {kind: "clients", at: [110, 310], caption: "Reader", color: violet, metric: "follows 500"},
    feed: {kind: "service", at: [380, 255], caption: "Feed service", color: green, metric: ""},
    posts: {kind: "database", at: [650, 160], caption: "Posts DB", color: cyan, metric: "posts by user"},
    timelines: {kind: "cache", at: [650, 322], caption: "Timelines", color: amber, metric: "", hidden: true}
  },
  links: [["author", "feed"], ["reader", "feed"], ["feed", "posts"]],
  monitor: {title: "STORE OPS PER EVENT", rest: 0, max: 1000, alarmAbove: 2000},
  steps: [
    {
      seconds: 6,
      title: "Pull on read",
      note: "To build a feed, ask the posts store for every account you follow.",
      links: [["reader", "feed"], ["feed", "posts"]],
      monitor: t => climb(t, 1.4, 2.4, 500),
      nodes: t => ({author: {hidden: true}, posts: {metric: t > 2.4 ? "500 lookups" : "posts by user"}}),
      traffic: d => {
        d.hop(["reader", "feed"], [0.3], 1.6, {color: violet, label: "open feed"});
        d.flow(["feed", "posts"], [1.4, 1.8, 2.2, 2.6], 1.8, {color: amber, back: green, label: "user posts", backLabel: "posts"});
      }
    },
    {
      seconds: 5,
      title: "Every open repeats it",
      note: "People read far more than they post, so this work repeats on every open.",
      alarm: true,
      links: [["reader", "feed"], ["feed", "posts"]],
      monitor: t => (t > 0.8 ? 500 : 0),
      nodes: () => ({author: {hidden: true}, reader: {color: amber, metric: "opens often"}, feed: {color: amber, metric: "merge, sort"}, posts: {color: red, metric: "500 lookups"}}),
      traffic: d => {
        d.flow(["reader", "feed", "posts"], [0.3, 2.2], 2.4, {color: amber, back: green, label: "open feed", backLabel: "500 posts"});
      }
    },
    {
      seconds: 6,
      title: "Push on write",
      note: "Each new post is copied into the timeline of every follower.",
      links: [["author", "feed"], ["feed", "posts"], ["feed", "timelines"]],
      monitor: t => climb(t, 1.8, 2.4, 500),
      nodes: t => ({reader: {hidden: true}, timelines: {hidden: false, metric: t > 3.6 ? "500 writes" : "list per user"}, posts: {metric: "1 write"}}),
      traffic: d => {
        d.hop(["author", "feed", "posts"], [0.3], 2.2, {color: violet, label: "new post"});
        d.hop(["feed", "timelines"], [1.8, 2.2, 2.6, 3.0], 1.6, {color: amber, label: "copy"});
      }
    },
    {
      seconds: 5,
      title: "Read is one lookup",
      note: "The feed is already built. One read returns it.",
      links: [["reader", "feed"], ["feed", "timelines"]],
      monitor: () => 1,
      nodes: () => ({author: {hidden: true}, posts: {hidden: true}, reader: {metric: "follows 500"}, timelines: {hidden: false, metric: "1 lookup"}}),
      traffic: d => d.flow(["reader", "feed", "timelines"], [0.4, 2.8], 2.4, {color: violet, back: green, label: "open feed", backLabel: "50 posts"})
    },
    {
      seconds: 7,
      title: "A celebrity posts",
      note: "One post means one write per follower. Millions of writes for one post.",
      alarm: true,
      links: [],
      monitor: t => climb(t, 1.5, 3, 1000),
      nodes: () => gone,
      traffic: d => {
        d.box(400, 165, 220, 38, {fill: "#ffffff", stroke: violet, text: "celebrity: 1 post"});
        [[120, "timeline 1"], [290, "timeline 2"], [460, "timeline 3"]].forEach(([x, text], i) => {
          if (d.t > 0.8 + i * 0.4) {
            arrow(d, 400, 184, x, 236, amber);
            d.box(x, 255, 140, 38, {fill: "#fff3d6", stroke: amber, text});
          }
        });
        if (d.t > 2.2) {
          arrow(d, 400, 184, 640, 236, amber);
          d.box(640, 255, 175, 38, {fill: "#fff3d6", stroke: amber, text: "...5M timelines"});
        }
        if (d.t > 3.0) d.text("5,000,000 writes for 1 post", 400, 330, red);
        if (d.t > 4.0) d.text("many go to followers who rarely open the feed", 400, 370, idle);
      }
    },
    {
      seconds: 7,
      title: "Hybrid: push and pull",
      note: "Push for normal accounts, pull celebrities at read time, then merge.",
      links: [],
      monitor: t => (t > 3.5 ? 12 : 0),
      nodes: () => gone,
      traffic: d => {
        if (d.t > 0.4) d.box(190, 175, 290, 38, {fill: "#fff3d6", stroke: amber, text: "pushed timeline: 40 posts"});
        if (d.t > 1.4) d.box(615, 175, 250, 38, {fill: "#e4f5fb", stroke: cyan, text: "celebrity posts: pulled"});
        if (d.t > 2.4) {
          arrow(d, 190, 194, 330, 241, amber);
          arrow(d, 615, 194, 470, 241, cyan);
          d.box(400, 260, 260, 38, {fill: "#ffffff", stroke: violet, text: "merge by time, top 20"});
        }
        if (d.t > 3.4) {
          arrow(d, 400, 279, 400, 311, green);
          d.box(400, 330, 260, 38, {fill: "#d9f7ea", stroke: green, text: "feed to the reader"});
        }
        if (d.t > 3.9) d.text("price: two paths, and a merge on every read", 400, 390, red);
      }
    }
  ]
});
