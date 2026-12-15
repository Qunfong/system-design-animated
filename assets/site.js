(() => {
  const KINDS = [
    {id: "basics", kind: "basics", title: "Basics", intro: "Numbers and laws behind every design decision."},
    {id: "blocks", kind: "block", title: "Building blocks", intro: "Components and algorithms you choose and combine."},
    {id: "problems", kind: "problem", title: "Problems and fixes", intro: "A production failure, its fix, and what the fix costs."},
    {id: "tradeoffs", kind: "tradeoff", title: "Trade-offs", intro: "Two good options, and how to choose."}
  ];
  const LEVELS = ["Foundations", "Practitioner", "Senior"];
  const GROUP_LIMIT = 6;
  const seenKey = "seen";

  const items = [
    ...SITE.topics.map(topic => ({...topic, folder: "problems"})),
    ...SITE.tradeoffs.map(tradeoff => ({...tradeoff, folder: "tradeoffs", symptom: tradeoff.question}))
  ].filter(item => item.done);

  const state = {level: 0, area: "", expanded: new Set()};

  function element(tag, parent, className, text) {
    const created = document.createElement(tag);
    if (className) created.className = className;
    if (text) created.textContent = text;
    parent.append(created);
    return created;
  }

  const seen = () => new Set(JSON.parse(localStorage.getItem(seenKey) ?? "[]"));

  function markSeen(name) {
    if (!name.querySelector(".seen")) element("span", name, "seen", "seen");
  }

  function pips(parent, level) {
    const badge = element("span", parent, "level");
    badge.title = `Level ${level}: ${LEVELS[level - 1]}`;
    for (let i = 1; i <= 3; i++) element("i", badge, i <= level ? "on" : "");
  }

  function tile(list, item, open) {
    const link = element("a", element("li", list, "tile"));
    link.href = `${item.folder}/${item.slug}/index.html`;
    const shot = element("span", link, "shot");
    const image = element("img", shot);
    Object.assign(image, {src: `${item.folder}/${item.slug}/still.png`, alt: "", width: 1600, height: 584, loading: "lazy"});
    pips(shot, item.level);
    const name = element("strong", link, "", item.title);
    element("span", link, "symptom", item.symptom);
    element("span", link, "trap", `⚡ ${item.trap[0].toUpperCase()}${item.trap.slice(1)}`);
    if (seen().has(item.slug)) markSeen(name);
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      localStorage.setItem(seenKey, JSON.stringify([...seen().add(item.slug)]));
      markSeen(name);
      open(link.href);
    });
    return link.parentElement;
  }

  function viewer() {
    const dialog = element("dialog", document.body, "viewer");
    const bar = element("header", dialog);
    const full = element("button", bar, "", "Open as page");
    const close = element("button", bar, "", "Close");
    const frame = element("iframe", dialog);
    frame.title = "Animation";
    close.addEventListener("click", () => dialog.close());
    full.addEventListener("click", () => location.assign(frame.src.replace("?embed", "")));
    dialog.addEventListener("close", () => frame.removeAttribute("src"));
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
    return href => {
      frame.src = `${href}?embed`;
      dialog.showModal();
    };
  }

  const ofKind = kind => items.filter(item => item.kind === kind.kind);

  function home(view) {
    const doors = element("ul", view, "doors");
    KINDS.forEach(kind => {
      const group = ofKind(kind);
      if (!group.length) return;
      const link = element("a", element("li", doors, "door"));
      link.href = `#${kind.id}`;
      const picture = group[Math.floor(group.length / 2)];
      const image = element("img", element("span", link, "shot"));
      Object.assign(image, {src: `${picture.folder}/${picture.slug}/still.png`, alt: "", width: 1600, height: 584});
      element("strong", link, "", kind.title);
      element("span", link, "symptom", kind.intro);
      const done = group.filter(item => seen().has(item.slug)).length;
      element("span", link, "count", `${group.length} pages, ${done} seen`);
    });
    const legend = element("p", view, "legend", "Levels are a hint, nothing is locked: ");
    LEVELS.forEach((name, index) => {
      pips(legend, index + 1);
      legend.append(` ${name}  `);
    });
  }

  function chips(parent, label, options, current, choose) {
    const row = element("div", parent, "chips");
    row.setAttribute("aria-label", label);
    options.forEach(([value, text]) => {
      const chip = element("button", row, value === current ? "on" : "", text);
      chip.setAttribute("aria-pressed", value === current);
      chip.addEventListener("click", () => choose(value));
    });
  }

  function section(view, kind, open, redraw) {
    element("h2", view, "", kind.title);
    element("p", view, "intro", kind.intro);
    const group = ofKind(kind);
    const filters = element("div", view, "filters");
    chips(filters, "Level", [[0, "All levels"], ...LEVELS.map((name, index) => [index + 1, `${index + 1} ${name}`])], state.level, value => {
      state.level = value;
      redraw();
    });
    const areas = SITE.areas.filter(area => group.some(item => item.area === area.id));
    if (areas.length > 1) {
      chips(filters, "Category", [["", "All categories"], ...areas.map(area => [area.id, `${area.title} ${group.filter(item => item.area === area.id).length}`])], state.area, value => {
        state.area = value;
        redraw();
      });
    }
    const byLevel = (a, b) => a.level - b.level || a.title.localeCompare(b.title);
    const shown = areas.length > 1 ? areas.filter(area => !state.area || area.id === state.area) : [{id: "", title: "", intro: ""}];
    shown.forEach(area => {
      const members = group.filter(item => !area.id || item.area === area.id).sort(byLevel);
      if (area.id) {
        element("h3", view, "", `${area.title} (${members.length})`);
        element("p", view, "intro", area.intro);
      }
      const expanded = state.expanded.has(area.id) || state.area === area.id || !area.id;
      const visible = expanded ? members : members.slice(0, GROUP_LIMIT);
      const list = element("ul", view, "tiles");
      visible.forEach(item => {
        const created = tile(list, item, open);
        if (state.level && item.level !== state.level) created.classList.add("dim");
      });
      if (members.length > visible.length) {
        const more = element("button", view, "show-all", `Show all ${members.length}`);
        more.addEventListener("click", () => {
          state.expanded.add(area.id);
          redraw();
        });
      }
    });
  }

  function results(view, query, open) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const found = items.filter(item => words.every(word => `${item.title} ${item.symptom} ${item.trap}`.toLowerCase().includes(word)));
    element("h2", view, "", `${found.length} result${found.length === 1 ? "" : "s"}`);
    if (!found.length) return element("p", view, "empty", "Nothing matches. Try another word.");
    const list = element("ul", view, "tiles");
    found.forEach(item => tile(list, item, open));
  }

  function app(host) {
    const open = viewer();
    const bar = element("nav", host, "toolbar");
    bar.setAttribute("aria-label", "Sections");
    const search = element("input", bar, "search");
    Object.assign(search, {type: "search", placeholder: "Search", ariaLabel: "Search components"});
    const links = [["", "All"], ...KINDS.filter(kind => ofKind(kind).length).map(kind => [kind.id, kind.title])].map(([id, text]) => {
      const link = element("a", bar, "", text);
      link.href = `#${id}`;
      return [id, link];
    });
    const view = element("div", host, "view");

    function draw() {
      const route = location.hash.slice(1);
      const kind = KINDS.find(candidate => candidate.id === route);
      links.forEach(([id, link]) => link.toggleAttribute("aria-current", id === (kind ? kind.id : "")));
      view.replaceChildren();
      const query = search.value.trim();
      if (query) results(view, query, open);
      else if (kind) section(view, kind, open, draw);
      else home(view);
    }

    window.addEventListener("hashchange", () => {
      state.area = "";
      state.level = 0;
      window.scrollTo(0, 0);
      draw();
    });
    search.addEventListener("input", draw);
    draw();
  }

  app(document.querySelector("[data-view]"));
})();
