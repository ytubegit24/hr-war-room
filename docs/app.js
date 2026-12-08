/* HR War Room - plain JS, no build. Data: data/site_data.js (window.SITE_DATA), made by build_data.py. */
(() => {
  "use strict";
  const D = window.SITE_DATA;
  if (!D) { document.body.insertAdjacentHTML("beforeend", "<p style='padding:40px'>Data missing: run build_data.py</p>"); return; }

  const COLORS = { hr: "#7dd3fc", calvin: "#fcd34d", scanner: "#38bdf8", backtest: "#a78bfa", auditor: "#f87171",
    integrator: "#34d399", shadow: "#2dd4bf", gold: "#fbbf24", fastgold: "#fb923c", dashboard: "#f472b6" };
  const INIT = { hr: "HR", calvin: "C", scanner: "SB", backtest: "BE", auditor: "AU", integrator: "PI", shadow: "SO",
    gold: "GR", fastgold: "FG", dashboard: "DB" };
  const cast = Object.fromEntries(D.cast.map(c => [c.id, c]));
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const vClass = v => "v-" + String(v || "").split(" ")[0];
  const badge = v => `<span class="badge ${vClass(v)}">${esc(v)}</span>`;
  const short = t => t ? t.replace(/^2026-12-08 /, "") : "time not recorded";
  const etLabel = s => s ? String(s).replace(/^12-08 /, "Dec 8, ") + (String(s).includes("ET") ? "" : " ET") : "-";

  /* ---------- stars ---------- */
  const cv = $("#stars"), cx = cv.getContext("2d");
  let stars = [];
  function sizeStars() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = Array.from({ length: Math.round(innerWidth * innerHeight / 9000) }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: Math.random() * 1.2 + .2, p: Math.random() * 6.28 }));
  }
  sizeStars(); addEventListener("resize", sizeStars);

  /* ---------- orbit stage ---------- */
  const svg = $("#orbit"), NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
  const C = 500, RADII = { 1: 205, 2: 305, 3: 405 }, SPEED = { 1: 2 * Math.PI / 150, 2: 2 * Math.PI / 200, 3: 2 * Math.PI / 260 }, PHASE = { 1: -1.2, 2: -0.15, 3: 0.55 };
  const NODE_R = { hr: 80, calvin: 46 }, HELPER_R = 36;
  const CALVIN_POS = { x: 885, y: 112 };

  const defs = el("defs", {}, svg);
  defs.innerHTML = `
    <radialGradient id="gCore" cx="38%" cy="35%"><stop offset="0" stop-color="#f0f9ff"/><stop offset=".45" stop-color="#38bdf8"/><stop offset="1" stop-color="#6d28d9"/></radialGradient>
    <radialGradient id="gHalo"><stop offset="0" stop-color="rgba(56,189,248,.35)"/><stop offset="1" stop-color="rgba(56,189,248,0)"/></radialGradient>
    <radialGradient id="gCalvin" cx="38%" cy="35%"><stop offset="0" stop-color="#fffbeb"/><stop offset=".5" stop-color="#fcd34d"/><stop offset="1" stop-color="#b45309"/></radialGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  for (const r of [1, 2, 3]) el("circle", { cx: C, cy: C, r: RADII[r], class: "ring" }, svg);
  el("circle", { cx: C, cy: C, r: 150, fill: "url(#gHalo)" }, svg);
  const beams = el("g", {}, svg);
  const nodesG = el("g", {}, svg);

  const helpers = D.cast.filter(c => c.ring > 0);
  const byRing = {}; helpers.forEach(h => (byRing[h.ring] = byRing[h.ring] || []).push(h));
  const nodes = {};
  for (const ring in byRing) byRing[ring].forEach((h, i, a) => { nodes[h.id] = { id: h.id, ring: +ring, a0: (i / a.length) * 2 * Math.PI + PHASE[ring], x: 0, y: 0, r: HELPER_R }; });
  nodes.hr = { id: "hr", x: C, y: C, r: NODE_R.hr, fixed: true };
  nodes.calvin = { id: "calvin", x: CALVIN_POS.x, y: CALVIN_POS.y, r: NODE_R.calvin, fixed: true };

  // HR core
  const hrG = el("g", { transform: `translate(${C} ${C})` }, nodesG);
  el("circle", { r: 100, fill: "none", stroke: "rgba(125,211,252,.35)", "stroke-width": 1.5, "stroke-dasharray": "2 9" }, hrG).innerHTML = `<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="30s" repeatCount="indefinite"/>`;
  el("circle", { r: 116, fill: "none", stroke: "rgba(192,132,252,.25)", "stroke-width": 1, "stroke-dasharray": "40 18" }, hrG).innerHTML = `<animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="46s" repeatCount="indefinite"/>`;
  const hrCore = el("circle", { r: NODE_R.hr, fill: "url(#gCore)", filter: "url(#glow)" }, hrG);
  if (!reduce) hrCore.innerHTML = `<animate attributeName="r" values="78;83;78" dur="4s" repeatCount="indefinite"/>`;
  el("text", { "text-anchor": "middle", y: 10, class: "hr-label" }, hrG).textContent = "HR";
  el("text", { "text-anchor": "middle", y: 30, style: "font-size:13px;font-weight:700;fill:#0b1020;opacity:.75;letter-spacing:.12em" }, hrG).textContent = "LEAD BOT";
  nodes.hr.g = hrG;

  function makeNode(id, isCalvin) {
    const g = el("g", { class: "node", style: "cursor:pointer" }, nodesG);
    const col = COLORS[id], r = nodes[id].r;
    const ringEl = el("circle", { r: r + 9, fill: "none", stroke: col, "stroke-width": 2, opacity: 0 }, g);
    const status = (cast[id] || {}).status;
    if (status === "in progress") el("circle", { r: r + 5, fill: "none", stroke: col, "stroke-width": 3, "stroke-dasharray": "18 200", "stroke-linecap": "round" }, g).innerHTML = `<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.6s" repeatCount="indefinite"/>`;
    if (status === "running") el("circle", { r: r + 4, fill: "none", stroke: col, "stroke-width": 2 }, g).innerHTML = `<animate attributeName="r" values="${r + 2};${r + 16}" dur="2.2s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="2.2s" repeatCount="indefinite"/>`;
    el("circle", { r, fill: isCalvin ? "url(#gCalvin)" : col, filter: "url(#glow)", opacity: .95 }, g);
    el("circle", { r: r - 4, fill: "none", stroke: "rgba(255,255,255,.35)", "stroke-width": 1 }, g);
    if (isCalvin) el("path", { d: "M-20 -52 L-12 -66 L-4 -56 L0 -70 L4 -56 L12 -66 L20 -52 Z", fill: "#fcd34d", stroke: "#92400e", "stroke-width": 1.5 }, g);
    el("text", { "text-anchor": "middle", y: 8, class: "node-init" }, g).textContent = INIT[id];
    el("text", { "text-anchor": "middle", y: r + 28, class: "node-label" }, g).textContent = cast[id].name;
    if (status) el("text", { "text-anchor": "middle", y: r + 48, class: "node-role" }, g).textContent = status;
    nodes[id].g = g; nodes[id].ringEl = ringEl;
    g.addEventListener("click", () => { const e = D.events.findIndex(ev => ev.thread.some(m => m.from === id)); if (e >= 0) jump(e); });
  }
  helpers.forEach(h => makeNode(h.id));
  makeNode("calvin", true);

  /* ---------- playback ---------- */
  let evIdx = 0, msgIdx = 0, playing = !reduce, timer = null, active = null, beam = null, beamT = 0;
  const bubbles = $("#bubbles");
  let bubbleEl = null;

  function setActive(id) {
    for (const k in nodes) if (nodes[k].ringEl) nodes[k].ringEl.setAttribute("opacity", k === id ? 1 : 0);
    active = id;
  }
  function liveNote(kind) {
    const s = D.status || {}, c = (s.crypto || {}).book || {}, f = (s.feeds || {}).pull || {}, fg = D.fast_gold || {};
    if (kind === "shadow") return `Live status (${esc(s.generated)}): ${c.cycles_done ?? "?"} cycles, ${c.evaluations ?? "?"} evaluations, ${c.qualified ?? "?"} qualified, ${c.placed ?? "?"} placed, ${((s.crypto || {}).forward || {}).closed ?? "?"} closed trades.`;
    if (kind === "funding") return `Live status (${esc(s.generated)}): ${f.rate_limit_lines ?? "?"} rate-limit lines in the pull log. Last failure: ${esc(f.last_failure || "none")}. Pull cap ends ${esc(f.cap_ends || "?")}.`;
    if (kind === "fastgold") return `Live status: ${esc(fg.state)}. ${Object.entries(fg.download_logs || {}).map(([k, v]) => esc(k.replace(".log", "")) + ": " + esc(v.join(" / "))).join(" · ")}. ${esc(fg.note || "")}`;
    return "";
  }

  function renderHead(ev) {
    $("#threadHead").innerHTML = `
      <div class="when">${ev.time_et ? esc(ev.time_et.replace("2026-12-08", "Dec 8, 2026 ·")) : "Dec 8, 2026 · time not recorded"} &nbsp; <span style="color:var(--dim)">${evIdx + 1} / ${D.events.length}</span></div>
      <h3>${esc(ev.title)}</h3>${badge(ev.verdict)}
      <div class="basis">Time basis: ${esc(ev.time_basis)}</div>`;
    $("#threadBody").innerHTML = "";
    document.querySelectorAll(".tl").forEach((t, i) => { t.classList.toggle("active", i === evIdx); t.querySelector(".prog").style.width = i < evIdx ? "100%" : "0"; });
    const tl = document.querySelectorAll(".tl")[evIdx];
    if (tl) { const box = $("#timeline"); box.scrollTo({ left: tl.offsetLeft - box.clientWidth / 2 + tl.clientWidth / 2, behavior: "smooth" }); }
  }

  function addMsg(m) {
    const body = $("#threadBody");
    body.querySelector(".typing")?.remove();
    const col = COLORS[m.from] || "#fff";
    const live = m.live ? liveNote(m.live) : "";
    body.insertAdjacentHTML("beforeend", `
      <div class="msg ${esc(m.kind)}" style="--c:${col}">
        <div class="av">${INIT[m.from]}</div>
        <div class="card"><span class="kind">${esc(m.kind)}</span>
          <div class="meta"><b>${esc(cast[m.from].name)}</b> → ${esc(cast[m.to]?.name || m.to)}</div>
          <p>${esc(m.text)}</p>
          ${m.uncertain ? `<div class="unc">${esc(m.uncertain)}</div>` : ""}
          ${live ? `<div class="unc" style="color:#a5f3fc;background:rgba(34,211,238,.07)">${live}</div>` : ""}
          <div class="src">${esc(m.src)}</div>
        </div></div>`);
    body.scrollTop = body.scrollHeight;
  }

  function showBubble(m) {
    if (bubbleEl) { const old = bubbleEl; old.classList.remove("show"); setTimeout(() => old.remove(), 400); }
    const col = COLORS[m.from];
    const b = document.createElement("div");
    b.className = "bubble " + (m.kind === "decision" ? "decision" : "");
    b.style.setProperty("--c", col);
    const small = innerWidth < 600, txt = small && m.text.length > 120 ? m.text.slice(0, m.text.lastIndexOf(" ", 115)) + " …" : m.text;
    b.innerHTML = `<div class="who">${esc(cast[m.from].name)}</div>${esc(txt)}${m.uncertain ? `<span class="unc">⚠ record unsure (see thread)</span>` : ""}<span class="src">${esc(m.src)}</span>`;
    bubbles.appendChild(b); bubbleEl = b; b._from = m.from;
    requestAnimationFrame(() => b.classList.add("show"));
    // beam
    beams.innerHTML = "";
    const path = el("line", { class: "beam", stroke: col }, beams);
    const dot = el("circle", { r: 9, fill: col, filter: "url(#glow)" }, beams);
    beam = { from: m.from, to: m.to, path, dot }; beamT = 0;
    setActive(m.from);
  }

  function placeBubble() {
    if (!bubbleEl) return;
    const st = $("#stage"), W = st.clientWidth, H = st.clientHeight, s = W / 1000;
    const n = nodes[bubbleEl._from]; if (!n) return;
    const bw = bubbleEl.offsetWidth, bh = bubbleEl.offsetHeight;
    let x, y;
    if (n.id === "hr") { x = C * s; y = (C - 128) * s - bh; }
    else {
      // push the bubble outward, away from HR, so the core stays visible
      const dx = n.x - C, dy = n.y - C, L = Math.hypot(dx, dy) || 1;
      const off = n.r + 70;
      x = (n.x + dx / L * off * .6) * s;
      if (dy < 0) y = (n.y - off * .35) * s - bh; else y = (n.y + off * .55) * s;
      if (n.id === "calvin") { x = (n.x - 40) * s; y = (n.y + n.r + 40) * s; }
    }
    x = Math.max(bw / 2 + 4, Math.min(W - bw / 2 - 4, x));
    y = Math.max(4, Math.min(H - bh - 4, y));
    bubbleEl.style.left = x + "px"; bubbleEl.style.top = y + "px";
  }

  function durFor(m) { return Math.min(9000, 2600 + m.text.length * 34 + (m.uncertain ? 1800 : 0)); }

  function step() {
    clearTimeout(timer);
    const ev = D.events[evIdx];
    if (msgIdx < ev.thread.length) {
      const m = ev.thread[msgIdx++];
      addMsg(m); showBubble(m);
      if (playing) timer = setTimeout(() => {
        if (msgIdx < ev.thread.length) { $("#threadBody").insertAdjacentHTML("beforeend", `<div class="typing"><i></i><i></i><i></i></div>`); $("#threadBody").scrollTop = 1e9; timer = setTimeout(step, 650); }
        else timer = setTimeout(step, 400);
      }, durFor(m));
    } else if (playing) {
      timer = setTimeout(() => jump((evIdx + 1) % D.events.length), 2400);
    }
  }
  function jump(i) {
    clearTimeout(timer);
    evIdx = i; msgIdx = 0; renderHead(D.events[i]);
    if (!playing) { D.events[i].thread.forEach(m => addMsg(m)); msgIdx = D.events[i].thread.length; const last = D.events[i].thread.at(-1); showBubble(last); $("#threadBody").scrollTop = 0; }
    else step();
  }
  $("#prev").onclick = () => jump((evIdx - 1 + D.events.length) % D.events.length);
  $("#next").onclick = () => jump((evIdx + 1) % D.events.length);
  $("#play").onclick = () => { playing = !playing; $("#play").innerHTML = playing ? "&#10074;&#10074;" : "&#9654;&#xFE0E;"; $("#play").setAttribute("aria-label", playing ? "Pause" : "Play"); if (playing) step(); else clearTimeout(timer); };
  if (!playing) $("#play").innerHTML = "&#9654;&#xFE0E;";

  /* ---------- frame loop ---------- */
  let last = performance.now(), t0 = last;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const t = reduce ? 0 : (now - t0) / 1000;
    for (const id in nodes) {
      const n = nodes[id];
      if (!n.fixed) { const a = n.a0 + SPEED[n.ring] * t; n.x = C + RADII[n.ring] * Math.cos(a); n.y = C + RADII[n.ring] * Math.sin(a); }
      if (n.g && id !== "hr") n.g.setAttribute("transform", `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)}) scale(${id === active ? 1.12 : 1})`);
    }
    if (beam && nodes[beam.from] && nodes[beam.to]) {
      const a = nodes[beam.from], b = nodes[beam.to];
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      const x1 = a.x + ux * (a.r + 6), y1 = a.y + uy * (a.r + 6), x2 = b.x - ux * (b.r + 8), y2 = b.y - uy * (b.r + 8);
      beam.path.setAttribute("x1", x1); beam.path.setAttribute("y1", y1); beam.path.setAttribute("x2", x2); beam.path.setAttribute("y2", y2);
      beamT = (beamT + dt * .55) % 1;
      beam.dot.setAttribute("cx", x1 + (x2 - x1) * beamT); beam.dot.setAttribute("cy", y1 + (y2 - y1) * beamT);
    }
    placeBubble();
    // stars
    cx.clearRect(0, 0, innerWidth, innerHeight);
    for (const s of stars) { const o = .25 + .35 * Math.sin(s.p + t * .8); cx.fillStyle = `rgba(200,215,255,${o})`; cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 6.283); cx.fill(); }
    const d = new Date();
    $("#clock").textContent = "now " + d.toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }) + " ET";
    requestAnimationFrame(frame);
  }

  /* ---------- timeline, cast, strip ---------- */
  $("#timeline").innerHTML = D.events.map((e, i) => `
    <button class="tl" data-i="${i}"><div class="t">${esc(short(e.time_et))}</div><div class="n">${esc(e.title)}</div>${badge(e.verdict)}<div class="prog"></div></button>`).join("");
  $("#timeline").addEventListener("click", e => { const b = e.target.closest(".tl"); if (b) jump(+b.dataset.i); });

  $("#cast").innerHTML = D.cast.map(c => {
    const st = c.status ? `<span class="st ${c.status === "running" ? "running" : c.status === "in progress" ? "progress" : ""}">${esc(c.status)}</span>` : "";
    return `<div class="member" style="--c:${COLORS[c.id]}"><div class="av">${INIT[c.id]}</div><div><b>${esc(c.name)}</b>${st}<div class="role">${esc(c.role)}</div><div class="src">${esc(c.src)}</div></div></div>`;
  }).join("");

  const owner = D.events.reduce((n, e) => n + e.thread.filter(m => m.from === "calvin").length, 0);
  const blocks = D.events.filter(e => e.verdict === "BLOCK").length;
  const cr = (D.status.crypto || {}).process || {};
  $("#strip").innerHTML = [
    [D.events.length, "decisions logged"], [owner, "owner calls"], [blocks, "BLOCK verdicts"],
    [cr.running ? "RUNNING" : "STOPPED", "crypto shadow"], [(D.fast_gold || {}).state || "-", "fast gold"],
  ].map(([b, s]) => `<div class="stat"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join("");
  $("#built").textContent = `Data built ${D.built}; trading status as of ${D.status.generated || "?"}.`;

  /* ---------- tabs ---------- */
  document.querySelectorAll(".tab").forEach(b => b.onclick = () => {
    document.querySelectorAll(".tab").forEach(x => { x.classList.toggle("active", x === b); x.setAttribute("aria-selected", x === b); });
    document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + b.dataset.view));
    if (b.dataset.view === "status") animateBars();
    history.replaceState(null, "", b.dataset.view === "status" ? "#status" : "#");
  });

  /* ---------- trading status ---------- */
  const num = (v, d = 1) => v == null || isNaN(v) ? "-" : (+v).toFixed(d);
  const sgn = v => v == null ? "" : v < 0 ? "neg" : v > 0 ? "pos" : "";
  function spark(series, color, title) {
    if (!series || !series.bp || !series.bp.length) return `<div class="note">No backtest series.</div>`;
    const v = series.bp, W = 600, H = 120, P = 8;
    const lo = Math.min(0, ...v), hi = Math.max(0, ...v), sx = i => P + (i / (v.length - 1)) * (W - 2 * P), sy = y => H - P - ((y - lo) / ((hi - lo) || 1)) * (H - 2 * P);
    const line = v.map((y, i) => `${i ? "L" : "M"}${sx(i).toFixed(1)} ${sy(y).toFixed(1)}`).join(" ");
    const id = "g" + Math.random().toString(36).slice(2, 7);
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
      <line x1="${P}" x2="${W - P}" y1="${sy(0)}" y2="${sy(0)}" stroke="rgba(255,255,255,.18)" stroke-dasharray="4 5"/>
      <path d="${line} L${sx(v.length - 1)} ${sy(0)} L${sx(0)} ${sy(0)} Z" fill="url(#${id})"/>
      <path d="${line}" fill="none" stroke="${color}" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>
      <div class="cap"><span>${esc(series.labels?.[0])}</span><span>${esc(title)} · cumulative net bp · ${series.n} trades · validate from ${esc(series.validate_from)}</span><span>${esc(series.labels?.at(-1))}</span></div></div>`;
  }
  function scoreTable(rows) {
    return `<div class="tbl"><table><tr><th>rule</th><th>class</th><th>split</th><th>trades</th><th>avg bp</th><th>median</th><th>t</th><th>req t</th><th>verdict</th></tr>
      ${rows.map(r => `<tr><td class="mono">${esc(r.rule)}</td><td>${esc(r.cls)}</td><td>${esc(r.split)}</td><td>${r.trades}</td><td class="${sgn(r.mean_bp)}">${num(r.mean_bp)}</td><td class="${sgn(r.median_bp)}">${num(r.median_bp)}</td><td>${num(r.t, 2)}</td><td>${num(r.req_t, 3)}</td><td>${badge(r.verdict)}</td></tr>`).join("")}</table></div>`;
  }

  function renderCrypto() {
    const c = D.status.crypto || {}, b = c.book || {}, p = c.process || {}, f = (D.status.feeds || {});
    const ev = b.evaluations || 0;
    const gateNames = { trend_coin: "coin trend", trend_btc: "BTC trend", breakout: "no breakout", volume: "low volume" };
    $("#crypto").innerHTML = `
      <div class="mhead"><div><h2>CRYPTO</h2><div class="ver">${esc(b.rule)} · ${esc(b.version)} · ${esc(b.mode)}</div></div>${badge(p.running ? "RUNNING" : "STOPPED")}</div>
      <div class="note">Shadow book started ${esc(b.started)}. Last cycle bar ${esc(b.last_cycle_bar)}. Own paper book, separate from gold.</div>
      <div class="sec"><h3>Shadow book · forward, paper</h3>
        <div class="kpis">
          <div class="kpi"><b>${b.cycles_done ?? "-"}</b><span>hourly cycles</span></div>
          <div class="kpi"><b>${b.evaluations ?? "-"}</b><span>market checks</span></div>
          <div class="kpi"><b>${b.breakouts ?? "-"}</b><span>breakouts seen</span></div>
          <div class="kpi"><b>${b.qualified ?? "-"}</b><span>qualified</span></div>
          <div class="kpi"><b>${b.placed ?? "-"}</b><span>paper orders</span></div>
          <div class="kpi"><b>${(c.forward || {}).closed ?? "-"}</b><span>closed trades</span></div>
        </div></div>
      <div class="sec"><h3>Why checks were rejected <span class="tag">of ${ev}</span></h3><div class="bars">
        ${(c.gates || []).map(g => `<div class="row"><span>${esc(gateNames[g.gate] || g.gate)}</span><div class="track"><div class="fill" data-w="${ev ? (100 * g.count / ev).toFixed(1) : 0}"></div></div><span class="num">${g.count}</span></div>`).join("")}
      </div></div>
      <div class="sec"><h3>Venues</h3><div class="pills">${(c.venues || []).map(v => `<span class="pill ${v.ok ? "ok" : "bad"}">${esc(v.venue)} · ${esc(v.note)}</span>`).join("")}</div></div>
      <div class="sec"><h3>Latest checks (ET)</h3><div class="tbl"><table><tr><th>bar</th><th>market</th><th>vol ×</th><th>gap %</th><th>status</th><th>failed</th></tr>
        ${(c.signals || []).map(s => `<tr><td>${esc(s.time)}</td><td>${esc(s.market)}</td><td>${num(s.vol_x, 2)}</td><td class="${sgn(s.gap_pct)}">${num(s.gap_pct, 2)}</td><td>${esc(s.status)}</td><td style="color:var(--muted)">${esc((s.failed || []).map(x => gateNames[x] || x).join(", "))}</td></tr>`).join("")}</table></div></div>
      <div class="sec"><h3>Backtest research <span class="tag">NOT FORWARD RESULTS</span></h3><div class="split2">
        ${spark(c.backtest?.spot, "#22d3ee", "spot")}${spark(c.backtest?.perp, "#818cf8", "perp")}</div></div>
      <div class="sec"><h3>Research scoreboard (holdouts not opened)</h3>${scoreTable(c.scoreboard || [])}</div>
      <div class="sec"><h3>Crypto data feeds</h3>
        <div class="note warn">Hyperliquid funding pull: ${f.pull?.rate_limit_lines ?? "?"} rate-limit (HTTP 429) lines. Last failure: ${esc(f.pull?.last_failure || "none")}. Pull started ${esc(f.pull?.started)}, cap ends ${esc(f.pull?.cap_ends)}. The real-funding re-run waits on this data.</div>
        <div class="tbl" style="margin-top:8px"><table><tr><th>funding</th><th>rows</th><th>from</th><th>last</th><th>age h</th></tr>${(f.funding || []).map(r => `<tr><td>${esc(r.coin)}</td><td>${r.rows}</td><td>${esc(r.from)}</td><td>${esc(r.last)}</td><td>${num(r.age_h)}</td></tr>`).join("")}</table></div>
      </div>`;
  }

  function renderGold() {
    const g = D.status.gold || {}, fg = D.fast_gold || {}, duk = (D.status.feeds || {}).dukascopy_xau || {};
    const sb = g.scoreboard || [];
    $("#gold").innerHTML = `
      <div class="mhead"><div><h2>GOLD · XAU/USD</h2><div class="ver">${esc(sb[0]?.rule || "")} · ${esc(sb[0]?.version || "")}</div></div>${badge(g.process?.running ? "RUNNING" : "HOLD")}</div>
      <div class="held"><b>1h gold shadow: on hold, never started.</b> Calvin ruled that gold and crypto rules must be separate, and chose to wait for a gold-native rule. The 1h rule is a crypto breakout adapted for gold. <span class="mono" style="color:var(--muted)">source · CHANGES.md; owner chat t17u, t17s1</span></div>
      <div class="sec"><h3>Fast gold · gold-native research</h3><div class="fg">
        <div><span class="spin"></span><b>${esc(fg.rule)}</b> · ${badge("IN PROGRESS")}</div>
        <p class="note" style="margin:8px 0">US-open opening-range breakout on 1m bid/ask bars: range 08:30-09:00 ET, entries 09:00-11:30 ET, stop at range midpoint, 2R target, flat by 15:00 ET. The config marks the rule FROZEN before testing; config file last modified ${esc(fg.config_frozen)}. Own trial log and holdout.</p>
        <div class="mono" style="color:#e9d5ff">${Object.entries(fg.download_logs || {}).map(([k, v]) => `${esc(k)}: ${esc(v.join(" / "))}`).join("<br>")}</div>
        ${fg.moves_coverage && fg.moves_coverage.tick_hours_expected ? `<div class="mono" style="color:#e9d5ff;margin-top:6px">draft coverage: tick hours ${fg.moves_coverage.tick_hours_loaded}/${fg.moves_coverage.tick_hours_expected} loaded · 1m days missing ${fg.moves_coverage.minute_days_missing}/${fg.moves_coverage.minute_days_expected}</div>` : ""}
        <p class="note" style="margin:8px 0 0">${esc(fg.note || "")} ${fg.preregistration_doc_present ? "" : "The pre-registration doc (README_METAL_FAST.md) is not on disk yet."}</p>
      </div></div>
      <div class="sec"><h3>Trial 1 · 1h breakout adapted from crypto</h3>${scoreTable(sb)}
        ${sb.map(r => `<div class="note" style="margin-top:6px"><b>${esc(r.split)}:</b> ${esc([...(r.reasons || []), ...(r.flags || [])].join("; "))}. Holdout: ${esc(r.holdout)}.</div>`).join("")}</div>
      <div class="sec"><h3>Backtest research <span class="tag">NOT FORWARD RESULTS</span></h3>${spark(g.backtest, "#fcd34d", "XAU/USD 1h")}
        <div class="kpis" style="margin-top:8px">
          <div class="kpi"><b>${g.backtest?.stats?.build?.n ?? "-"}</b><span>build trades</span></div>
          <div class="kpi"><b class="${sgn(g.backtest?.stats?.build?.mean_bp)}">${num(g.backtest?.stats?.build?.mean_bp)}</b><span>build avg bp</span></div>
          <div class="kpi"><b class="${sgn(g.backtest?.stats?.build?.median_bp)}">${num(g.backtest?.stats?.build?.median_bp)}</b><span>build median bp</span></div>
          <div class="kpi"><b>${g.backtest?.stats?.validate?.n ?? "-"}</b><span>validate trades</span></div>
          <div class="kpi"><b class="${sgn(g.backtest?.stats?.validate?.mean_bp)}">${num(g.backtest?.stats?.validate?.mean_bp)}</b><span>validate avg bp</span></div>
          <div class="kpi"><b class="${sgn(g.backtest?.stats?.validate?.median_bp)}">${num(g.backtest?.stats?.validate?.median_bp)}</b><span>validate median bp</span></div>
        </div>
        <div class="note" style="margin-top:8px">Volume is Dukascopy tick volume (quoted size), not traded volume. Costs: 1.8 bp spread+slippage and 0.1 bp fee per side, plus swap when held past 17:00 ET (broker assumption). <span class="mono">source · README_METAL.md</span></div></div>
      <div class="sec"><h3>Gold data feeds</h3><div class="pills">
        <span class="pill ${duk.last_bar_age_h > 24 ? "bad" : ""}">Dukascopy last 1h bar ${esc(duk.last_bar)} (${num(duk.last_bar_age_h)} h old)</span>
        <span class="pill">Dukascopy file updated ${esc(duk.file_updated)}</span>
        <span class="pill ok">Swissquote live quote worked at the ~15:40 ET dry run: 1.83 bp spread</span></div>
        <div class="note" style="margin-top:8px">Dukascopy has been answering 429/503 and timing out; a feed failure now ends a dry run as DATA_UNAVAILABLE instead of hanging. <span class="mono">source · CHANGES.md</span></div></div>`;
  }
  function animateBars() { requestAnimationFrame(() => document.querySelectorAll(".fill").forEach(f => f.style.width = f.dataset.w + "%")); }

  $("#statusNote").innerHTML = `Trading status as of <b>${esc(D.status.generated || "?")}</b> (${esc(D.status_source)}). Crypto and gold are separate books with separate rules. Nothing here is blended.`;
  renderCrypto(); renderGold();
  if (location.hash === "#status") document.querySelector('.tab[data-view="status"]').click();

  jump(0);
  requestAnimationFrame(frame);
})();
