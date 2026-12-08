/* HR XAUUSD PAPER terminal. Simulated money only: this page has no order code and no broker connection.
   Account, positions, history, journal and candles: the paper engine's published snapshot (data branch).
   Live reference price: gold-api.com (keyless, CORS-enabled), shown separately and never used for fills. */
(() => {
  "use strict";
  const qs = new URLSearchParams(location.search);
  const DATA = qs.get("data") || "https://raw.githubusercontent.com/ytubegit24/hr-war-room/terminal-data/";
  const REF_URL = "https://api.gold-api.com/price/XAU";
  const STATE_EVERY = 60_000, CANDLES_EVERY = 120_000, REF_EVERY = 10_000;
  const TZ = "America/New_York";
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const f2 = v => v == null || isNaN(v) ? "-" : Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const f3 = v => v == null || isNaN(v) ? "-" : Number(v).toFixed(3);
  const pl = v => v == null ? "-" : `<span class="${v > 0 ? "pos" : v < 0 ? "neg" : ""}">${f2(v)}</span>`;
  const fmtT = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  const fmtHM = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
  const fmtD = new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric" });
  const fmtDT = new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
  const ago = ms => { const s = Math.max(0, Math.round(ms / 1000)); return s < 90 ? `${s}s` : s < 5400 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1)} h`; };

  let state = null, candles = null, tf = "M5", ref = null, refErr = null, lastBid = null, stateErr = null;

  // ---------- chart ----------
  const LWC = window.LightweightCharts;
  const el = $("#chart");
  const chart = LWC.createChart(el, {
    autoSize: true,
    layout: { background: { type: "solid", color: "#0b0e14" }, textColor: "#8590a6", fontSize: 11,
              fontFamily: "Segoe UI, Tahoma, Inter, system-ui, sans-serif" },
    grid: { vertLines: { color: "#161c28" }, horzLines: { color: "#161c28" } },
    rightPriceScale: { borderColor: "#2c3447", scaleMargins: { top: 0.08, bottom: 0.08 } },
    timeScale: { borderColor: "#2c3447", timeVisible: true, secondsVisible: false, rightOffset: 6,
                 tickMarkFormatter: (t, type) => type <= 2 ? fmtD.format(new Date(t * 1000)) : fmtHM.format(new Date(t * 1000)) },
    localization: { timeFormatter: t => fmtDT.format(new Date(t * 1000)) + " ET", priceFormatter: p => p.toFixed(2) },
    crosshair: { mode: 0, vertLine: { color: "#4c5a78", labelBackgroundColor: "#2a3550" }, horzLine: { color: "#4c5a78", labelBackgroundColor: "#2a3550" } },
  });
  const series = chart.addSeries(LWC.CandlestickSeries, {
    upColor: "#26a69a", downColor: "#ef5350", borderUpColor: "#26a69a", borderDownColor: "#ef5350",
    wickUpColor: "#26a69a", wickDownColor: "#ef5350", priceLineColor: "#4c8dff", priceLineStyle: 2,
  });
  let askLine = null, refLine = null;

  function drawCandles(keepRange) {
    const rows = candles?.tf?.[tf] || [];
    const data = rows.map(([t, o, h, l, c, s]) => {
      const bar = { time: t, open: o, high: h, low: l, close: c };
      if (s === "s") { const col = c >= o ? "#7fb3ff" : "#ff8a80"; Object.assign(bar, { color: col, borderColor: col, wickColor: col }); }
      return bar;
    });
    const range = keepRange ? chart.timeScale().getVisibleLogicalRange() : null;
    series.setData(data);
    if (range) chart.timeScale().setVisibleLogicalRange(range);
    else chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, data.length - 140), to: data.length + 6 });
    $("#ch-tf").textContent = tf; $("#ctab-tf").textContent = tf;
    showOHLC(rows[rows.length - 1]);
    drawLines();
    flagGaps(rows);
  }
  // Candle gaps inside trading hours (not the 17:00-18:00 ET break, not weekends) are flagged, never filled.
  function flagGaps(rows) {
    const gaps = [], tfs = { M1: 60, M5: 300, M15: 900, H1: 3600, H4: 14400 }[tf];
    const thr = Math.max(3 * tfs, tfs + 3600);      // the 17:00-18:00 ET daily break is not a gap
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1][0], b = rows[i][0], d = b - a;
      if (d <= thr || d > 40 * 3600) continue;       // > 40 h = weekend / holiday close
      gaps.push([a, b]);
    }
    const g = gaps.slice(-2).map(([a, b]) => `${fmtDT.format(new Date(a * 1000))}–${fmtDT.format(new Date(b * 1000))} ET`);
    $("#gapnote").textContent = g.length ? `⚠ No candles for ${g.join(", ")} (market closure or data not yet backfilled; the chart joins across gaps)` : "";
  }
  function showOHLC(r) {
    if (!r) { $("#ohlc").innerHTML = '<span class="stale">no candles yet</span>'; return; }
    const src = { d: "Dukascopy", t: "Dukascopy ticks", s: "Swissquote samples" }[r[5]] || r[5];
    $("#ohlc").innerHTML = `O <b>${f2(r[1])}</b>H <b>${f2(r[2])}</b>L <b>${f2(r[3])}</b>C <b>${f2(r[4])}</b><span>${esc(fmtDT.format(new Date(r[0] * 1000)))} ET · ${esc(src)}</span>`;
  }
  chart.subscribeCrosshairMove(p => {
    const rows = candles?.tf?.[tf] || [];
    if (!p || !p.time) { showOHLC(rows[rows.length - 1]); return; }
    showOHLC(rows.find(r => r[0] === p.time));
  });
  function drawLines() {
    const q = state?.quote;
    if (askLine) { series.removePriceLine(askLine); askLine = null; }
    if (q) askLine = series.createPriceLine({ price: q.ask, color: "#ef5350", lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: "Ask" });
    if (refLine) { series.removePriceLine(refLine); refLine = null; }
    if (ref) refLine = series.createPriceLine({ price: ref.price, color: "#b38cff", lineWidth: 1, lineStyle: 1, axisLabelVisible: true, title: "ref" });
  }
  document.querySelectorAll("#tfs button").forEach(b => b.onclick = () => {
    document.querySelectorAll("#tfs button").forEach(x => x.classList.toggle("on", x === b));
    tf = b.dataset.tf; drawCandles(false);
  });

  // ---------- toolbox tabs ----------
  document.querySelectorAll(".tbx-tabs button").forEach(b => b.onclick = () => {
    document.querySelectorAll(".tbx-tabs button").forEach(x => x.classList.toggle("on", x === b));
    document.querySelectorAll(".tbx").forEach(x => x.classList.toggle("on", x.id === "tab-" + b.dataset.tab));
  });

  // ---------- render snapshot ----------
  function render() {
    if (!state) return;
    const q = state.quote, a = state.account;
    const row = $("#mw-xau");
    if (q) {
      const dir = lastBid == null ? "" : q.bid > lastBid ? "up" : q.bid < lastBid ? "dn" : "";
      row.querySelector(".b").textContent = f3(q.bid); row.querySelector(".a").textContent = f3(q.ask);
      row.querySelector(".b").className = "b " + dir; row.querySelector(".a").className = "a " + dir;
      row.querySelector(".s").textContent = Math.round(q.spread * 100);
      row.querySelector(".t").textContent = fmtT.format(new Date(q.ts_ms));
      $("#oc-bid").textContent = f3(q.bid); $("#oc-ask").textContent = f3(q.ask);
      $("#oc-spread").textContent = `${Math.round(q.spread * 100)} pts · ${q.spread_bp} bp`;
      lastBid = q.bid;
    }
    // account strip (MT5 style)
    $("#acct").innerHTML = `<span>Balance:<b>${f2(a.balance)} USD</b></span><span>Equity:<b>${f2(a.equity)}</b></span>` +
      `<span>Margin:<b>${f2(a.margin)}</b></span><span>Free margin:<b>${f2(a.free_margin)}</b></span>` +
      `<span>Margin level:<b>${a.margin_level_pct == null ? "-" : f2(a.margin_level_pct) + "%"}</b></span>` +
      `<span>Floating P/L:<b>${pl(a.floating_pl)}</b></span><span>Leverage:<b>1:${a.leverage}*</b></span>` +
      `<span class="sim">SIMULATED MONEY</span>`;
    const pos = state.positions || [];
    $("#pos tbody").innerHTML = pos.length ? pos.map(p => `<tr><td>${esc(p.symbol)}</td><td>${p.ticket}</td><td>${esc(p.open_et)}</td><td>${esc(p.side)}</td><td>${p.lots.toFixed(2)}</td><td>${f3(p.open_price)}</td><td>${p.sl ? f3(p.sl) : "-"}</td><td>${p.tp ? f3(p.tp) : "-"}</td><td>${f3(p.price)}</td><td>${f2(p.commission)}</td><td>${f2(p.swap)}</td><td>${pl(p.profit)}</td></tr>`).join("")
      : `<tr class="empty"><td colspan="12">No open positions · ${esc(state.strategy?.label || "")}</td></tr>`;
    const h = (state.history || []).slice().reverse();
    $("#hist tbody").innerHTML = h.length ? h.map(d => `<tr><td>${esc(d.open_et)}</td><td>${d.ticket}</td><td>${esc(d.side)}</td><td>${d.lots.toFixed(2)}</td><td>${f3(d.open_price)}</td><td>${esc(d.close_et)}</td><td>${f3(d.close_price)}</td><td>${esc(d.reason)}</td><td>${f2(d.commission)}</td><td>${f2(d.swap)}</td><td>${pl(d.profit)}</td><td>${pl(d.net)}</td></tr>`).join("")
      : `<tr class="empty"><td colspan="12">No closed paper trades yet. Every trade shown here will come from the engine's append-only ledger.</td></tr>`;
    const st = state.gate?.stats || {};
    $("#hist-sum").innerHTML = `<span>Closed trades:<b>${st.n ?? 0}</b></span><span>Net total:<b>${pl(st.net_total ?? 0)}</b></span><span>Profit factor:<b>${st.pf ?? "-"}</b></span><span>Ledger:<b>${a.ledger_entries} entries · head ${esc(a.ledger_head)}</b></span><span class="sim">SIMULATED MONEY</span>`;
    // journal / experts
    const icon = s => s.startsWith("ledger") ? "▤" : s === "feed" ? "⚡" : s === "strategy" ? "⚙" : s === "trade" ? "⇄" : "ⓘ";
    const line = j => `<div><span class="ic">${icon(j.src)}</span><span class="t">${esc(j.et)}</span><span class="src">${esc(j.src)}</span><span class="m">${esc(j.text)}</span></div>`;
    const J = (state.journal || []).slice().reverse();
    $("#journal").innerHTML = J.map(line).join("") || "<div>empty</div>";
    const E = J.filter(j => ["strategy", "trade"].includes(j.src) || j.src === "ledger:open" || j.src === "ledger:close");
    $("#experts").innerHTML = (E.map(line).join("")) || `<div><span class="ic">⚙</span><span class="t">-</span><span class="src">strategy</span><span class="m">No expert attached: ${esc(state.strategy?.label)}</span></div>`;
    renderStrategy(); renderGate(); renderAbout(); renderMW(); renderStatus();
    drawLines();
  }

  function renderStrategy() {
    const s = state.strategy || {};
    const pill = { awaiting_validation: ["wait", "AWAITING VALIDATION"], empty: ["idle", "EMPTY"], refused: ["no", "REFUSED"], armed: ["ok", "ARMED"] }[s.state] || ["idle", (s.state || "-").toUpperCase()];
    const r = s.research || {};
    $("#st-body").innerHTML = (s.armed ? `<div class="st-flat" style="background:#0c2a26;border-color:#155e55;color:#7ff0dc"><span class="ic">✓</span>${esc(s.label)}</div>`
      : `<div class="st-flat"><span class="ic">⏸</span>${esc(s.label || "No validated strategy yet, HR is flat")}</div>`) +
      `<div class="kv"><span>Slot</span><span><span class="pill ${pill[0]}">${pill[1]}</span> ${s.enabled ? "enabled" : "disabled"}</span>` +
      `<span>Candidate</span><span>${esc(s.rule || "none")} ${s.rule_hash ? `<span class="muted">#${esc(s.rule_hash)}</span>` : ""}</span>` +
      `<span>Research</span><span>build ${r.build_done ? "✓ done" : "… pending"} · validate ${r.validate_done ? "✓ done" : "… pending"}</span>` +
      `<span>1h gold rule</span><span class="muted">on hold (Calvin's call)</span></div>` +
      (s.reasons?.length ? `<ul class="reasons">${s.reasons.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "");
    $(".algo").classList.toggle("off", !s.armed); $(".algo").classList.toggle("on", !!s.armed);
  }

  function renderGate() {
    const g = state.gate; if (!g) return;
    const fmt = v => v == null ? "-" : v === Infinity || v === "Infinity" ? "∞" : v;
    $("#gate").innerHTML = `<div class="gate-top"><b>Ready-for-real-money gate</b><span class="muted">${esc(g.version)} · pre-registered before any forward trade</span>` +
      `<div class="gate-bar"><i style="width:${(g.passed / g.total * 100).toFixed(0)}%"></i></div><b>${g.passed} / ${g.total}</b>` +
      `<span class="pill ${g.ready ? "ok" : "no"}">${g.ready ? "CRITERIA MET" : "NOT READY"}</span></div>` +
      `<div class="gate-row" style="color:var(--muted);font-size:11px"><span></span><span>Criterion (all net of spread, slippage, commission, swap)</span><span class="tg">Target</span><span class="c">Now</span></div>` +
      g.criteria.map(c => `<div class="gate-row"><span class="g">${c.pass ? "✅" : "⬜"}</span><span>${esc(c.label)}</span><span class="tg">${esc(fmt(c.target))}</span><span class="c">${esc(fmt(c.current))}</span></div>`).join("") +
      `<div class="gate-note">${esc(g.note)} Even when every line passes, live trading starts only after Calvin explicitly approves it, at the smallest size.</div>`;
  }

  function renderAbout() {
    const as = state.assumptions || {}, c = state.costs || {};
    $("#about").innerHTML = `<h4>Price feeds</h4><ul>` +
      `<li><b>Fills, Market Watch bid/ask:</b> ${esc(state.quote?.source || "Swissquote public BBO feed")}. Polled by the paper engine about every 5 s while the market is open. This page shows the engine's latest <i>published</i> snapshot (pushed about every 2 minutes; GitHub's CDN may add up to 5 minutes), with its age in the status bar.</li>` +
      `<li><b>Candles:</b> BID side. Dukascopy 1-minute candles and hourly tick files for history; the newest minutes, not yet published by Dukascopy, come from the engine's own Swissquote samples (drawn in lighter colours). Buckets are UTC-aligned; times shown in ET. Sources can differ by a few tenths of a dollar at the seam.</li>` +
      `<li><b>XAU ref (purple):</b> gold-api.com public price, fetched by your browser every 10 s. It is a single indicative mid price whose upstream source the provider does not disclose; it often differs from the Swissquote quote by a few dollars and is <i>never</i> used for fills, P/L or the gate.</li></ul>` +
      `<h4>Costs charged by the paper engine</h4><ul><li>Real bid/ask at fill + ${c.slippage_bp_per_side} bp/side slippage · commission ${c.fee_bp_per_side} bp/side · swap long ${c.swap_long_pct_per_year}%/yr, short ${c.swap_short_pct_per_year}%/yr, per 17:00 ET rollover (Wed ×3).</li></ul>` +
      `<h4>Assumptions (flagged)</h4><ul>${Object.entries(as).map(([k, v]) => `<li><code>${esc(k)}</code> ${esc(v)}</li>`).join("")}</ul>` +
      `<h4>Account</h4><ul><li>Simulated account opened ${esc(state.account.created_et)} with ${f2(state.account.starting_balance)} paper USD. Every number on this page is simulated.</li></ul>`;
  }

  function renderMW() {
    const rr = $("#mw-ref");
    if (ref) {
      rr.querySelector(".b").textContent = f2(ref.price);
      rr.querySelector(".t").textContent = fmtT.format(new Date(ref.updatedAt));
      rr.title = "gold-api.com indicative mid, not used for fills";
    } else rr.querySelector(".b").textContent = refErr ? "unavailable" : "…";
    const q = state?.quote;
    const age = q ? Date.now() - q.ts_ms : null;
    const mkt = state?.market;
    $("#mw-note").innerHTML = q
      ? `<b>XAUUSD</b> bid/ask: Swissquote via HR's paper engine, quote ${ago(age)} old${mkt && !mkt.open ? ` (market closed: ${esc(mkt.closed_reason)})` : ""}. Spread in points (0.01).<br><b>XAU ref</b><sup>i</sup>: gold-api.com live mid from your browser, ${ref ? ago(Date.now() - Date.parse(ref.updatedAt)) + " old" : refErr ? "unavailable" : "loading"}; indicative only.`
      : `Waiting for the engine snapshot…`;
    $("#mw-xau").classList.toggle("stale", age != null && age > 15 * 60_000);
  }

  function renderStatus() {
    const gen = state ? Date.now() - state.generated_ms : null;
    const led = stateErr ? "bad" : gen == null ? "" : gen < 8 * 60_000 ? "ok" : gen < 30 * 60_000 ? "warn" : "bad";
    $("#sb-feed").innerHTML = `<i class="led ${led}"></i>${stateErr ? "Snapshot fetch failed: " + esc(stateErr) : state ? "Engine snapshot via " + esc(via) : "Connecting…"}`;
    $("#sb-age").textContent = state ? `snapshot ${state.generated_et} · ${ago(gen)} ago` : "snapshot -";
    $("#sb-mkt").textContent = state ? (state.market.open ? "market open" : `market closed (${state.market.closed_reason})`) : "market -";
    $("#clock").textContent = fmtT.format(new Date()) + " ET";
  }

  // ---------- fetching ----------
  // The engine force-pushes ONE squashed commit to the `terminal-data` branch about every 2 minutes. To dodge
  // raw.githubusercontent.com's 5-minute branch cache we resolve the branch head sha (GitHub API, conditional
  // request: an unchanged head answers 304, which GitHub does not count against the 60/h anonymous limit) and
  // then read the immutable per-commit files. If the API is unavailable we fall back to the branch URL.
  const API_HEAD = "https://api.github.com/repos/ytubegit24/hr-war-room/branches/terminal-data";
  const RAW = "https://raw.githubusercontent.com/ytubegit24/hr-war-room/";
  let headSha = null, headEtag = null, lastCandlesSha = null, via = "";
  async function getJSON(url, bust) {
    const r = await fetch(bust ? url + (url.includes("?") ? "&" : "?") + "t=" + Date.now() : url, { cache: "no-store" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  }
  async function resolveBase() {
    if (qs.get("data")) { via = "custom"; return { base: DATA, sha: "custom-" + Math.floor(Date.now() / CANDLES_EVERY) }; }
    try {
      const h = headEtag ? { "If-None-Match": headEtag } : {};
      const r = await fetch(API_HEAD, { cache: "no-store", headers: h });
      if (r.status === 200) { const j = await r.json(); headSha = j.commit.sha; headEtag = r.headers.get("ETag"); }
      else if (r.status !== 304 || !headSha) throw new Error("HTTP " + r.status);
      via = "commit " + headSha.slice(0, 7);
      return { base: RAW + headSha + "/", sha: headSha };
    } catch (e) {
      // Fallback 1: the publisher also writes time-bucketed copies (snap/<unix/120>.json). A brand-new path
      // is not in the CDN cache yet, so the newest bucket that exists is fresh.
      const nowB = Math.floor(Date.now() / 120000);
      for (let k = 0; k < 8; k++) {
        const b = nowB - k;
        try {
          const r = await fetch(DATA + "snap/s" + b + ".json", { cache: "no-store" });
          if (r.ok) { via = "time bucket " + b; return { base: DATA + "snap/", bucket: b, sha: "b" + b, pre: await r.json() }; }
        } catch (_) { /* try older */ }
      }
      via = "branch (CDN may lag up to 5 min)";
      return { base: DATA, sha: "branch-" + Math.floor(Date.now() / CANDLES_EVERY), bust: true };
    }
  }
  async function refresh(first) {
    const { base, sha, bust, bucket, pre } = await resolveBase();
    const sName = bucket ? "s" + bucket + ".json" : "state.json", cName = bucket ? "c" + bucket + ".json" : "candles.json";
    try { const s = pre || await getJSON(base + sName, bust); if (!state || s.generated_ms >= state.generated_ms) state = s; stateErr = null; }
    catch (e) { stateErr = e.message; }
    render(); renderStatus();
    if (sha !== lastCandlesSha) {
      try { const c = await getJSON(base + cName, bust); if (!candles || c.generated_ms >= candles.generated_ms) { candles = c; drawCandles(!first); } lastCandlesSha = sha; }
      catch (e) { if (first) $("#ohlc").innerHTML = `<span class="stale">candles unavailable (${esc(e.message)})</span>`; }
    }
  }
  async function loadRef() {
    try {
      const r = await fetch(REF_URL, { cache: "no-store" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      if (typeof j.price !== "number" || !j.updatedAt) throw new Error("bad payload");
      ref = j; refErr = null;
    } catch (e) { refErr = e.message; }
    renderMW(); drawLines();
  }
  refresh(true); loadRef();
  setInterval(() => refresh(false), STATE_EVERY); setInterval(loadRef, REF_EVERY);
  setInterval(() => { renderStatus(); if (state) renderMW(); }, 1000);
})();
