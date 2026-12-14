/*
 * The "EVALS > VIBES" headline: ASCII art in a <pre>, one <span> per character.
 *
 * One requestAnimationFrame loop drives everything. Per-cell state lives in typed arrays, and the DOM is written only
 * when a cell's glyph or opacity actually changes. The loop pauses while the tab is hidden.
 *
 * - Entrance (once per load): t0 is 200 ms after the small line starts typing. Every non-space cell appears at
 *   t0 + x/width x 1300 ms + random 0-180 ms, fades in over 350 ms (CSS) and shows scramble glyphs until +420 ms, then
 *   settles. The credibility line fades in when the last cell has settled.
 * - Idle: a brightness band sweeps left to right every 5.2 s over the solid (█) cells, at most 30 fps.
 * - Hover ripple: solid cells within 7 (rows count 1.8x) of the cursor's cell scramble for 240 ms, starting
 *   distance x 28 ms after the trigger, then settle and stay on a 900 ms cooldown. A tap does the same.
 * - The wallpaper's snap-in runs the same ripple from the centre of the art, radius 12.
 * - Glyphs change on a fixed 80 ms rhythm per cell. Only scramble glyphs as wide as █ are used, so columns never move.
 * - Transition sweep: while the wallpaper's noise reveal runs, cells within 2 cells of its edge scramble, and cells
 *   it has passed are marked (blue in paint) so the wallpaper tints them with the incoming scene.
 * - Parallax: the drawn headline and the small / credibility lines move by -(mouse/viewport - 0.5) x 4 px, eased
 *   (0.12 per frame). Not on touch devices.
 * - prefers-reduced-motion: final state at once, nothing moves (no sweep scramble, no parallax).
 *
 * The <pre> is invisible (transparent text): it does layout and hover hit-testing only. What you see is drawn by the
 * wallpaper, from paint() below (see headlineBridge.js), so the letters go through the same bloom / CRT / grain.
 *
 * Dev: ?hl=<ms> freezes the headline that many ms after t0 (e.g. ?hl=600 for mid-entrance).
 */
import { ART_DESKTOP, ART_MOBILE } from "./headlineArt.js";
import { setHeadlineSource, clearHeadlineSource, notifyHeadline, getWallpaperState } from "./headlineBridge.js";

const SOLID = "█";
const EDGES = new Set(Array.from("╗╔╝╚═║"));
const SCRAMBLE_CANDIDATES = Array.from("Σσθλμπ∂#%&@*+=/");
const DESKTOP_MIN = 720;                       // container width for the one-line art
const FONT = { family: "JetBrains Mono", weight: 700, maxPx: 26, fill: 0.9, advance: 0.6 };

const TICK = 80;                               // ms between glyph changes of one cell
const ENTER = { delay: 200, sweep: 1300, jitter: 180, fadeMs: 350, scrambleMs: 420 };
const BAND = { period: 5200, base: 0.86, gain: 0.14, falloff: 5, fps: 30 };
const RIPPLE = { radius: 7, rowWeight: 1.8, msPerUnit: 28, scrambleMs: 240, cooldownMs: 900, snapRadius: 12 };
const SWEEP = { cells: 2 };                    // scramble band either side of the transition edge, in rows
const PARALLAX = { px: 4, ease: 0.12 };

// the wallpaper's reveal noise (GLYPH_FRAG h12 / vnoise / fbm), so the headline finds the same edge
const fract = (x) => x - Math.floor(x);
function h12(x, y) {
  let a = fract(x * 0.1031), b = fract(y * 0.1031), c = fract(x * 0.1031);
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d; b += d; c += d;
  return fract((a + b) * c);
}
function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = h12(ix, iy), b = h12(ix + 1, iy), c = h12(ix, iy + 1), d = h12(ix + 1, iy + 1);
  return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
}
function fbm(x, y) {
  let v = 0, a = 0.5;
  for (let i = 0; i < 4; i++) { v += a * vnoise(x, y); x = x * 2 + 7.3; y = y * 2 + 7.3; a *= 0.5; }
  return v;
}

const KIND_SPACE = 0, KIND_SOLID = 1, KIND_EDGE = 2;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function createEvalsHeadline({ pre, block, follow = [], onT0Ready, onCredVisible }) {
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const q = new URLSearchParams(location.search);
  const frozenAt = q.has("hl") ? Number(q.get("hl")) || 0 : null;     // ms after t0
  const still = reduce || frozenAt !== null;
  const touch = window.matchMedia?.("(hover: none), (pointer: coarse)").matches ?? false;
  const parallaxOn = !reduce && !touch;

  let scramble = SCRAMBLE_CANDIDATES;
  let variant = null, parts = [], spans = [], cells = [];
  let kind, real, cur, nx, cx, cy, showAt, settleAt, rStart, rEnd, nextTick, cooldown, opac, band, sweep, behind;
  let par = [0, 0], parTarget = [0, 0];               // parallax, CSS px
  let charW = 1, lineH = 1, artW = 1;
  let t0 = null, raf = 0, lastBand = -1e9, disposed = false, entranceDone = false;
  let pendingPointer = null;
  let version = 0, changed = false;                  // what the wallpaper draws: bump on every visible change
  const bump = () => { version++; changed = true; };

  // ---------- glyph widths: keep only scramble glyphs exactly as wide as █ ----------
  function filterScramble() {
    const c = document.createElement("canvas").getContext("2d");
    c.font = `${FONT.weight} 100px "${FONT.family}"`;
    const w = c.measureText(SOLID).width;
    scramble = SCRAMBLE_CANDIDATES.filter((g) => Math.abs(c.measureText(g).width - w) < 0.01);
    if (!scramble.length) scramble = [SOLID];
  }

  // ---------- DOM ----------
  function build() {
    const wide = block.clientWidth >= DESKTOP_MIN;
    const next = wide ? "desktop" : "mobile";
    if (next === variant) return false;
    variant = next;
    const blocks = wide ? [ART_DESKTOP] : ART_MOBILE;
    pre.textContent = "";
    parts = [];
    spans = [];
    const meta = [];
    blocks.forEach((rows, b) => {
      const part = document.createElement("div");
      part.className = "art-part";
      rows.forEach((row, r) => {
        const line = document.createElement("div");
        line.className = "art-row";
        Array.from(row).forEach((ch, c) => {
          const s = document.createElement("span");
          const k = ch === SOLID ? KIND_SOLID : EDGES.has(ch) ? KIND_EDGE : KIND_SPACE;
          s.className = k === KIND_SOLID ? "c s" : k === KIND_EDGE ? "c e" : "c w";
          s.textContent = ch;
          line.appendChild(s);
          spans.push(s);
          meta.push({ b, r, c, ch, k });
        });
        part.appendChild(line);
      });
      pre.appendChild(part);
      parts.push({ el: part, cols: Array.from(rows[0]).length, rows: rows.length });
    });
    const n = spans.length;
    kind = new Uint8Array(n);
    real = meta.map((m) => m.ch);
    cur = real.slice();
    nx = new Float32Array(n); cx = new Float32Array(n); cy = new Float32Array(n);
    showAt = new Float64Array(n); settleAt = new Float64Array(n);
    rStart = new Float64Array(n).fill(-1); rEnd = new Float64Array(n).fill(-1);
    nextTick = new Float64Array(n); cooldown = new Float64Array(n);
    opac = new Float32Array(n).fill(-1);
    band = new Float32Array(n).fill(-1);
    sweep = new Uint8Array(n);
    behind = new Uint8Array(n);
    showAt.fill(Infinity);                     // nothing shows (or ripples) until the entrance is scheduled
    settleAt.fill(Infinity);
    meta.forEach((m, i) => {
      kind[i] = m.k;
      m.i = i;
    });
    cells = meta;
    return true;
  }

  function measure() {
    const cols = Math.max(...parts.map((p) => p.cols));
    const width = block.clientWidth;
    // spec size, then nudged down (< 1 device px per column) so a column is a whole number of device pixels:
    // fractional columns leave faint antialiased seams between neighbouring █
    const dpr = window.devicePixelRatio || 1;
    const raw = Math.min(FONT.maxPx, (width * FONT.fill) / (cols * FONT.advance));
    const px = Math.max(1, Math.floor(raw * FONT.advance * dpr + 1e-6)) / (FONT.advance * dpr);
    pre.style.fontSize = `${px}px`;
    // rows a whole number of device pixels tall too (█ is taller than 1em, so it still fills the row)
    const rowPx = Math.round(px * dpr) / dpr;
    pre.style.setProperty("--row", `${rowPx}px`);
    // centring leaves each part at a fractional device pixel: shift it onto the pixel grid so every column edge is
    // crisp (fractional edges antialias into faint seams between neighbouring █)
    // (a relative offset, not a transform: a transform plus the row clip brings the row seams back)
    for (const p of parts) {
      p.el.style.left = p.el.style.top = "";
      const r = p.el.getBoundingClientRect();
      const fx = ((r.left * dpr) % 1 + 1) % 1, fy = ((r.top * dpr) % 1 + 1) % 1;
      const dx = fx > 0.5 ? 1 - fx : -fx, dy = fy > 0.5 ? 1 - fy : -fy;
      if (Math.abs(dx) > 0.001) p.el.style.left = `${dx / dpr}px`;
      if (Math.abs(dy) > 0.001) p.el.style.top = `${dy / dpr}px`;
    }
    // geometry from the layout: each part is centred on its own, rows are 1em apart
    const preBox = pre.getBoundingClientRect();
    const boxes = parts.map((p) => p.el.getBoundingClientRect());
    charW = boxes[0].width / parts[0].cols;
    lineH = rowPx;
    const left = Math.min(...boxes.map((b) => b.left)), right = Math.max(...boxes.map((b) => b.right));
    artW = right - left;
    for (const m of cells) {
      const bx = boxes[m.b];
      cx[m.i] = bx.left - preBox.left + (m.c + 0.5) * charW;
      cy[m.i] = bx.top - preBox.top + (m.r + 0.5) * lineH;
      nx[m.i] = (bx.left - left + (m.c + 0.5) * charW) / artW;
    }
    window.dispatchEvent(new Event("headline:layout"));
    bump();
    notifyHeadline();
  }

  // ---------- cell writes ----------
  function setGlyph(i, g) {
    if (cur[i] === g) return;
    cur[i] = g;
    spans[i].textContent = g;
    bump();
  }
  function setOpacity(i, o) {
    const v = Math.round(o * 100) / 100;
    if (opac[i] === v) return;
    opac[i] = v;
    spans[i].style.opacity = String(v);
  }
  // the band only exists in the wallpaper's drawing (paint), the <pre> stays transparent
  function setBand(i, o) {
    const v = Math.round(o * 100) / 100;
    if (band[i] === v) return;
    band[i] = v;
    bump();
  }
  function pick(i, now) {
    // a different glyph each tick; deterministic when frozen
    const r = still ? hash(i * 7.3 + Math.floor(now / TICK)) : Math.random();
    let g = scramble[Math.floor(r * scramble.length) % scramble.length];
    if (g === cur[i] && scramble.length > 1) g = scramble[(scramble.indexOf(g) + 1) % scramble.length];
    return g;
  }

  // ---------- entrance schedule ----------
  function schedule(start) {
    t0 = start;
    for (let i = 0; i < spans.length; i++) {
      if (kind[i] === KIND_SPACE) { showAt[i] = settleAt[i] = -Infinity; continue; }
      const jitter = (still ? hash(i + 0.37) : Math.random()) * ENTER.jitter;
      showAt[i] = t0 + nx[i] * ENTER.sweep + jitter;
      settleAt[i] = showAt[i] + ENTER.scrambleMs;
      nextTick[i] = showAt[i];
    }
  }
  function finalState() {
    for (let i = 0; i < spans.length; i++) {
      showAt[i] = settleAt[i] = -Infinity;
      setGlyph(i, real[i]);
      if (kind[i] !== KIND_SPACE) setOpacity(i, 1);
    }
    pre.classList.remove("entering");
    entranceDone = true;
    bump();
    notifyHeadline();
    onCredVisible?.();
  }

  // ---------- drawing for the wallpaper ----------
  // entrance fade of a cell, the same curve as the CSS fade it replaces (350 ms ease)
  function alphaAt(i, now) {
    if (showAt[i] === -Infinity) return 1;
    if (now < showAt[i]) return 0;
    const u = Math.min(1, (now - showAt[i]) / ENTER.fadeMs);
    return 0.5 - 0.5 * Math.cos(Math.PI * u);
  }
  // red = █ (x band) and scrambled glyphs, green = box-drawing shadow cells. Cell edges are snapped to device pixels so
  // neighbouring cells meet without seams.
  function paint(ctx, dpr) {
    const now = clock();
    const w = ctx.canvas.width, h = ctx.canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${FONT.weight} ${(lineH * dpr).toFixed(2)}px "${FONT.family}", monospace`;
    for (let i = 0; i < spans.length; i++) {
      if (kind[i] === KIND_SPACE) continue;
      const a = alphaAt(i, now);
      if (a <= 0) continue;
      const blue = behind[i] ? 255 : 0;
      if (cur[i] !== real[i]) {
        ctx.fillStyle = `rgb(${Math.round(255 * a)},0,${blue})`;
        ctx.fillText(cur[i], cx[i] * dpr, cy[i] * dpr);
        continue;
      }
      const x0 = Math.round((cx[i] - charW / 2) * dpr), x1 = Math.round((cx[i] + charW / 2) * dpr);
      const y0 = Math.round((cy[i] - lineH / 2) * dpr), y1 = Math.round((cy[i] + lineH / 2) * dpr);
      if (kind[i] === KIND_SOLID) {
        const v = a * (band[i] >= 0 ? band[i] : 1);
        ctx.fillStyle = `rgb(${Math.round(255 * v)},0,${blue})`;
      } else ctx.fillStyle = `rgb(0,${Math.round(255 * a)},${blue})`;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    ctx.globalCompositeOperation = "source-over";
  }
  const source = {
    get version() { return version; },
    get parallax() { return par; },
    rect: () => pre.getBoundingClientRect(),
    paint,
  };

  // ---------- ripple ----------
  function ripple(px, py, radius, now) {
    if (still || !spans.length) return;
    // the cell under the point (nearest centre), in grid units
    let best = -1, bd = Infinity;
    for (let i = 0; i < spans.length; i++) {
      const d = (cx[i] - px) ** 2 + (cy[i] - py) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    const c0 = cx[best] / charW, r0 = cy[best] / lineH;
    for (let i = 0; i < spans.length; i++) {
      if (kind[i] !== KIND_SOLID || now < settleAt[i] || now < cooldown[i]) continue;   // entrance not finished / cooling
      const dist = Math.hypot(cx[i] / charW - c0, (cy[i] / lineH - r0) * RIPPLE.rowWeight);
      if (dist > radius) continue;
      rStart[i] = now + dist * RIPPLE.msPerUnit;
      rEnd[i] = rStart[i] + RIPPLE.scrambleMs;
      nextTick[i] = rStart[i];
      cooldown[i] = rEnd[i] + RIPPLE.cooldownMs;
    }
    kick();
  }

  // ---------- loop ----------
  const clock = () => (frozenAt !== null && t0 !== null ? t0 + frozenAt : performance.now());

  function frame() {
    raf = 0;
    if (disposed || document.hidden) return;
    const now = clock();
    if (pendingPointer) {
      ripple(pendingPointer[0], pendingPointer[1], RIPPLE.radius, now);
      pendingPointer = null;
    }
    let busy = false;
    if (t0 !== null && !entranceDone) {
      if (frozenAt === null) bump();                                      // the fade moves every frame
      let left = 0;
      for (let i = 0; i < spans.length; i++) {
        if (kind[i] === KIND_SPACE) continue;
        if (now < showAt[i]) { left++; continue; }
        if (frozenAt !== null) {
          // a frozen frame cannot run the CSS fade: write where it would be
          const u = Math.min(1, (now - showAt[i]) / ENTER.fadeMs);
          setOpacity(i, u < 1 ? 0.5 - 0.5 * Math.cos(Math.PI * u) : 1);
        } else setOpacity(i, 1);
        if (now < settleAt[i]) left++;
      }
      if (!left && now >= t0 + ENTER.sweep + ENTER.jitter + ENTER.fadeMs) {
        entranceDone = true;
        onCredVisible?.();                                                // the sweep is complete
        // let the first band values ease in with the fade transition, then drop it
        setTimeout(() => pre.classList.remove("entering"), ENTER.fadeMs + 50);
      }
      busy = true;
    }

    // transition sweep: the wallpaper's reveal edge, evaluated at each cell centre
    const ws = getWallpaperState();
    if (ws.trans && !reduce && spans.length) {
      const { origin, r, time } = ws.trans;
      const box = pre.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, aspect = vw / vh;
      const halfBand = (SWEEP.cells * lineH) / vh;                      // 2 rows, in the reveal's (height) units
      const edge = r - 0.04;                                            // the reveal switches at mask 0.5
      for (let i = 0; i < spans.length; i++) {
        if (kind[i] === KIND_SPACE) continue;
        const u = (box.left + cx[i]) / vw, v = 1 - (box.top + cy[i]) / vh;
        const d = Math.hypot((u - origin[0]) * aspect, v - origin[1]) + (fbm(u * 5 + time * 0.5, v * 5 + time * 0.5) - 0.5) * 0.35;
        const sw = Math.abs(d - edge) < halfBand ? 1 : 0, bh = d < edge ? 1 : 0;
        if (sw && !sweep[i]) nextTick[i] = now;
        if (sw !== sweep[i] || bh !== behind[i]) { sweep[i] = sw; behind[i] = bh; bump(); }
      }
      busy = true;
    } else if (sweep && (sweep.includes(1) || behind.includes(1))) {
      sweep.fill(0);
      behind.fill(0);
      bump();
    }
    // parallax: eased toward the cursor, the drawn headline and the DOM lines together
    if (parallaxOn) {
      const nx0 = par[0] + (parTarget[0] - par[0]) * PARALLAX.ease, ny0 = par[1] + (parTarget[1] - par[1]) * PARALLAX.ease;
      if (Math.abs(nx0 - par[0]) > 0.001 || Math.abs(ny0 - par[1]) > 0.001) {
        par = [nx0, ny0];
        const t = `translate(${nx0.toFixed(3)}px, ${ny0.toFixed(3)}px)`;
        for (const el of follow) if (el) el.style.transform = t;
        changed = true;                                                 // the wallpaper reads par; no repaint needed
        busy = true;
      }
    }

    // glyphs: scrambling cells change on their own 80 ms rhythm
    for (let i = 0; i < spans.length; i++) {
      if (kind[i] === KIND_SPACE) continue;
      const entering = now >= showAt[i] && now < settleAt[i];
      const rippling = (now >= rStart[i] && now < rEnd[i]) || sweep[i] === 1;
      if (entering || rippling) {
        busy = true;
        if (now >= nextTick[i]) {
          setGlyph(i, pick(i, now));
          nextTick[i] += TICK * Math.max(1, Math.ceil((now - nextTick[i] + 1) / TICK));
        }
      } else if (now >= showAt[i]) {
        if (cur[i] !== real[i]) setGlyph(i, real[i]);
        if (rStart[i] > now) busy = true;                                  // ripple scheduled, not started
      }
    }

    // idle band over the solid cells, at most 30 fps (the loop keeps running between band steps)
    if (entranceDone && !still) busy = true;
    if (entranceDone && !still && now - lastBand >= 1000 / BAND.fps - 1) {
      lastBand = now;
      const pos = -0.2 + 1.4 * ((now % BAND.period) / BAND.period);
      for (let i = 0; i < spans.length; i++) {
        if (kind[i] !== KIND_SOLID) continue;
        setBand(i, BAND.base + BAND.gain * Math.max(0, 1 - Math.abs(nx[i] - pos) * BAND.falloff));
      }
      busy = true;
    }
    if (changed) { changed = false; notifyHeadline(); }
    if (busy || frozenAt !== null) raf = requestAnimationFrame(frame);
  }
  function kick() {
    if (!raf && !disposed && !document.hidden) raf = requestAnimationFrame(frame);
  }

  // ---------- events ----------
  const local = (e) => {
    const r = pre.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const onMove = (e) => {
    if (e.pointerType === "touch") return;
    pendingPointer = local(e);
    kick();
  };
  const onDown = (e) => {
    if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
    pendingPointer = local(e);
    kick();
  };
  const onSnap = () => {
    if (!entranceDone || still) return;
    const r = pre.getBoundingClientRect();
    ripple(r.width / 2, r.height / 2, RIPPLE.snapRadius, clock());
  };
  const onVis = () => { if (!document.hidden) kick(); };
  const onWinMove = (e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    parTarget = [-(e.clientX / window.innerWidth - 0.5) * PARALLAX.px, -(e.clientY / window.innerHeight - 0.5) * PARALLAX.px];
    kick();
  };
  if (parallaxOn) window.addEventListener("pointermove", onWinMove, { passive: true });
  let resizeRaf = 0;
  const onResize = () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      if (build()) {
        // switched between the one-line and the stacked art: show the new one settled
        measure();
        finalState();
        kick();
      } else measure();
    });
  };
  pre.addEventListener("pointermove", onMove);
  pre.addEventListener("pointerdown", onDown);
  window.addEventListener("ascii:snapin", onSnap);
  document.addEventListener("visibilitychange", onVis);
  window.addEventListener("resize", onResize);

  // ---------- start ----------
  let fontsReady = false, startWanted = null;
  build();
  measure();
  setHeadlineSource(source);                                   // the size does not depend on the font: set it before first paint
  if (!reduce) pre.classList.add("entering");
  (async () => {
    try { await document.fonts.load(`${FONT.weight} 26px "${FONT.family}"`, `${SOLID}╗Σ∂`); } catch { /* measure anyway */ }
    if (disposed) return;
    fontsReady = true;
    filterScramble();
    measure();
    if (reduce) { finalState(); return; }
    if (startWanted !== null) begin(startWanted);
  })();

  function begin(at) {
    schedule(at);
    onT0Ready?.(t0);
    kick();
  }

  return {
    // the small line started typing at `at` (performance.now() time): t0 is 200 ms later
    typingStarted(at = performance.now()) {
      const start = at + ENTER.delay;
      if (fontsReady) begin(start);
      else startWanted = start;
    },
    reduce,
    frozen: frozenAt !== null,
    destroy() {
      disposed = true;
      clearHeadlineSource(source);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeRaf);
      pre.removeEventListener("pointermove", onMove);
      pre.removeEventListener("pointerdown", onDown);
      window.removeEventListener("ascii:snapin", onSnap);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onWinMove);
    },
  };
}
