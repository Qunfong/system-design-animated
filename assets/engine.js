const Diagram = (() => {
  const W = 800, H = 450, TAU = Math.PI * 2;
  const COMPACT_TOP = 128, COMPACT_HEIGHT = 320, COMPACT_BELOW = 560, COMPACT_MIN_WIDTH = 640;
  const PICTURE_TOP = 128, PICTURE_HEIGHT = 292, STILL_SCALE = 2, STILL_AT = 0.85;
  const CAPTURE_FPS = 12.5, COLUMNS = 6, ROWS = 9;
  const SANS = "'Diagram Sans',system-ui,sans-serif";
  const MONO = "'Diagram Mono',ui-monospace,monospace";
  const theme = {bg: "#f7f8fc", ink: "#0b1020", muted: "#687089", line: "#dde1ee", card: "#ffffff", edge: "#e3e6f1", grid: "#0b10200d"};
  const colors = {violet: "#8b7bff", cyan: "#22d3ee", green: "#34d399", red: "#fb4d6d", amber: "#fbbf24", idle: "#6b7390"};
  const lane = {request: -8, response: 8};

  let c, scene, total, compact = false, textScale = 1, positions = {};

  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const lerp = (a, b, p) => a + (b - a) * p;
  const alpha = (hex, a) => hex + Math.round(clamp(a) * 255).toString(16).padStart(2, "0");
  const blend = (first, second, amount) => {
    const parse = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    const a = parse(first), b = parse(second);
    return "#" + a.map((v, i) => Math.round(lerp(v, b[i], amount)).toString(16).padStart(2, "0")).join("");
  };

  function label(value, x, y, size, color, weight = 400, align = "center", family = SANS) {
    c.fillStyle = color;
    c.font = `${weight} ${size}px ${family}`;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(value, x, y);
  }
  const mono = (value, x, y, size, color, align = "center") => label(value, x, y, size, color, 500, align, MONO);

  function round(x, y, w, h, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }

  function halo(x, y, radius, color, strength) {
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, alpha(color, strength));
    g.addColorStop(1, alpha(color, 0));
    c.fillStyle = g;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function disc(x, y, rx, ry, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fill();
  }

  function shape(points, color) {
    c.fillStyle = color;
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath();
    c.fill();
  }

  function floorShadow(y, radius) {
    c.save();
    c.translate(0, y);
    c.scale(1, 0.28);
    halo(0, 0, radius, "#3b4470", 0.3);
    c.restore();
  }

  function sideShading(rx, color, shade, shine) {
    const side = c.createLinearGradient(-rx, 0, rx, 0);
    side.addColorStop(0, blend(color, "#1b1f4a", shade));
    side.addColorStop(0.3, blend(color, "#ffffff", 0.08));
    side.addColorStop(0.65, color);
    side.addColorStop(1, blend(color, "#1b1f4a", shine));
    return side;
  }

  function roundedCylinder(top, height, rx, ry, color) {
    const bevel = Math.min(4, height / 2);
    const inset = depth => depth >= bevel ? 0 : bevel - Math.sqrt(bevel * bevel - (bevel - depth) ** 2);
    const side = sideShading(rx, color, 0.1, 0.16);
    for (let step = 0; step <= height * 2; step++) {
      const depth = step / 2, shrink = inset(Math.min(depth, height - depth));
      disc(0, top + depth, rx - shrink, ry - shrink * ry / rx, side);
    }
    disc(0, top, rx - bevel, ry - bevel * ry / rx, blend(color, "#ffffff", 0.3));
  }

  function sharpCylinder(top, height, rx, ry, color) {
    c.fillStyle = sideShading(rx, color, 0.12, 0.2);
    c.beginPath();
    c.moveTo(-rx, top);
    c.lineTo(-rx, top + height);
    c.ellipse(0, top + height, rx, ry, 0, Math.PI, 0, true);
    c.lineTo(rx, top);
    c.closePath();
    c.fill();
    const lid = c.createLinearGradient(-rx, top - ry, rx, top + ry);
    lid.addColorStop(0, blend(color, "#ffffff", 0.4));
    lid.addColorStop(1, blend(color, "#ffffff", 0.32));
    disc(0, top, rx, ry, lid);
    c.strokeStyle = "#ffffff55";
    c.lineWidth = 1;
    c.stroke();
  }

  function person(x, y, size, color) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    floorShadow(20, 30);
    const body = c.createLinearGradient(-20, 0, 20, 0);
    body.addColorStop(0, blend(color, "#1b1f4a", 0.16));
    body.addColorStop(0.35, blend(color, "#ffffff", 0.06));
    body.addColorStop(1, blend(color, "#1b1f4a", 0.3));
    c.fillStyle = body;
    c.beginPath();
    c.moveTo(-20, 18);
    c.bezierCurveTo(-20, -18, 20, -18, 20, 18);
    c.ellipse(0, 18, 20, 9, 0, 0, Math.PI);
    c.fill();
    const head = c.createRadialGradient(-4, -26, 2, 0, -21, 15);
    head.addColorStop(0, blend(color, "#ffffff", 0.16));
    head.addColorStop(1, blend(color, "#1b1f4a", 0.08));
    disc(0, -21, 13, 13, head);
    c.restore();
  }

  const components = {
    clients(color) {
      person(-27, -8, 0.82, blend(color, "#ffffff", 0.34));
      person(27, -8, 0.82, blend(color, "#ffffff", 0.34));
      person(0, 12, 1, color);
    },
    cache(color) {
      floorShadow(40, 74);
      roundedCylinder(-16, 34, 44, 24, color);
      c.save();
      c.translate(0, -16);
      c.scale(1.25, 0.74);
      shape([[5, -19], [-12, 4], [-1, 4], [-5, 20], [13, -4], [2, -4]], "#ffffff");
      c.strokeStyle = "#ffffff";
      c.lineWidth = 4;
      c.lineJoin = "round";
      c.stroke();
      c.restore();
    },
    service(color) {
      floorShadow(40, 76);
      round(-40, -10, 80, 48, 12, blend(color, "#1b1f4a", 0.16));
      round(-40, -36, 80, 50, 12, blend(color, "#ffffff", 0.28));
      [-22, -10, 2].forEach(y => round(-24, y, 48, 5, 2.5, "#ffffffd0"));
      [-24, -10].forEach(x => disc(x, 26, 3, 3, "#ffffffd0"));
    },
    queue(color, state) {
      floorShadow(36, 84);
      round(-58, -10, 116, 42, 12, blend(color, "#1b1f4a", 0.16));
      round(-58, -28, 116, 44, 12, blend(color, "#ffffff", 0.45));
      const filled = Math.round(clamp(state.fill ?? 0) * 5);
      for (let slot = 0; slot < 5; slot++) {
        const x = 34 - slot * 21;
        round(x, -18, 17, 24, 5, slot < filled ? color : "#ffffffc0");
      }
    },
    database(color) {
      const platters = [12, -7, -26];
      floorShadow(40, 72);
      platters.forEach(top => sharpCylinder(top, 15, 42, 22, color));
      platters.forEach(top => disc(-24, top + 26, 2.6, 2.6, "#ffffffd0"));
    }
  };

  function node(name, state) {
    const [x, y] = positions[name], scale = state.scale ?? 1, size = scale * 0.91;
    halo(x, y, 104 * scale, state.color, (state.glow ?? 0.2) * 0.35);
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    components[state.kind](state.color, state);
    c.restore();
    const captionY = y + 64 * scale;
    label(state.caption, x, captionY, 18 * textScale, theme.ink, 600);
    if (!state.metric) return;
    const pillY = captionY + 27 * textScale, height = 24 * textScale;
    c.font = `500 ${13 * textScale}px ${MONO}`;
    const width = c.measureText(state.metric).width + 22;
    round(x - width / 2, pillY - height / 2, width, height, height / 2, alpha(state.color, 0.14));
    mono(state.metric, x, pillY, 13 * textScale, theme.ink);
  }

  function along(from, to, progress, offset) {
    const [ax, ay] = positions[from], [bx, by] = positions[to];
    const q = lerp(0.25, 0.75, progress);
    return [lerp(ax, bx, q), lerp(ay, by, q) + offset];
  }

  function wire(from, to) {
    c.strokeStyle = theme.line;
    c.lineWidth = 2;
    c.lineCap = "round";
    const [offsets, start, end] = scene.route ? [[0], -0.3, 1.3] : [[lane.request, lane.response], 0, 1];
    offsets.forEach(offset => {
      c.beginPath();
      c.moveTo(...along(from, to, start, offset));
      c.lineTo(...along(from, to, end, offset));
      c.stroke();
    });
  }

  function send(from, to, progress, {color, lane: offset = lane.request, size = 6}) {
    const [x, y] = along(from, to, progress, offset);
    disc(x, y, size, size, alpha(color, Math.min(1, progress * 7, (1 - progress) * 7)));
  }

  function trip(route, progress, {color, back = color, size = 9, label: going, backLabel = going}) {
    if (progress < 0 || progress > 1) return;
    const returning = progress > 0.5;
    const path = returning ? [...route].reverse() : route;
    const points = path.map(name => positions[name]);
    const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
    let left = (returning ? (progress - 0.5) * 2 : progress * 2) * lengths.reduce((sum, length) => sum + length, 0);
    let leg = 0;
    while (leg < lengths.length - 1 && left > lengths[leg]) left -= lengths[leg++];
    const [ax, ay] = points[leg], [bx, by] = points[leg + 1], part = clamp(left / lengths[leg]);
    disc(lerp(ax, bx, part), lerp(ay, by, part), size + 3, size + 3, "#ffffff");
    const x = lerp(ax, bx, part), y = lerp(ay, by, part), tone = returning ? back : color;
    disc(x, y, size, size, tone);
    const carried = returning ? backLabel : going;
    if (!carried) return;
    c.font = `500 ${14 * textScale}px ${MONO}`;
    const width = c.measureText(carried).width + 16;
    round(x - width / 2, y - 24 - 12 * textScale, width, 22 * textScale, 11 * textScale, tone);
    mono(carried, x, y - 24 - textScale, 14 * textScale, "#ffffff");
  }

  function flow(time, route, delays, duration, options) {
    delays.forEach(delay => trip(route, (time - delay) / duration, options));
  }

  function hop(time, route, delays, duration, options) {
    delays.forEach(delay => {
      const progress = (time - delay) / duration;
      if (progress >= 0 && progress <= 1) trip(route, progress / 2, options);
    });
  }

  function box(x, y, w, h, {fill = theme.card, stroke = theme.edge, text, ink = theme.ink, size = 14} = {}) {
    round(x - w / 2, y - h / 2, w, h, 9, fill);
    c.strokeStyle = stroke;
    c.lineWidth = 2;
    c.stroke();
    if (text) mono(text, x, y, size * (compact ? 1.2 : 1), ink);
  }

  function line(x1, y1, x2, y2, color = theme.line, width = 2) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  }

  function zone({x, y, w, h, name}) {
    round(x, y, w, h, 24, "#e7eaf6");
    label(name, x + 18, y + 22 * textScale, 15 * textScale, theme.muted, 600, "left");
  }

  function block(from, to, color) {
    const [x, y] = along(from, to, 0.5, 0);
    round(x - 7, y - 24, 14, 48, 7, "#ffffff");
    round(x - 4, y - 21, 8, 42, 4, color);
  }

  function stream(time, from, to, {count = 2, speed = 0.3, offset = 0, ...dot}) {
    for (let i = 0; i < count; i++) send(from, to, (time * speed + i / count + offset) % 1, dot);
  }

  function queue(time, from, to, {count = 3, color, lane: offset = lane.request}) {
    for (let i = 0; i < count; i++) {
      const [x, y] = along(from, to, 0.95 - i * 0.17, offset);
      disc(x, y, 6, 6, alpha(color, 0.55 + 0.45 * Math.sin(time * 4 - i * 0.7) ** 2));
    }
  }

  function locate(time) {
    let start = 0;
    for (let index = 0; index < scene.steps.length; index++) {
      const step = scene.steps[index];
      if (time < start + step.seconds || index === scene.steps.length - 1) return {step, index, local: time - start, start};
      start += step.seconds;
    }
  }

  function monitorAt(time) {
    const {step, local} = locate(time);
    return step.monitor ? step.monitor(local) : scene.monitor.rest;
  }

  const monitorColor = value => value > scene.monitor.alarmAbove ? colors.red : colors.green;
  const formatted = value => Math.round(value).toLocaleString("en-US");

  function background() {
    c.fillStyle = theme.bg;
    c.fillRect(0, 0, W, H);
    c.fillStyle = theme.grid;
    for (let x = 16; x < W; x += 22) for (let y = 14; y < H; y += 22) c.fillRect(x, y, 2, 2);
  }

  function header(index, local) {
    const step = scene.steps[index], shown = ease(local / 0.45);
    c.globalAlpha = shown;
    mono(`${scene.kicker}  /  STEP ${index + 1} OF ${scene.steps.length}`, 40, 34, 11, theme.muted, "left");
    label(step.title, 40, 70 + (1 - shown) * 8, 36, step.alarm ? colors.red : theme.ink, 600, "left");
    label(step.note, 40, 106, 15, theme.muted, 400, "left");
    c.globalAlpha = 1;
  }

  function chart(time) {
    const x = 590, y = 26, w = 170, h = 78;
    round(x, y, w, h, 16, theme.card);
    c.strokeStyle = theme.edge;
    c.lineWidth = 1;
    c.stroke();
    const now = monitorAt(time), color = monitorColor(now);
    mono(scene.monitor.title, x + 14, y + 18, 10, theme.muted, "left");
    mono(formatted(now), x + w - 14, y + 18, 15, color, "right");
    c.strokeStyle = color;
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i <= 70; i++) {
      const value = monitorAt(Math.max(0, time - (70 - i) * 0.07));
      const px = x + 14 + i * (w - 28) / 70, py = y + h - 12 - value / scene.monitor.max * 40;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.stroke();
  }

  function progressBar(time) {
    const width = W - 80 - 6 * (scene.steps.length - 1);
    let x = 40, start = 0;
    scene.steps.forEach(step => {
      const segment = width * step.seconds / total;
      round(x, 424, segment, 4, 2, theme.line);
      const done = clamp((time - start) / step.seconds);
      if (done > 0) round(x, 424, segment * done, 4, 2, colors.violet);
      x += segment + 6;
      start += step.seconds;
    });
  }

  function paint(time) {
    const {step, index, local} = locate(time);
    const overrides = step.nodes ? step.nodes(local) : {};
    const states = Object.fromEntries(Object.entries(scene.nodes).map(([name, base]) => [name, {...base, ...overrides[name]}]));
    positions = Object.fromEntries(Object.entries(states).map(([name, state]) => {
      const [x, y] = state.at;
      return [name, [x + (state.shake ? Math.sin(time * 38) * 2 : 0), y]];
    }));
    background();
    if (!compact) {
      header(index, local);
      chart(time);
      progressBar(time);
    }
    scene.zones?.forEach(zone);
    (step.links ?? scene.links).forEach(([from, to]) => wire(from, to));
    Object.entries(states).forEach(([name, state]) => {
      if (!state.hidden) node(name, state);
    });
    step.traffic?.({
      time,
      t: local,
      ramp: seconds => ease(local / seconds),
      send,
      block,
      trip,
      flow: (route, delays, duration, options) => flow(local, route, delays, duration, options),
      hop: (route, delays, duration, options) => hop(local, route, delays, duration, options),
      box,
      line,
      stream: (from, to, options) => stream(time, from, to, options),
      queue: (from, to, options) => queue(time, from, to, options),
      text: (value, x, y, color) => mono(value, x, y, 13 * textScale, color)
    });
  }

  const loadFonts = () => Promise.all([
    document.fonts.load(`400 16px 'Diagram Sans'`),
    document.fonts.load(`600 16px 'Diagram Sans'`),
    document.fonts.load(`500 16px 'Diagram Mono'`)
  ]).then(faces => faces.every(found => found.length > 0), () => false);

  const representative = (index, part = 0.6) => {
    let start = 0;
    for (let i = 0; i < index; i++) start += scene.steps[i].seconds;
    return start + scene.steps[index].seconds * part;
  };

  function describe(fontsLoaded) {
    const pace = scene.pace ?? 1;
    Object.assign(document.documentElement.dataset, {
      frames: Math.round(total * CAPTURE_FPS),
      keys: scene.steps.map((_, index) => Math.round(representative(index) * CAPTURE_FPS)).join(","),
      duration: Math.round(1000 / CAPTURE_FPS * pace),
      columns: COLUMNS,
      rows: ROWS,
      width: W,
      height: H,
      fonts: fontsLoaded ? "ok" : "missing"
    });
  }

  function renderSheet(page) {
    const canvas = document.createElement("canvas");
    canvas.width = W * COLUMNS;
    canvas.height = H * ROWS;
    canvas.style.display = "block";
    document.body.replaceChildren(canvas);
    document.body.style.margin = "0";
    c = canvas.getContext("2d");
    const frames = Math.round(total * CAPTURE_FPS);
    for (let cell = 0; cell < COLUMNS * ROWS; cell++) {
      const frame = page * COLUMNS * ROWS + cell;
      if (frame >= frames) break;
      c.save();
      c.translate((cell % COLUMNS) * W, Math.floor(cell / COLUMNS) * H);
      c.beginPath();
      c.rect(0, 0, W, H);
      c.clip();
      paint(frame / CAPTURE_FPS);
      c.restore();
    }
  }

  function renderStill() {
    const canvas = document.createElement("canvas");
    canvas.width = W * STILL_SCALE;
    canvas.height = PICTURE_HEIGHT * STILL_SCALE;
    canvas.style.display = "block";
    document.body.replaceChildren(canvas);
    document.body.style.margin = "0";
    c = canvas.getContext("2d");
    c.scale(STILL_SCALE, STILL_SCALE);
    c.translate(0, -PICTURE_TOP);
    paint(representative(scene.result ?? scene.steps.length - 1, STILL_AT));
  }

  function element(tag, className, parent, text = "") {
    const created = document.createElement(tag);
    created.className = className;
    created.textContent = text;
    parent.append(created);
    return created;
  }

  function riskTab(controls, host) {
    const button = element("button", "risk-button", controls);
    const svg = "http://www.w3.org/2000/svg";
    const icon = document.createElementNS(svg, "svg");
    const bolt = document.createElementNS(svg, "path");
    icon.setAttribute("viewBox", "0 0 16 16");
    icon.setAttribute("aria-hidden", "true");
    bolt.setAttribute("d", "M9 0 2 9h5l-1 7 8-10H9z");
    icon.append(bolt);
    button.append(icon, "Risk");
    const panel = element("ul", "risk-panel", host);
    scene.risk.items.forEach(item => element("li", "", panel, item));
    const open = state => {
      panel.hidden = !state;
      button.setAttribute("aria-expanded", state);
    };
    button.addEventListener("click", () => open(panel.hidden));
    open(false);
  }

  function mount(host) {
    const view = element("div", "diagram-view", host);
    const canvas = element("canvas", "diagram-canvas", view);
    canvas.setAttribute("role", "img");
    const controls = element("div", "diagram-controls", host);
    const previous = element("button", "", controls, "Previous step");
    const toggle = element("button", "", controls);
    const next = element("button", "", controls, "Next step");
    const caption = element("figcaption", "diagram-caption", host);
    const title = element("strong", "", caption);
    const note = element("span", "", caption);
    const reading = element("code", "", caption);
    if (scene.risk) riskTab(controls, host);
    const announcer = element("span", "announcer", host);
    announcer.setAttribute("aria-live", "polite");
    const context = canvas.getContext("2d");
    const pace = scene.pace ?? 1;
    let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    let time = playing ? 0 : representative(0);
    let last = null;

    function resize() {
      const width = host.clientWidth, ratio = devicePixelRatio || 1;
      compact = width < COMPACT_BELOW;
      textScale = compact ? 1.5 : 1;
      host.classList.toggle("compact", compact);
      const drawn = compact ? Math.max(width, COMPACT_MIN_WIDTH) : width;
      canvas.style.width = compact ? `${drawn}px` : "";
      canvas.width = Math.round(drawn * ratio);
      canvas.height = Math.round(drawn * ratio * (compact ? COMPACT_HEIGHT : H) / W);
    }

    function draw() {
      const scale = canvas.width / W;
      c = context;
      c.setTransform(scale, 0, 0, scale, 0, compact ? -COMPACT_TOP * scale : 0);
      paint(time);
      const {step, index} = locate(time);
      const heading = `${index + 1}. ${step.title}`;
      if (title.textContent !== heading) {
        title.textContent = heading;
        note.textContent = step.note;
        canvas.setAttribute("aria-label", `${heading}. ${step.note}`);
      }
      reading.textContent = `${scene.monitor.title}: ${formatted(monitorAt(time))}`;
      toggle.textContent = playing ? "Pause" : "Play";
    }

    function jump(direction) {
      const count = scene.steps.length;
      playing = false;
      time = representative((locate(time).index + direction + count) % count);
      draw();
      announcer.textContent = `${title.textContent}. ${note.textContent}`;
    }

    function tick(now) {
      if (playing && last !== null) time = (time + Math.min(now - last, 100) / 1000 / pace) % total;
      last = now;
      if (playing) draw();
      requestAnimationFrame(tick);
    }

    previous.addEventListener("click", () => jump(-1));
    next.addEventListener("click", () => jump(1));
    toggle.addEventListener("click", () => {
      playing = !playing;
      draw();
    });
    new ResizeObserver(() => {
      resize();
      draw();
    }).observe(host);
    resize();
    draw();
    requestAnimationFrame(tick);
  }

  async function run(definition) {
    scene = definition;
    total = scene.steps.reduce((sum, step) => sum + step.seconds, 0);
    const fontsLoaded = await loadFonts();
    const params = new URLSearchParams(location.search);
    document.documentElement.classList.toggle("embed", params.has("embed"));
    describe(fontsLoaded);
    if (params.has("page")) renderSheet(Number(params.get("page")));
    else if (params.has("still")) renderStill();
    else mount(document.querySelector("[data-diagram]"));
  }

  return {run, colors, lane, ease, lerp};
})();
