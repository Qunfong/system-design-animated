(() => {
  function element(tag, parent, className, text) {
    const created = document.createElement(tag);
    if (className) created.className = className;
    if (text) created.textContent = text;
    parent.append(created);
    return created;
  }

  function entry(list, topic) {
    const item = element("li", list);
    element("strong", item, "symptom", topic.symptom);
    const answer = element("span", item, "answer");
    if (topic.done) element("a", answer, "", topic.title).href = `problems/${topic.slug}/index.html`;
    else {
      answer.append(topic.title);
      element("span", answer, "planned", "planned");
    }
    element("span", item, "trap", `Watch out: ${topic.trap}`);
  }

  function group(host, id, title, intro, topics) {
    const heading = element("h2", host, "", title);
    heading.id = id;
    if (intro) element("p", host, "lead", intro);
    const list = element("ul", host, "map");
    topics.forEach(topic => entry(list, topic));
  }

  const seenKey = "seen";

  const seen = () => new Set(JSON.parse(localStorage.getItem(seenKey) ?? "[]"));

  function markSeen(name) {
    if (!name.querySelector(".seen")) element("span", name, "seen", "seen");
  }

  function tile(list, topic, open, folder = "problems") {
    const link = element("a", element("li", list, "tile"));
    link.href = `${folder}/${topic.slug}/index.html`;
    const image = element("img", element("span", link, "shot"));
    Object.assign(image, {src: `${folder}/${topic.slug}/still.png`, alt: "", width: 1600, height: 584, loading: "lazy"});
    const name = element("strong", link, "", topic.title);
    element("span", link, "symptom", topic.symptom ?? topic.question);
    element("span", link, "trap", `⚡ ${topic.trap[0].toUpperCase()}${topic.trap.slice(1)}`);
    if (seen().has(topic.slug)) markSeen(name);
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      localStorage.setItem(seenKey, JSON.stringify([...seen().add(topic.slug)]));
      markSeen(name);
      open(link.href);
    });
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

  function section(host, id, title, intro, classes) {
    const heading = element("h2", host, "", title);
    heading.id = id;
    element("p", host, "intro", intro);
    return element("ul", host, classes);
  }

  function filter(host, query, empty) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    host.querySelectorAll(".tile").forEach(tile => {
      const match = words.every(word => tile.textContent.toLowerCase().includes(word));
      tile.hidden = !match;
      if (match) shown++;
    });
    host.querySelectorAll("ul.tiles").forEach(list => {
      const visible = [...list.children].some(tile => !tile.hidden);
      list.hidden = !visible;
      list.previousElementSibling.hidden = !visible;
      list.previousElementSibling.previousElementSibling.hidden = !visible;
    });
    empty.hidden = shown > 0;
  }

  function components(host) {
    const open = viewer();
    const bar = element("nav", host, "toolbar");
    bar.setAttribute("aria-label", "Categories");
    const search = element("input", bar, "search");
    Object.assign(search, {type: "search", placeholder: "Search", ariaLabel: "Search components"});
    SITE.areas.forEach(area => element("a", bar, "", area.title).href = `#${area.id}`);
    element("a", bar, "", "Trade-offs").href = "#tradeoffs";
    SITE.areas.forEach(area => {
      const list = section(host, area.id, area.title, area.intro, "tiles");
      SITE.topics.filter(topic => topic.area === area.id).forEach(topic => tile(list, topic, open));
    });
    const list = section(host, "tradeoffs", "Trade-offs", "Two good options, and how to choose.", "tiles");
    SITE.tradeoffs.forEach(tradeoff => tile(list, tradeoff, open, "tradeoffs"));
    const empty = element("p", host, "empty", "Nothing matches. Try another word.");
    empty.hidden = true;
    search.addEventListener("input", () => filter(host, search.value, empty));
  }

  const host = document.querySelector("[data-view]");
  components(host);
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
})();
