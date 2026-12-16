// ASCII cinema wallpaper.
// Five short video clips drawn as a dense grid of tiny glyphs (4px) behind the desktop UI. At rest it reads
// like a photograph with a fine texture. A "snap-focus" camera cuts in on a subject (the glyphs - maths, ML and
// NLP expressions - become readable and the background re-exposes darker), pans to a second point, snaps back
// out. Scenes change with a noise-edged reveal.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { getHeadlineSource, onHeadlineChange, setWallpaperState } from "./headlineBridge.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { Pass, FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import "@fontsource/jetbrains-mono/600.css";
import "@fontsource/noto-sans-math/400.css";
import "@fontsource/stix-two-math/400.css";

/* ------------------------------------------------------------------ */
/* Configuration                                                       */
/* ------------------------------------------------------------------ */

const BASE = (import.meta.env && import.meta.env.BASE_URL) || "/";
const DPR_CAP = 1.5;
const REST_CELL = 4;      // CSS px, cell height at rest (width = 0.6x)
const MAX_ZOOM = 3.2;     // end of the hold (12.8px cells)
const MAX_CELL = 18;      // CSS px, size the atlas tiles are drawn for
const SCENE_SECONDS = 6.0;
const TRANSITION_START = 5.4;
const TRANSITION_SECONDS = 0.6;
const PRELOAD_LEAD = 0.8; // start the next clip this long before its transition
const CLIP_START = 1.0;   // seconds into each clip
// light, edgeless scrim behind the headline text, sized to the actual line boxes (small line, art, credibility line)
const SCRIM = 0.14;        // constant, every scene
const SCRIM_PHONE = 0.1;   // < 700px wide
const SCRIM_PAD = 16;      // CSS px past the outermost text where the scrim reaches zero
const SCRIM_FALL_MIN = 60; // CSS px; the fade is 50% of the scrim's smaller half-size, at least this
const HEAD_CELL = 5;       // CSS px, height of the headline's own glyph grid (width 0.6x), fixed on screen
const HEAD_DILATE = 8;     // CSS px, how far around the headline letters the wallpaper is darkened
const HEAD_DARKEN = 0.18;  // how much the wallpaper darkens around the headline letters
const SCENE_LIGHT = 0.12;  // headline brightness gain next to the scene's brightest spot (auto-focus point)
const LIGHT_EASE = 0.6;    // s, smoothing of the light position
const LIGHT_OFF = typeof location !== "undefined" && new URLSearchParams(location.search).get("light") === "0"; // dev: ?light=0
const SCRIM_OFF = typeof location !== "undefined" && new URLSearchParams(location.search).get("scrim") === "0"; // dev: ?scrim=0
const HIT = { seconds: 0.22, splitPx: 3, shakePx: [2, 3], shakeStep: 0.06 }; // snap hit on the headline
const GLYPH_GAIN = 2.2;   // glyph strokes cover ~1/3 of a cell, so they are drawn brighter than the source
const UNDERLAY_ZOOMED = 0.12;  // glyphs dominate while the camera is in close
const LEVEL_TARGET = 0.95, LEVEL_MAX_GAIN = 2.5;

// CRT post-processing on the wallpaper canvas only (the desktop UI is never touched). Tune here.
export const EFFECTS = {
  // wide soft glow of the clip's brightest 10% (threshold = its 90th-percentile luminance), tinted toward each pixel's colour
  halation: { on: true, strength: 0.35, radiusPx: 24, tint: 0.5 },
  // blend of the previous frame; the old frame is darkened so trails die out within ~150ms
  persistence: { on: true, mix: 0.22, decay: 0.92 },
  // multiply by base + depth * sin(y * PI / 2) at device resolution, scrolling 1px every scrollSeconds
  scanlines: { on: true, opacity: 0.5, base: 0.92, depth: 0.08, scrollSeconds: 0.5 },
  // barrel distortion plus a soft dark rounded-corner vignette
  curvature: { on: true, barrel: 0.02, cornerRadius: 0.05, cornerSoftness: 0.03, vignette: 0.3 },
  // radial RGB split: 0 at the centre, edgePx at the edges
  chromatic: { on: true, edgePx: 1.5 },
  // only during the 0.6s scene reveal: tearing bands, red-channel bleed and a rolling tracking bar
  glitch: { on: true, bands: 3, bandOffsetPx: 8, bleedPx: 3, trackingBar: true },
};

const join = (exprs) => {
  const unit = exprs.join(" ") + " ";
  let s = unit;
  while (s.length < 4000) s += unit;
  return s;
};

// highlight (optional): grade for the scene's bright areas, brightness kept.
//   warmth 0..1 pulls them toward gold, saturation multiplies their colour, from = luminance where it starts.
// path: snap target A and pan target B, screen UV of the wide frame with the origin top-left.
// hold: multiplier on the hold length (the difference comes out of the second wide segment)
// maxZoom: zoom at the end of the hold (detailed subjects need less to stay recognisable)
// path is only a fallback now: at each snap-in, auto-focus picks A (and B) from the current video frame
// autoFocus.prefer: "warm" ranks cells by brightness x warmth (orange city lights over a blue-white glare)
const SCENES = [
  {
    name: "aurora",
    file: "scene1-aurora.mp4",
    path: { A: [0.38, 0.51], B: [0.62, 0.5] }, hold: 1.0, maxZoom: 3.2, // brightest curtain -> along the band (given 0.40,0.48 / 0.63,0.42: above the band)
    floor: 0.06, black: 0.02, underlay: 0.65,
    corpus: join(["P(A|B)=P(B|A)P(A)/P(B)", "N(μ,σ²)", "E[X]=Σx·p(x)", "Var(X)=E[X²]−E[X]²", "p(x|θ)", "H(p)=−Σp·log p",
      "KL(p‖q)", "σ=√Var", "z=(x−μ)/σ", "ρ(X,Y)", "L(θ)=Πp(xᵢ|θ)"]),
  },
  {
    name: "city",
    file: "scene2-city.mp4",
    path: { A: [0.7, 0.7], B: [0.2, 0.3] }, hold: 0.85, maxZoom: 2.4, // headlight flares -> neon signs, top-left (given A 0.62,0.72: dark gap)
    floor: 0.06, black: 0.02, underlay: 0.55,
    corpus: join(["softmax(QK^T/√d)V", "Attn(Q,K,V)", "p(w_t|w_<t)", "tf·idf", "cos(u,v)=u·v/‖u‖‖v‖", "BLEU",
      "perplexity=exp(H)", "LayerNorm(x+Attn(x))", "embed(token)", "argmax_y P(y|x)"]),
  },
  {
    name: "ocean",
    file: "scene3-ocean.mp4",
    path: { A: [0.49, 0.24], B: [0.5, 0.38] }, hold: 1.1, maxZoom: 3.2, // the sun -> down the glitter path
    floor: 0.06, black: 0.02, underlay: 0.55,
    corpus: join(["θ←θ−η∇L", "∂L/∂w", "m←β₁m+(1−β₁)g", "v←β₂v+(1−β₂)g²", "L=−Σy·log ŷ", "ReLU(x)=max(0,x)",
      "σ(x)=1/(1+e^−x)", "‖w‖₂²", "λ·Ω(w)"]),
  },
  {
    name: "earth",
    file: "scene4-earth.mp4",
    path: { A: [0.6, 0.29], B: [0.48, 0.38] }, hold: 1.0, maxZoom: 2.2, autoFocus: { prefer: "warm" }, // brightest city lights (warm: skip the blue-white sun glare) -> toward the lit rim (given A 0.62,0.36: south of them)
    floor: 0.0, black: 0.06, underlay: 0.6,
    corpus: join(["y=Wx+b", "ŷ=f(x;θ)", "MSE=1/n·Σ(y−ŷ)²", "R²", "P(y=1|x)", "k-means", "PCA: Σ=UΛU^T", "x̄=1/n·Σxᵢ", "n→∞"]),
  },
  {
    name: "black hole",
    file: "scene5-blackhole.mp4",
    path: { A: [0.62, 0.52], B: [0.55, 0.45] }, hold: 1.15, maxZoom: 2.0, // bright side of the disk -> toward the shadow
    highlight: { warmth: 0.6, saturation: 1.4, from: 0.45 }, // the clip's inner disk is pale cream: push it to gold
    floor: 0.0, black: 0.06, underlay: 0.6,
    corpus: join(["e^{iπ}+1=0", "lim_{n→∞}(1+1/n)^n=e", "∫e^{−x²}dx=√π", "∇·F", "∂²u/∂t²=c²∇²u", "Σ1/n²=π²/6",
      "det(A−λI)=0", "∞", "∮", "ℵ₀"]),
  },
];

// ASCII stand-ins for characters no installed font can draw (applied until everything is drawable)
const FALLBACKS = {
  "x̄": "x_bar", "ᵢ": "_i", "₀": "0", "₁": "1", "₂": "2", "²": "^2", "‖": "||", "∮": "∫", "∫": "int", "ℵ": "aleph",
  "ŷ": "y^", "√": "sqrt", "Σ": "sum", "Π": "prod", "∇": "grad", "∂": "d", "∞": "inf", "θ": "theta", "σ": "sigma",
  "μ": "mu", "η": "eta", "λ": "lambda", "ρ": "rho", "β": "beta", "π": "pi", "Λ": "Lambda", "Ω": "Omega", "·": "*",
  "−": "-", "←": "<-", "→": "->",
};

/* ------------------------------------------------------------------ */
/* Timing                                                              */
/* ------------------------------------------------------------------ */

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const expoInOut = (x) =>
  x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2;

const easeInQuad = (x) => x * x;
const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const easeInOutSine = (x) => -(Math.cos(Math.PI * x) - 1) / 2;
const mix2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// snap-focus camera. Returns zoom, focus (image point, wide-frame UV, top-left origin), anchor (where that point
// sits on screen) and the radial snap blur. The image is sampled at uv = focus + (screen - anchor) / zoom.
// Segments: wide drift, anticipation, snap in (subject recomposed to COMPOSE), settle, hold + pan, snap out, wide.
const SHOT = { wide: 1.3, anticipation: 0.12, snapIn: 0.2, settle: 0.28, hold: 2.4, snapOut: 0.3, blur: 0.035 };
const COMPOSE = [0.5, 0.68];  // composition point: below the headline, above the dock
const OVERSCAN = 1 / 0.97;    // constant 3% overscan so the 0.97 pull-back still stays inside the clip
function shot(scene, tau, path = scene.path) {
  const C0 = [0.5, 0.5], { A, B } = path;
  const zMax = scene.maxZoom || 3.2, zSnap = zMax * (2.8 / 3.2), zSettle = zMax * (2.6 / 3.2);
  const hold = SHOT.hold * (scene.hold || 1);
  const t1 = SHOT.wide, t2 = t1 + SHOT.anticipation, t3 = t2 + SHOT.snapIn, t4 = t3 + SHOT.settle;
  const t5 = t4 + hold, t6 = t5 + SHOT.snapOut;
  const drift = mix2(C0, A, 0.01);                      // wide frame creeps 1% toward the subject
  if (tau < t1) { const u = tau / t1; return { zoom: 1 + 0.03 * u, focus: mix2(C0, A, 0.01 * u), anchor: C0, blur: 0 }; }
  if (tau < t2) return { zoom: 1.03 + (0.97 - 1.03) * easeInQuad((tau - t1) / (t2 - t1)), focus: drift, anchor: C0, blur: 0 };
  if (tau < t3) {
    // A starts where it currently is on screen and is carried to COMPOSE while the zoom snaps in
    const u = (tau - t2) / (t3 - t2), e = easeOutExpo(u);
    const startA = [0.5 + (A[0] - drift[0]) * 0.97, 0.5 + (A[1] - drift[1]) * 0.97];
    return { zoom: 0.97 + (zSnap - 0.97) * e, focus: A, anchor: mix2(startA, COMPOSE, e), blur: SHOT.blur * Math.sin(Math.PI * u) };
  }
  if (tau < t4) return { zoom: zSnap + (zSettle - zSnap) * easeOutBack((tau - t3) / (t4 - t3)), focus: A, anchor: COMPOSE, blur: 0 };
  if (tau < t5) { const u = (tau - t4) / hold; return { zoom: zSettle + (zMax - zSettle) * u, focus: mix2(A, B, easeInOutSine(u)), anchor: COMPOSE, blur: 0 }; }
  if (tau < t6) {
    // B returns to its natural wide-frame position as the zoom snaps out (ends exactly on the wide frame)
    const u = (tau - t5) / (t6 - t5), e = expoInOut(u);
    return { zoom: zMax + (1 - zMax) * e, focus: B, anchor: mix2(COMPOSE, B, e), blur: SHOT.blur * Math.sin(Math.PI * u) };
  }
  const u = clamp01((tau - t6) / Math.max(0.1, TRANSITION_START - t6));
  return { zoom: 1 + 0.01 * u, focus: C0, anchor: C0, blur: 0 };  // wide again, slow drift into the transition
}

// auto-focus: from the current video frame (as framed on screen), find the subject A and a pan target B.
// 64x36 grid, 3x3 blur, 6% edge margin ignored, brightest 2% of cells. A is the luminance-weighted centroid of
// the brightest cluster of those cells (the centroid of all of them can fall between two clusters, on dark
// ground). B = A + 40% toward the second-brightest cluster if it is more than 0.15 away, else A + (0.06, -0.03).
const AF = { w: 64, h: 36, margin: 0.06, top: 0.02, minDist: 0.15, toward: 0.4, nudge: [0.06, -0.03] };
const afCanvas = typeof document !== "undefined" ? document.createElement("canvas") : null;
const SNAP_START = SHOT.wide + SHOT.anticipation;

// "ascii:snapin" {index, name} on window at the start of each snap-in (the headline ripples on it)
function emitSnapIn(index) {
  window.dispatchEvent(new CustomEvent("ascii:snapin", { detail: { index, name: SCENES[index].name } }));
}

function autoFocus(v, cover, aspect, prefer) {
  try {
    const { w, h } = AF, vw = v.videoWidth, vh = v.videoHeight;
    if (!vw || !vh) return null;
    afCanvas.width = w;
    afCanvas.height = h;
    const g = afCanvas.getContext("2d", { willReadFrequently: true });
    const sw = vw * cover[0], sh = vh * cover[1];          // the part of the clip that is on screen (cover-fit)
    g.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    const L = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const r = d[i * 4] / 255, gg = d[i * 4 + 1] / 255, b = d[i * 4 + 2] / 255;
      L[i] = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
      if (prefer === "warm") L[i] *= Math.min(1, Math.max(0, (r - b) / 0.25)); // orange counts, blue-white does not
    }
    const Bl = new Float32Array(w * h);                    // 3x3 box blur
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let sum = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && xx < w && yy >= 0 && yy < h) { sum += L[yy * w + xx]; n++; }
      }
      Bl[y * w + x] = sum / n;
    }
    const mx = Math.ceil(w * AF.margin), my = Math.ceil(h * AF.margin);
    const inside = (x, y) => x >= mx && x < w - mx && y >= my && y < h - my;
    const vals = [];
    for (let y = my; y < h - my; y++) for (let x = mx; x < w - mx; x++) vals.push(Bl[y * w + x]);
    vals.sort((a, b) => b - a);
    const thr = vals[Math.max(0, Math.round(vals.length * AF.top) - 1)];
    // clusters of the brightest cells (8-connected)
    const label = new Int32Array(w * h).fill(-1);
    const clusters = [];
    for (let y = my; y < h - my; y++) for (let x = mx; x < w - mx; x++) {
      const i0 = y * w + x;
      if (Bl[i0] < thr || label[i0] >= 0) continue;
      const c = { wsum: 0, x: 0, y: 0 }, stack = [i0];
      label[i0] = clusters.length;
      while (stack.length) {
        const i = stack.pop(), cx = i % w, cy = (i - cx) / w, wgt = Bl[i];
        c.wsum += wgt; c.x += wgt * (cx + 0.5) / w; c.y += wgt * (cy + 0.5) / h;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = cx + dx, yy = cy + dy, j = yy * w + xx;
          if (inside(xx, yy) && label[j] < 0 && Bl[j] >= thr) { label[j] = clusters.length; stack.push(j); }
        }
      }
      clusters.push(c);
    }
    if (!clusters.length) return null;
    clusters.sort((a, b) => b.wsum - a.wsum);
    const centroid = (c) => [c.x / c.wsum, c.y / c.wsum];
    const A = centroid(clusters[0]);
    let B = [A[0] + AF.nudge[0], A[1] + AF.nudge[1]];
    if (clusters[1]) {
      const C2 = centroid(clusters[1]);
      if (Math.hypot((C2[0] - A[0]) * aspect, C2[1] - A[1]) > AF.minDist) B = mix2(A, C2, AF.toward);
    }
    return { A, B };
  } catch {
    return null; // e.g. a frame that cannot be read yet: keep the configured path
  }
}

// keep the sampled area inside the clip: cover is the shader's cover scale (texture = (uv - 0.5) * cover + 0.5)
function clampFocus(focus, anchor, zoom, cover) {
  return [0, 1].map((i) => {
    const half = 0.5 / cover[i];                         // clip extends 0.5 +- half in wide-frame UV
    const lo = 0.5 - half + anchor[i] / zoom, hi = 0.5 + half - (1 - anchor[i]) / zoom;
    return lo <= hi ? Math.min(hi, Math.max(lo, focus[i])) : 0.5;
  });
}

/* ------------------------------------------------------------------ */
/* Shaders                                                             */
/* ------------------------------------------------------------------ */

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// shared by the glyph and underlay passes
// three uploads video textures without sRGB decoding (it leaves that to its built-in materials), so a
// custom shader reads the display-referred values exactly as they are
const VIDEO_GLSL = /* glsl */ `
  // camera: the image point 'focus' sits at screen point 'anchor', magnified by 'zoom'; then object-fit: cover
  vec3 video(sampler2D t, vec2 cover, vec2 focus, vec2 anchor, float zoom, float gain, vec2 suv) {
    vec2 uv = focus + (suv - anchor) / zoom;
    return texture2D(t, (uv - 0.5) * cover + 0.5).rgb * gain;   // gain: per-clip level normalisation
  }
`;

// quarter-resolution copy of one scene for the blurred underlay
const SOURCE_FRAG = /* glsl */ `
  uniform sampler2D tVideo;
  uniform vec2 uCover;
  uniform vec2 uFocus;
  uniform vec2 uAnchorS;
  uniform float uZoom;
  uniform float uGain;
  varying vec2 vUv;
  ${VIDEO_GLSL}
  void main() { gl_FragColor = vec4(video(tVideo, uCover, uFocus, uAnchorS, uZoom, uGain, vUv), 1.0); }
`;

// separable gaussian, sigma ~1.5 quarter-res px (~6 screen px)
const BLUR_FRAG = /* glsl */ `
  uniform sampler2D tSrc;
  uniform vec2 uDir;
  varying vec2 vUv;
  void main() {
    float w[5]; w[0] = 1.0; w[1] = 0.8007; w[2] = 0.4111; w[3] = 0.1353; w[4] = 0.0286;
    vec3 c = texture2D(tSrc, vUv).rgb * w[0];
    for (int i = 1; i < 5; i++) c += (texture2D(tSrc, vUv + uDir * float(i)).rgb + texture2D(tSrc, vUv - uDir * float(i)).rgb) * w[i];
    gl_FragColor = vec4(c / 3.7514, 1.0);
  }
`;

const GLYPH_FRAG = /* glsl */ `
  uniform sampler2D tVidA;     // current (outgoing) scene
  uniform sampler2D tVidB;     // incoming scene, transitions only
  uniform sampler2D tBlurA;
  uniform sampler2D tBlurB;
  uniform vec2 uCoverA;
  uniform vec2 uCoverB;
  uniform vec2 uFocusA;        // vUv space (origin bottom-left)
  uniform vec2 uFocusB;
  uniform float uZoom;         // zoom of scene A incl. overscan (scene B is always at rest)
  uniform float uRestZoom;     // the rest zoom (overscan only)
  uniform float uZp;           // exposure-focus amount: clamp((zoom - 1) / 1.6, 0, 1)
  uniform vec3 uHiA, uHiB;     // per-scene highlight grade: warmth, saturation, start luminance
  uniform vec2 uAnchorS;       // screen position (vUv) of scene A's focus
  uniform float uGainA, uGainB; // per-clip level normalisation
  uniform float uFloorA, uFloorB, uBlackA, uBlackB, uUnderA, uUnderB;
  uniform sampler2D tAtlas;
  uniform float uAtlasRows;
  uniform sampler2D tCorpusA;
  uniform sampler2D tCorpusB;
  uniform float uLenA, uLenB;
  uniform float uCols;         // columns at rest: fixed, so a cell keeps its character while it grows
  uniform float uScroll;       // floor(time * 1.5)
  float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
  uniform vec2 uCell;          // cell size, device px
  uniform vec2 uAnchor;        // grid origin, device px: the screen point the camera zooms around
  uniform vec2 uRes;
  uniform float uTrans;        // 1 during a transition
  uniform vec2 uOrigin;        // reveal origin (vUv)
  uniform float uR;            // reveal radius
  uniform float uTime;
  // the headline, drawn into the wallpaper (see headlineBridge.js): screen space, never zoomed by the camera
  uniform sampler2D tHead;     // r = █ and scrambled glyphs, g = box-drawing shadow cells
  uniform vec4 uHeadRect;      // x, y (bottom-left), w, h in device px
  uniform float uHeadOn;
  uniform vec2 uHeadCell;      // fixed glyph grid inside the headline, device px
  uniform float uHeadCols;
  uniform float uHeadDil;      // the wallpaper darkens this far around the letters, device px
  uniform sampler2D tSceneCol; // 1x1: the wallpaper's average colour behind the headline, smoothed over 0.5 s
  uniform sampler2D tSceneColB;// the same for the incoming scene, during transitions
  uniform float uHeadTrans;    // 1 during a transition: blue in tHead marks cells the reveal has passed (new tint)
  uniform vec2 uHeadShift;     // device px (GL): parallax + snap shake, moves only the headline
  uniform float uHit;          // snap hit, 1 at the hit, decaying to 0 (easeOutCubic over 220 ms)
  uniform float uHitSplit;     // RGB split, device px
  uniform vec2 uLight;         // scene light: the auto-focus point on screen, device px (GL)
  uniform float uLightNorm;    // distance at which the light has faded out: the headline's width
  uniform float uLightAmt;     // 0.12
  varying vec2 vUv;

  const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
  ${VIDEO_GLSL}
  float h12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * vnoise(p); p = p * 2.0 + 7.3; a *= 0.5; } return v; }

  // per-scene highlight grade: warmer and more saturated bright areas, luminance unchanged
  vec3 highlightGrade(vec3 c, vec3 hi) {
    if (hi.x <= 0.0 && hi.y == 1.0) return c;
    float l = dot(c, LUMA);
    float m = smoothstep(hi.z, hi.z + 0.25, l);
    vec3 g = c * vec3(1.0, 1.0 - 0.25 * hi.x, 1.0 - 0.6 * hi.x);          // warmth: less green, much less blue
    g = max(mix(vec3(dot(g, LUMA)), g, hi.y), 0.0);                         // saturation
    g *= l / max(dot(g, LUMA), 1e-4);                                       // keep the brightness
    return mix(c, g, m);
  }

  // "camera re-exposes on the subject": darker, less saturated background, highlights kept, soft spotlight
  vec3 exposureFocus(vec3 c, vec2 suv) {
    if (uZp <= 0.0) return c;
    float l = dot(c, LUMA);
    vec3 bg = mix(vec3(l), c, mix(1.0, 0.85, uZp)) * mix(1.0, 0.62, uZp);
    vec3 o = mix(bg, c, smoothstep(0.55, 0.85, l));
    float d = length((suv - uAnchorS) * vec2(uRes.x / uRes.y, 1.0));
    return o * mix(1.0, 0.85 + 0.15 * (1.0 - smoothstep(0.15, 0.6, d)), uZp);
  }

  // mip-mapped atlas lookup with explicit gradients (no seams at cell borders)
  float glyph(float index, vec2 local) {
    if (index < 0.5) return 0.0; // index 0 is the space
    float gx = mod(index, 16.0), gy = floor(index / 16.0);
    vec2 auv = vec2((gx + local.x) / 16.0, 1.0 - (gy + 1.0 - local.y) / uAtlasRows);
    return textureGrad(tAtlas, auv, vec2(1.0 / (uCell.x * 16.0), 0.0), vec2(0.0, 1.0 / (uCell.y * uAtlasRows))).r;
  }

  // same atlas lookup for a grid of any cell size
  float glyphSized(float index, vec2 local, vec2 cellPx) {
    if (index < 0.5) return 0.0;
    float gx = mod(index, 16.0), gy = floor(index / 16.0);
    vec2 auv = vec2((gx + local.x) / 16.0, 1.0 - (gy + 1.0 - local.y) / uAtlasRows);
    return textureGrad(tAtlas, auv, vec2(1.0 / (cellPx.x * 16.0), 0.0), vec2(0.0, 1.0 / (cellPx.y * uAtlasRows))).r;
  }
  vec3 headAt(vec2 p) {
    vec2 u = (p - uHeadRect.xy) / uHeadRect.zw;
    if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) return vec3(0.0);
    return texture2D(tHead, u).rgb;
  }
  vec3 hueOf(vec3 c) { return c / max(max(c.r, max(c.g, c.b)), 1e-3); }  // the scene's hue at full brightness

  // the letters at p (headline space): corpus glyphs on a fixed 5 px grid. a = 1 inside a letter or shadow cell
  vec4 letters(vec2 p) {
    vec2 hrel = p / uHeadCell;
    vec2 hcell = floor(hrel), hloc = fract(hrel);
    vec2 c0 = hcell * uHeadCell;
    // coverage of this glyph cell: 4 taps, so thin scrambled strokes are not missed
    vec3 m = max(max(headAt(c0 + uHeadCell * vec2(0.25, 0.25)), headAt(c0 + uHeadCell * vec2(0.75, 0.25))),
                 max(headAt(c0 + uHeadCell * vec2(0.25, 0.75)), headAt(c0 + uHeadCell * vec2(0.75, 0.75))));
    if (m.r <= 0.1 && m.g <= 0.1) return vec4(0.0);
    // tint: the new scene's behind the transition edge, the old one ahead of it
    vec3 sc = hueOf(texture2D(tSceneCol, vec2(0.5)).rgb);
    if (uHeadTrans > 0.5 && m.b > 0.5) sc = hueOf(texture2D(tSceneColB, vec2(0.5)).rgb);
    float row = -hcell.y;
    float idx = mod(row * uHeadCols + hcell.x + floor(hash11(row) * uLenA) + uScroll, uLenA);
    float gch = texture2D(tCorpusA, vec2((idx + 0.5) / uLenA, 0.5)).r;
    float gm = glyphSized(floor(gch * 255.0 + 0.5), hloc, uHeadCell);
    float light = 1.0 + uLightAmt * (1.0 - clamp(length(c0 + 0.5 * uHeadCell - uLight) / uLightNorm, 0.0, 1.0));
    float boost = light * (1.0 + 0.25 * uHit);
    if (m.r > 0.1) return vec4(mix(sc, vec3(1.0), 0.78) * (gm * (0.55 + 0.45 * m.r) + 0.35 * m.r) * boost, 1.0);
    return vec4(sc * 0.6 * gm * 0.35 * m.g * boost, 1.0);                 // shadow cells
  }

  // the headline: letters made of corpus glyphs, wallpaper darkened around them
  vec3 headline(vec3 wall) {
    vec2 p = gl_FragCoord.xy - uHeadShift;
    vec4 R = uHeadRect;
    float D = uHeadDil + uHitSplit;
    if (p.x < R.x - D || p.y < R.y - D || p.x > R.x + R.z + D || p.y > R.y + R.w + D) return wall;
    // dilated mask (8 px): a ring of taps at full and half distance
    vec3 c = headAt(p);
    float d = max(c.r, c.g);
    for (int k = 0; k < 12; k++) {
      vec2 o = vec2(cos(float(k) * 0.5236), sin(float(k) * 0.5236)) * uHeadDil;
      vec3 a = headAt(p + o), b = headAt(p + 0.5 * o);
      d = max(d, max(max(a.r, a.g), max(b.r, b.g)));
    }
    wall *= 1.0 - ${HEAD_DARKEN.toFixed(2)} * smoothstep(0.02, 0.2, d);
    if (uHitSplit > 0.01) {
      // snap hit: red drawn 3 px right, blue 3 px left, on the headline only
      vec4 lr = letters(p - vec2(uHitSplit, 0.0)), lg = letters(p), lb = letters(p + vec2(uHitSplit, 0.0));
      return vec3(lr.a > 0.5 ? lr.r : wall.r, lg.a > 0.5 ? lg.g : wall.g, lb.a > 0.5 ? lb.b : wall.b);
    }
    vec4 l = letters(p);
    return l.a > 0.5 ? l.rgb : wall;
  }

  void main() {
    vec2 rel = (gl_FragCoord.xy - uAnchor) / uCell;
    vec2 cell = floor(rel), local = fract(rel);
    vec2 cc = (uAnchor + (cell + 0.5) * uCell) / uRes;   // cell centre, screen uv
    vec2 q = 0.25 * uCell / uRes;

    // organic reveal: decided at the cell centre, so the edge is blocky and glyph-sized
    bool useB = false;
    if (uTrans > 0.5) {
      float d = length((cc - uOrigin) * vec2(uRes.x / uRes.y, 1.0));
      float mask = 1.0 - smoothstep(uR - 0.08, uR, d + (fbm(cc * 5.0 + uTime * 0.5) - 0.5) * 0.35);
      useB = mask > 0.5;
    }

    vec3 col;
    if (useB) {
      col = (video(tVidB, uCoverB, uFocusB, uFocusB, uRestZoom, uGainB, cc + vec2(-q.x, -q.y)) + video(tVidB, uCoverB, uFocusB, uFocusB, uRestZoom, uGainB, cc + vec2(q.x, -q.y)) +
             video(tVidB, uCoverB, uFocusB, uFocusB, uRestZoom, uGainB, cc + vec2(-q.x, q.y)) + video(tVidB, uCoverB, uFocusB, uFocusB, uRestZoom, uGainB, cc + vec2(q.x, q.y))) * 0.25;
    } else {
      col = (video(tVidA, uCoverA, uFocusA, uAnchorS, uZoom, uGainA, cc + vec2(-q.x, -q.y)) + video(tVidA, uCoverA, uFocusA, uAnchorS, uZoom, uGainA, cc + vec2(q.x, -q.y)) +
             video(tVidA, uCoverA, uFocusA, uAnchorS, uZoom, uGainA, cc + vec2(-q.x, q.y)) + video(tVidA, uCoverA, uFocusA, uAnchorS, uZoom, uGainA, cc + vec2(q.x, q.y))) * 0.25;
    }
    col = min(col, vec3(1.0));
    col = highlightGrade(col, useB ? uHiB : uHiA);
    if (!useB) col = exposureFocus(col, cc);
    float lum = dot(col, LUMA);
    float b = max(useB ? uFloorB : uFloorA, pow(smoothstep(useB ? uBlackB : uBlackA, 1.0, lum), 0.9));

    vec3 hue = col / max(max(col.r, max(col.g, col.b)), 1e-4);
    hue = clamp(mix(vec3(dot(hue, LUMA)), hue, 1.15), 0.0, 1.0);    // saturation x1.15
    vec3 glyphCol = hue * b;
    glyphCol = mix(glyphCol, vec3(1.0), 0.4 * smoothstep(0.92, 1.0, b)); // only the top highlights go toward white

    // every cell draws its character; rows are counted from the top
    float row = -cell.y;
    float len = useB ? uLenB : uLenA;
    float idx = mod(row * uCols + cell.x + floor(hash11(row) * len) + uScroll, len); // per-row offset: no diagonal stripes
    float g = useB ? texture2D(tCorpusB, vec2((idx + 0.5) / len, 0.5)).r : texture2D(tCorpusA, vec2((idx + 0.5) / len, 0.5)).r;
    float mask = glyph(floor(g * 255.0 + 0.5), local);

    vec3 under = useB ? highlightGrade(texture2D(tBlurB, vUv).rgb, uHiB) * uUnderB
                      : exposureFocus(highlightGrade(texture2D(tBlurA, vUv).rgb, uHiA), vUv) * uUnderA;
    vec3 outc = glyphCol * mask * ${GLYPH_GAIN.toFixed(2)} + under;
    if (uHeadOn > 0.5) outc = headline(outc);
    gl_FragColor = vec4(outc / max(1.0, max(outc.r, max(outc.g, outc.b))), 1.0); // clamp to 1 keeping the hue (gold stays gold)
  }
`;

// the wallpaper's average colour behind the headline (blurred underlay, 5x3 taps over its rect), eased toward the new
// value: a 1x1 target, so the glyph pass reads it without any CPU readback
const SCENECOL_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tBlur;
  uniform sampler2D tPrev;
  uniform vec4 uRect;          // screen uv: x, y (bottom-left), w, h
  uniform float uK;            // 1 = take the new value outright
  void main() {
    vec3 c = vec3(0.0);
    for (int i = 0; i < 5; i++) for (int j = 0; j < 3; j++)
      c += texture2D(tBlur, uRect.xy + uRect.zw * vec2((float(i) + 0.5) / 5.0, (float(j) + 0.5) / 3.0)).rgb;
    gl_FragColor = vec4(mix(texture2D(tPrev, vec2(0.5)).rgb, c / 15.0, uK), 1.0);
  }
`;

// vignette, headline scrim, dim
const FINISH_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uRes;
  uniform float uDim;
  uniform float uScrim;
  uniform vec2 uScrimC;
  uniform vec2 uScrimR;
  uniform float uScrimFall;
  varying vec2 vUv;
  void main() {
    vec3 col = texture2D(tDiffuse, vUv).rgb;
    vec2 d = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    col *= 1.0 - 0.2 * smoothstep(0.35, 1.0, length(d));
    // rounded rectangle around the text (corner radius = the fade); full strength inside, fading to exactly 0 at
    // its edge, which is SCRIM_PAD past the outermost text: no visible edge, nothing darkened further out
    vec2 R = max(uScrimR, vec2(1.0));
    float rc = min(uScrimFall, min(R.x, R.y));
    vec2 q = abs(gl_FragCoord.xy - uScrimC) - (R - rc);
    float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rc;  // signed distance to the edge, px
    col *= 1.0 - uScrim * (1.0 - smoothstep(-uScrimFall, 0.0, sd));
    gl_FragColor = vec4(col * uDim, 1.0);
  }
`;

// animated film grain at native resolution, last pass
const GRAIN_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform float uFrame;
  varying vec2 vUv;
  float h(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  void main() {
    vec3 col = texture2D(tDiffuse, vUv).rgb;
    float n = h(gl_FragCoord.xy + vec2(mod(uFrame, 97.0) * 17.0, mod(uFrame, 89.0) * 31.0)) - 0.5;
    float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
    gl_FragColor = vec4(max(col + n * 0.025 * mix(1.6, 0.5, smoothstep(0.0, 0.6, l)), 0.0), 1.0);
  }
`;

/* ---- CRT layer ---- */

// bright extract for halation (soft knee above the clip's 90th percentile)
const BRIGHT_FRAG = /* glsl */ `
  uniform sampler2D tSrc;
  uniform float uThreshold;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(tSrc, vUv).rgb;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    gl_FragColor = vec4(c * smoothstep(uThreshold, uThreshold + 0.08, l), 1.0);
  }
`;

const HALATION_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform sampler2D tGlow;
  uniform float uStrength;
  uniform float uTint;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(tDiffuse, vUv).rgb;
    vec3 g = texture2D(tGlow, vUv).rgb;
    vec3 hue = c / max(max(c.r, max(c.g, c.b)), 1e-3);
    vec3 tinted = mix(g, hue * max(g.r, max(g.g, g.b)), uTint);   // glow takes on the colour of what it lands on
    gl_FragColor = vec4(c + tinted * uStrength, 1.0);
  }
`;

const PERSIST_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform sampler2D tPrev;
  uniform float uMix;
  uniform float uDecay;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(tDiffuse, vUv).rgb;
    gl_FragColor = vec4(mix(c, texture2D(tPrev, vUv).rgb * uDecay, uMix), 1.0);
  }
`;

const COPY_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  varying vec2 vUv;
  void main() { gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb, 1.0); }
`;

// curvature, chromatic aberration, scanlines and the transition-only VHS glitch
const CRT_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uBarrel;        // 0 = off
  uniform float uCornerR, uCornerSoft, uCornerVig;
  uniform float uChromaPx;      // 0 = off
  uniform float uScanOpacity, uScanBase, uScanDepth, uScanShift;
  uniform float uGlitch;        // 0 outside transitions
  uniform float uSnapBlur;      // radial zoom blur toward the focus, snaps only
  uniform vec2 uSnapC;          // the focus on screen (vUv)
  uniform float uBands, uBandPx, uBleedPx, uTracking;
  varying vec2 vUv;

  float h11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }

  vec3 sampleRGB(vec2 uv, vec2 ca, float bleed) {
    float r;
    if (bleed > 0.0) {   // colour bleed: red channel smeared horizontally
      float dx = bleed / uRes.x;
      r = (texture2D(tDiffuse, uv + ca + vec2(-dx, 0.0)).r + texture2D(tDiffuse, uv + ca).r * 2.0 + texture2D(tDiffuse, uv + ca + vec2(dx, 0.0)).r) * 0.25;
    } else {
      r = texture2D(tDiffuse, uv + ca).r;
    }
    return vec3(r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - ca).b);
  }

  void main() {
    vec2 uv = vUv;
    vec2 cc = uv * 2.0 - 1.0;
    // barrel: the middle of each edge stays on the edge, the corners bend outward (and are masked below)
    if (uBarrel > 0.0) uv = 0.5 + 0.5 * cc * (1.0 + uBarrel * dot(cc, cc)) / (1.0 + uBarrel);

    float glitchBleed = 0.0;
    if (uGlitch > 0.0) {
      float seed = floor(uTime * 12.0);                       // bands jump ~12 times a second
      for (int i = 0; i < 4; i++) {
        if (float(i) >= uBands) break;
        float y0 = h11(seed + float(i) * 7.13), hgt = 0.01 + 0.035 * h11(seed + float(i) * 3.71);
        if (abs(uv.y - y0) < hgt) uv.x += (h11(seed + float(i) * 1.37) * 2.0 - 1.0) * uBandPx / uRes.x * uGlitch;
      }
      glitchBleed = uBleedPx * uGlitch;
    }

    vec2 d = uv - 0.5;
    float r = length(d * vec2(uRes.x / uRes.y, 1.0)) / length(vec2(uRes.x / uRes.y, 1.0) * 0.5); // 0 centre, 1 corner
    vec2 ca = normalize(d + 1e-6) * r * uChromaPx / uRes;
    vec3 col;
    if (uSnapBlur > 0.0) {                                    // 6-tap radial zoom blur toward the focus
      col = vec3(0.0);
      for (int i = 0; i < 6; i++) col += sampleRGB(uv + (uSnapC - uv) * uSnapBlur * float(i) / 5.0, ca, glitchBleed);
      col /= 6.0;
    } else {
      col = sampleRGB(uv, ca, glitchBleed);
    }

    if (uGlitch > 0.0 && uTracking > 0.5) {                   // one rolling tracking bar
      float yb = fract(uTime * 0.9);
      float band = smoothstep(0.035, 0.0, abs(vUv.y - yb));
      float noise = h11(floor(gl_FragCoord.y) + floor(uTime * 60.0) * 13.0);
      col = mix(col, col * 0.55 + vec3(noise * 0.25), band * uGlitch);
    }

    // scanlines at device resolution, scrolling 1px per step
    float scan = uScanBase + uScanDepth * sin((gl_FragCoord.y + uScanShift) * 1.5707963);
    col *= mix(1.0, scan, uScanOpacity);

    // soft dark rounded corners
    if (uBarrel > 0.0 || uCornerR > 0.0) {
      vec2 q = abs(vUv - 0.5) * 2.0;
      vec2 k = max(q - (1.0 - uCornerR), 0.0) / max(uCornerR, 1e-4);
      float corner = smoothstep(1.0, 1.0 - uCornerSoft / max(uCornerR, 1e-4), length(k));
      float edge = 1.0 - uCornerVig * pow(max(q.x, q.y), 6.0);
      col *= corner * edge;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) col = vec3(0.0);
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;

// halation: bright extract -> quarter-res gaussian (~radiusPx) -> tinted add
class HalationPass extends Pass {
  constructor(blurMaterial) {
    super();
    const rtOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.a = new THREE.WebGLRenderTarget(1, 1, rtOpts);
    this.b = new THREE.WebGLRenderTarget(1, 1, rtOpts);
    this.bright = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: FULLSCREEN_VERT, fragmentShader: BRIGHT_FRAG, uniforms: { tSrc: { value: null }, uThreshold: { value: 0.7 } } }));
    this.blurMat = blurMaterial;
    this.blur = new FullScreenQuad(blurMaterial);
    this.mix = new FullScreenQuad(new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT, fragmentShader: HALATION_FRAG,
      uniforms: { tDiffuse: { value: null }, tGlow: { value: this.a.texture }, uStrength: { value: 0.35 }, uTint: { value: 0.5 } },
    }));
    this.threshold = 0.7;
    this.dpr = 1;
  }
  setSize(w, h) { this.a.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); this.b.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); }
  render(renderer, writeBuffer, readBuffer) {
    const E = EFFECTS.halation;
    this.bright.material.uniforms.tSrc.value = readBuffer.texture;
    this.bright.material.uniforms.uThreshold.value = this.threshold;
    renderer.setRenderTarget(this.a); this.bright.render(renderer);
    // the 5-tap gaussian has sigma 1.5 taps; space the taps so the visible radius is ~radiusPx
    const step = Math.max(1, (E.radiusPx * this.dpr) / 4 / 4);
    this.blurMat.uniforms.tSrc.value = this.a.texture; this.blurMat.uniforms.uDir.value.set(step / this.a.width, 0);
    renderer.setRenderTarget(this.b); this.blur.render(renderer);
    this.blurMat.uniforms.tSrc.value = this.b.texture; this.blurMat.uniforms.uDir.value.set(0, step / this.a.height);
    renderer.setRenderTarget(this.a); this.blur.render(renderer);
    const u = this.mix.material.uniforms;
    u.tDiffuse.value = readBuffer.texture; u.uStrength.value = E.strength; u.uTint.value = E.tint;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.mix.render(renderer);
  }
  dispose() { this.a.dispose(); this.b.dispose(); this.bright.dispose(); this.mix.dispose(); }
}

// phosphor persistence: feedback of the previous output frame
class PersistencePass extends Pass {
  constructor() {
    super();
    const rtOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.prev = new THREE.WebGLRenderTarget(1, 1, rtOpts);
    this.mix = new FullScreenQuad(new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT, fragmentShader: PERSIST_FRAG,
      uniforms: { tDiffuse: { value: null }, tPrev: { value: this.prev.texture }, uMix: { value: 0 }, uDecay: { value: 0.92 } },
    }));
    this.copy = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: FULLSCREEN_VERT, fragmentShader: COPY_FRAG, uniforms: { tDiffuse: { value: null } } }));
    this.fresh = true; // no previous frame yet (first frame, or just resized)
  }
  setSize(w, h) { this.prev.setSize(w, h); this.fresh = true; }
  render(renderer, writeBuffer, readBuffer) {
    const E = EFFECTS.persistence;
    const u = this.mix.material.uniforms;
    u.tDiffuse.value = readBuffer.texture; u.uMix.value = this.fresh ? 0 : E.mix; u.uDecay.value = E.decay;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.mix.render(renderer);
    // keep this output for the next frame
    this.copy.material.uniforms.tDiffuse.value = this.renderToScreen ? readBuffer.texture : writeBuffer.texture;
    renderer.setRenderTarget(this.prev); this.copy.render(renderer);
    this.fresh = false;
  }
  dispose() { this.prev.dispose(); this.mix.dispose(); this.copy.dispose(); }
}

/* ------------------------------------------------------------------ */
/* Glyphs                                                              */
/* ------------------------------------------------------------------ */

const FONT_STACK = '"JetBrains Mono", "Noto Sans Math", "STIX Two Math", monospace';

async function loadFonts(sample) {
  await Promise.all(
    ['600 16px "JetBrains Mono"', '400 16px "Noto Sans Math"', '400 16px "STIX Two Math"'].map((f) =>
      document.fonts.load(f, sample).catch(() => [])
    )
  );
}

// a character is missing if it draws nothing or draws exactly like an unassigned code point (tofu)
function findMissing(chars) {
  const px = 32;
  const c = document.createElement("canvas");
  c.width = px * 2;
  c.height = px * 2;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.font = `600 ${px}px ${FONT_STACK}`;
  g.textBaseline = "middle";
  g.textAlign = "center";
  const draw = (ch) => {
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = "#fff";
    g.fillText(ch, px, px);
    return g.getImageData(0, 0, c.width, c.height).data;
  };
  const same = (a, b) => { for (let i = 3; i < a.length; i += 4) if (a[i] !== b[i]) return false; return true; };
  const ink = (a) => { for (let i = 3; i < a.length; i += 4) if (a[i] > 0) return true; return false; };
  const tofu = [draw(""), draw("\u{10FFFD}")];
  return chars.filter((ch) => {
    if (ch === " ") return false;
    const d = draw(ch);
    return !ink(d) || tofu.some((t) => ink(t) && same(d, t));
  });
}

// replace undrawable characters with ASCII stand-ins until every character in every corpus can be drawn
function resolveCorpora(corpora) {
  const replaced = new Map();
  let texts = corpora.map((s) => s.normalize("NFC").replace(/x̄/g, () => { replaced.set("x̄", "x_bar"); return "x_bar"; }));
  for (let pass = 0; pass < 4; pass++) {
    const unique = [...new Set(texts.flatMap((s) => Array.from(s)))];
    const missing = findMissing(unique);
    if (!missing.length) break;
    for (const ch of missing) {
      const sub = FALLBACKS[ch] ?? "?";
      replaced.set(ch, sub);
      texts = texts.map((s) => s.split(ch).join(sub));
    }
  }
  return { texts, replaced };
}

// atlas of the corpora's unique characters, tiles drawn for the largest zoomed cell, mip-mapped
function buildAtlas(chars, dpr) {
  const TH = Math.round(MAX_CELL * dpr * 2);
  const TW = Math.round(TH * 0.6);
  const rows = Math.ceil(chars.length / 16);
  const c = document.createElement("canvas");
  c.width = TW * 16;
  c.height = TH * rows;
  const g = c.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, c.height);
  let fontPx = Math.round(TH * 0.78);
  g.font = `600 ${fontPx}px ${FONT_STACK}`;
  const adv = g.measureText("M").width;
  if (adv > TW * 0.92) fontPx = Math.floor((fontPx * TW * 0.92) / adv);
  g.font = `600 ${fontPx}px ${FONT_STACK}`;
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  chars.forEach((ch, i) => {
    if (ch === " ") return;
    const x = (i % 16) * TW, y = Math.floor(i / 16) * TH;
    g.save();
    g.beginPath();
    g.rect(x, y, TW, TH);
    g.clip();
    const w = g.measureText(ch).width;
    const squeeze = w > TW * 0.95 ? (TW * 0.95) / w : 1; // wide math symbols are narrowed to fit the cell
    g.translate(x + TW / 2, y + TH / 2);
    g.scale(squeeze, 1);
    g.fillText(ch, 0, 0);
    g.restore();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  return { tex, rows };
}

function corpusTexture(text, indexOf) {
  const chars = Array.from(text);
  const data = new Uint8Array(chars.length);
  chars.forEach((ch, i) => (data[i] = indexOf.get(ch) ?? 0));
  const tex = new THREE.DataTexture(data, chars.length, 1, THREE.RedFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return { tex, len: chars.length };
}

/* ------------------------------------------------------------------ */
/* Video                                                               */
/* ------------------------------------------------------------------ */

const once = (el, ev) => new Promise((res) => el.addEventListener(ev, res, { once: true }));
const CUE = { canplayMs: 10000, seekMs: 4000, seekRetries: 2 };
const within = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);

function makeClip(file) {
  const v = document.createElement("video");
  v.muted = true;
  v.defaultMuted = true;
  v.playsInline = true;
  v.setAttribute("playsinline", "");
  v.preload = "none"; // no src yet: nothing is fetched until warm() (see fetchClip)
  v.loop = false;
  v.crossOrigin = "anonymous";
  v.style.display = "none";
  const tex = new THREE.VideoTexture(v);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return { v, tex, file, ready: false, gain: 1, p90: 0.7 };
}

// Each clip is downloaded exactly once, into memory, and played from a blob URL. Chrome suspends a paused player
// that sits idle for ~15s and drops its buffer; streamed from the network, resuming it re-downloads the whole
// file (every time, with the HTTP cache off or expired). From a blob, it re-reads memory instead.
// Downloads run one at a time, in the order they are needed, so the clip on screen next never shares bandwidth
// with clips needed later. If fetch fails, the element streams the file instead.
let fetchQueue = Promise.resolve();
function fetchClip(clip) {
  if (clip.fetching) return clip.fetching;
  const url = `${BASE}scenes/${clip.file}`;
  clip.fetching = fetchQueue = fetchQueue.then(async () => {
    const { v } = clip;
    if (clip.disposed) return; // the wallpaper was torn down while this waited in the queue
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const blob = await r.blob();
      if (clip.disposed) return;
      clip.blobUrl = URL.createObjectURL(blob);
      v.src = clip.blobUrl;
    } catch (e) {
      console.warn(`[ascii] ${clip.file} could not be fetched (${e.message}), streaming it instead`);
      v.src = url;
    }
    v.preload = "auto";
    v.load(); // the element's first and only load()
  });
  return clip.fetching;
}
// start preloading a clip (no seek); safe to call any number of times
const warm = (clip) => { fetchClip(clip); };

function canPlay(v, ms) {
  if (v.readyState >= 3) return Promise.resolve();
  return within(once(v, "canplay"), ms);
}

// seek, optionally play, and resolve once 'seeked' fired and a frame has arrived.
// Every wait has a timeout: a clip that stalls is reported (ready stays false) and cued again by the loop,
// instead of freezing the timeline forever.
async function cue(clip, time, play) {
  const { v, file } = clip;
  clip.ready = false;
  await fetchClip(clip); // download time is not a load failure: the timeline holds the scene until the clip is ready
  if (clip.disposed) return; // torn down meanwhile (e.g. React StrictMode's throwaway first mount in dev)
  try {
    v.preload = "auto";
    await canPlay(v, CUE.canplayMs);
    // seek; if it stalls, ask again on the same element (never reload it)
    let ok = false;
    for (let attempt = 0; attempt <= CUE.seekRetries && !ok; attempt++) {
      const seeked = once(v, "seeked");
      v.currentTime = time;
      try {
        await within(seeked, CUE.seekMs);
        ok = true;
      } catch (e) {
        if (attempt === CUE.seekRetries) throw e;
      }
    }
  } catch (e) {
    if (clip.disposed) return;
    console.warn(`[ascii] ${file} did not load in time, will retry`, e.message);
    return;
  }
  if (play) await v.play().catch(() => {});
  else v.pause();
  await new Promise((res) => {
    if ("requestVideoFrameCallback" in v) {
      v.requestVideoFrameCallback(() => res());
      setTimeout(res, play ? 1500 : 400); // a paused seek may not present a frame to the callback
    } else if (v.readyState >= 3) res();
    else v.addEventListener("canplay", () => res(), { once: true });
  });
  clip.tex.needsUpdate = true;
  ({ gain: clip.gain, p90: clip.p90 } = levelGain(v));
  clip.ready = true;
}

// per-clip level normalisation: scale so the frame's 99th-percentile luminance lands at 0.95 (gain <= 2.5)
const levelCanvas = typeof document !== "undefined" ? document.createElement("canvas") : null;
function levelGain(v) {
  try {
    const w = 128, h = Math.max(1, Math.round((128 * (v.videoHeight || 9)) / (v.videoWidth || 16)));
    levelCanvas.width = w;
    levelCanvas.height = h;
    const g = levelCanvas.getContext("2d", { willReadFrequently: true });
    g.drawImage(v, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    const lum = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) lum[i] = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
    lum.sort();
    const p99 = lum[Math.floor(lum.length * 0.99)];
    const gain = Math.min(LEVEL_MAX_GAIN, LEVEL_TARGET / Math.max(p99, 1e-3));
    return { gain, p90: lum[Math.floor(lum.length * 0.9)] * gain };
  } catch {
    return { gain: 1, p90: 0.7 };
  }
}

function coverScale(v, W, H) {
  const va = (v.videoWidth || 16) / (v.videoHeight || 9), sa = W / H;
  return sa > va ? [1, va / sa] : [sa / va, 1];
}


/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

// opts.freeze = { scene: 1-5, t: seconds } renders one frozen frame (debug / captures)
// opts.coverSelector: app windows; rendering pauses while one of them covers (almost) the whole screen
export function asciiCinema(canvas, opts = {}) {
  const { freeze = null, headline = "#welcome", coverSelector = "" } = opts;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
  let disposed = false;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: !!freeze });
  renderer.setPixelRatio(dpr);
  const quad = new THREE.PlaneGeometry(2, 2);
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fsScene = (material) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(quad, material)); return s; };

  const clips = SCENES.map((s) => makeClip(s.file));
  // when scene k starts, clips k+1 and k+2 start downloading: k+1's transition is 5.4 s away and was already warmed
  // at the start of scene k-1 (11.4 s ahead), so every clip has well over 6 s
  const warmAhead = (k) => [1, 2].forEach((d) => warm(clips[(k + d) % clips.length]));

  // underlay: quarter-res copy of a scene, blurred in two passes
  const rtOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const rt = { src: null, tmp: null, blurA: null, blurB: null };
  for (const k of Object.keys(rt)) rt[k] = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  const sourceMat = new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT, fragmentShader: SOURCE_FRAG,
    uniforms: {
      tVideo: { value: null }, uCover: { value: new THREE.Vector2(1, 1) }, uFocus: { value: new THREE.Vector2(0.5, 0.5) },
      uZoom: { value: 1 }, uGain: { value: 1 }, uAnchorS: { value: new THREE.Vector2(0.5, 0.5) },
    },
  });
  const blurMat = new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT, fragmentShader: BLUR_FRAG,
    uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } },
  });
  const sourceScene = fsScene(sourceMat), blurScene = fsScene(blurMat);

  const glyphPass = new ShaderPass(new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT, fragmentShader: GLYPH_FRAG,
    uniforms: {
      tDiffuse: { value: null },
      tVidA: { value: null }, tVidB: { value: null }, tBlurA: { value: rt.blurA.texture }, tBlurB: { value: rt.blurB.texture },
      uCoverA: { value: new THREE.Vector2(1, 1) }, uCoverB: { value: new THREE.Vector2(1, 1) },
      uFocusA: { value: new THREE.Vector2(0.5, 0.5) }, uFocusB: { value: new THREE.Vector2(0.5, 0.5) }, uZoom: { value: 1 }, uZp: { value: 0 }, uHiA: { value: new THREE.Vector3(0, 1, 1) }, uHiB: { value: new THREE.Vector3(0, 1, 1) }, uRestZoom: { value: OVERSCAN }, uAnchorS: { value: new THREE.Vector2(0.5, 0.5) },
      uGainA: { value: 1 }, uGainB: { value: 1 },
      uFloorA: { value: 0 }, uFloorB: { value: 0 }, uBlackA: { value: 0 }, uBlackB: { value: 0 }, uUnderA: { value: 0 }, uUnderB: { value: 0 },
      tAtlas: { value: null }, uAtlasRows: { value: 1 }, tCorpusA: { value: null }, tCorpusB: { value: null }, uLenA: { value: 1 }, uLenB: { value: 1 },
      uCols: { value: 1 }, uScroll: { value: 0 }, uCell: { value: new THREE.Vector2(4, 6) }, uAnchor: { value: new THREE.Vector2() },
      uRes: { value: new THREE.Vector2(1, 1) }, uTrans: { value: 0 }, uOrigin: { value: new THREE.Vector2(0.5, 0.5) }, uR: { value: 0 },
      uTime: { value: 0 },
      tHead: { value: null }, uHeadRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uHeadOn: { value: 0 },
      uHeadCell: { value: new THREE.Vector2(3, 5) }, uHeadCols: { value: 1 }, uHeadDil: { value: 8 }, tSceneCol: { value: null },
      tSceneColB: { value: null }, uHeadTrans: { value: 0 }, uHeadShift: { value: new THREE.Vector2() }, uHit: { value: 0 }, uHitSplit: { value: 0 },
      uLight: { value: new THREE.Vector2() }, uLightNorm: { value: 1 }, uLightAmt: { value: SCENE_LIGHT },

    },
  }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.6, 0.5, 0.75);
  const finishPass = new ShaderPass(new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT, fragmentShader: FINISH_FRAG,
    uniforms: {
      tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uDim: { value: 1.0 }, uScrim: { value: 0 },
      uScrimC: { value: new THREE.Vector2() }, uScrimR: { value: new THREE.Vector2(1, 1) }, uScrimFall: { value: 80 },
    },
  }));
  const grainPass = new ShaderPass(new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT, fragmentShader: GRAIN_FRAG, uniforms: { tDiffuse: { value: null }, uFrame: { value: 0 } },
  }));
  // CRT layer (EFFECTS): halation -> persistence -> curvature / chromatic / scanlines / glitch
  const halation = new HalationPass(new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT, fragmentShader: BLUR_FRAG, uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } },
  }));
  halation.dpr = dpr;
  halation.enabled = EFFECTS.halation.on;
  const persistence = new PersistencePass();
  persistence.enabled = EFFECTS.persistence.on && !reduce;
  const crtPass = new ShaderPass(new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT, fragmentShader: CRT_FRAG,
    uniforms: {
      tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
      uBarrel: { value: 0 }, uCornerR: { value: 0 }, uCornerSoft: { value: 0.03 }, uCornerVig: { value: 0 },
      uChromaPx: { value: 0 },
      uScanOpacity: { value: 0 }, uScanBase: { value: 0.92 }, uScanDepth: { value: 0.08 }, uScanShift: { value: 0 },
      uGlitch: { value: 0 }, uSnapBlur: { value: 0 }, uSnapC: { value: new THREE.Vector2(0.5, 0.5) }, uBands: { value: 3 }, uBandPx: { value: 8 }, uBleedPx: { value: 3 }, uTracking: { value: 1 },
    },
  }));
  const composer = new EffectComposer(renderer);
  composer.addPass(glyphPass);
  composer.addPass(bloom);
  composer.addPass(halation);
  composer.addPass(persistence);
  composer.addPass(crtPass);
  composer.addPass(finishPass);
  composer.addPass(grainPass);
  const cu = crtPass.uniforms;
  const gu = glyphPass.uniforms, fu = finishPass.uniforms;

  /* ---- the headline as part of the image: its 2D drawing, uploaded when it changes ---- */
  const headCanvas = document.createElement("canvas");
  const headCtx = headCanvas.getContext("2d");
  const headTex = new THREE.CanvasTexture(headCanvas);
  headTex.minFilter = THREE.LinearFilter;
  headTex.magFilter = THREE.LinearFilter;
  headTex.generateMipmaps = false;
  gu.tHead.value = headTex;
  let headVersion = -1, headKey = "";
  const sceneCol = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, rtOpts));
  const sceneColB = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, rtOpts));
  const sceneColMat = new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT, fragmentShader: SCENECOL_FRAG,
    uniforms: { tBlur: { value: null }, tPrev: { value: null }, uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uK: { value: 1 } },
  });
  const sceneColScene = fsScene(sceneColMat);
  let sceneColFirst = true, lastHeadTime = 0, colScene = -1, wasTrans = false;
  let light = null;                                   // eased light position, screen uv (top-left)
  let hitStart = -1e9, hitShake = [[0, 0], [0, 0]];
  function startHit(time, rnd = Math.random) {
    hitStart = time;
    hitShake = [0, 1].map(() => {
      const a = rnd() * Math.PI * 2, m = HIT.shakePx[0] + rnd() * (HIT.shakePx[1] - HIT.shakePx[0]);
      return [Math.cos(a) * m, Math.sin(a) * m];
    });
  }
  // one 1x1 scene-colour step: average of `blur` over the headline rect, eased from `prev`
  function sceneColStep(targets, blur, prev, k, rect) {
    sceneColMat.uniforms.tBlur.value = blur;
    sceneColMat.uniforms.tPrev.value = prev;
    sceneColMat.uniforms.uRect.value.set(...rect);
    sceneColMat.uniforms.uK.value = k;
    renderer.setRenderTarget(targets[1]);
    renderer.render(sceneColScene, ortho);
    targets.reverse();
  }
  function updateHeadline(time, ctx) {
    const src = getHeadlineSource();
    const r = src?.rect();
    if (!src || !r || r.width < 1 || r.height < 1) { gu.uHeadOn.value = 0; return; }
    const x0 = Math.round(r.left * dpr), y0 = Math.round(r.top * dpr);
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    const key = `${x0},${y0},${w},${h}`;
    if (src.version !== headVersion || key !== headKey) {
      if (headCanvas.width !== w || headCanvas.height !== h) {
        headCanvas.width = w;
        headCanvas.height = h;
        headTex.dispose(); // new size: reallocate on the GPU
      }
      src.paint(headCtx, dpr);
      headTex.needsUpdate = true;
      headVersion = src.version;
      headKey = key;
    }
    const yGl = H - (y0 + h);
    gu.uHeadRect.value.set(x0, yGl, w, h);
    gu.uHeadOn.value = 1;
    gu.uHeadCell.value.set(HEAD_CELL * 0.6 * dpr, HEAD_CELL * dpr);
    gu.uHeadCols.value = Math.ceil(W / (HEAD_CELL * 0.6 * dpr));
    gu.uHeadDil.value = HEAD_DILATE * dpr;
    // scene colour behind the headline, eased with a 0.5 s time constant; during a transition also the incoming
    // scene's (at rest), and when the scene switches the new current colour starts from it, so the tint never jumps
    const dt = Math.max(0, time - lastHeadTime);
    lastHeadTime = time;
    const rect = [x0 / W, yGl / H, w / W, h / H];
    const k = 1 - Math.exp(-dt / 0.5);
    const switched = colScene !== -1 && colScene !== ctx.a;
    sceneColStep(sceneCol, rt.blurA.texture, (switched ? sceneColB : sceneCol)[0].texture, sceneColFirst ? 1 : k, rect);
    if (ctx.inTrans) sceneColStep(sceneColB, rt.blurB.texture, sceneColB[0].texture, wasTrans ? k : 1, rect);
    sceneColFirst = false;
    colScene = ctx.a;
    wasTrans = ctx.inTrans;
    gu.tSceneCol.value = sceneCol[0].texture;
    gu.tSceneColB.value = sceneColB[0].texture;
    gu.uHeadTrans.value = ctx.inTrans ? 1 : 0;

    // scene light: where the auto-focus point (the frame's brightest spot) is on screen, eased over 0.6 s
    const target = ctx.lightUv;
    const kl = light ? 1 - Math.exp(-dt / LIGHT_EASE) : 1;
    light = light ? [light[0] + (target[0] - light[0]) * kl, light[1] + (target[1] - light[1]) * kl] : target.slice();
    gu.uLight.value.set(light[0] * W, (1 - light[1]) * H);
    gu.uLightNorm.value = w;
    gu.uLightAmt.value = LIGHT_OFF ? 0 : SCENE_LIGHT;

    // snap hit (RGB split, brightness, two-step shake) and parallax: the headline only
    const u = (time - hitStart) / HIT.seconds;
    const decay = reduce || u < 0 || u >= 1 ? 0 : (1 - u) ** 3;          // 1 - easeOutCubic(u)
    gu.uHit.value = decay;
    gu.uHitSplit.value = HIT.splitPx * dpr * decay;
    const ht = time - hitStart;
    const shake = reduce || ht < 0 || ht >= 2 * HIT.shakeStep ? [0, 0] : hitShake[ht < HIT.shakeStep ? 0 : 1];
    const par = src.parallax || [0, 0];
    gu.uHeadShift.value.set((shake[0] + par[0]) * dpr, -(shake[1] + par[1]) * dpr);
  }

  /* ---- layout (the scrim only reads the headline's position, it never touches its styles) ---- */
  let W = 1, H = 1;
  let scrimFound = false;
  function measureHeadline() {
    const el = headline ? document.querySelector(headline) : null;
    let l = Infinity, tp = Infinity, r = -Infinity, b = -Infinity;
    const add = (rc) => {
      if (!rc || rc.width < 1 || rc.height < 1) return;
      l = Math.min(l, rc.left); tp = Math.min(tp, rc.top); r = Math.max(r, rc.right); b = Math.max(b, rc.bottom);
    };
    if (el) {
      // the text itself, not its containers: each line box of the small line, each art block, each credibility half
      el.querySelectorAll(".headline-small .headline-text").forEach((t) => [...t.getClientRects()].forEach(add));
      el.querySelectorAll(".headline-art .art-part").forEach((t) => add(t.getBoundingClientRect()));
      el.querySelectorAll(".headline-cred .half").forEach((t) => add(t.getBoundingClientRect()));
    }
    scrimFound = l < r;
    if (!scrimFound) return;
    const rx = (r - l) / 2 + SCRIM_PAD, ry = (b - tp) / 2 + SCRIM_PAD;
    fu.uScrimC.value.set(((l + r) / 2) * dpr, (window.innerHeight - (tp + b) / 2) * dpr);
    fu.uScrimR.value.set(rx * dpr, ry * dpr);
    fu.uScrimFall.value = Math.max(SCRIM_FALL_MIN, 0.5 * Math.min(rx, ry)) * dpr;
  }
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    W = Math.round(w * dpr);
    H = Math.round(h * dpr);
    const qw = Math.max(1, Math.round(W / 4)), qh = Math.max(1, Math.round(H / 4));
    for (const t of Object.values(rt)) t.setSize(qw, qh);
    gu.uRes.value.set(W, H);
    fu.uRes.value.set(W, H);
    cu.uRes.value.set(W, H);
    measureHeadline();
  }

  /* ---- glyph atlas + corpora ---- */
  const corpora = [];
  async function buildGlyphs() {
    const sample = [...new Set(SCENES.flatMap((s) => Array.from(s.corpus)))].join("");
    await loadFonts(sample);
    const { texts, replaced } = resolveCorpora(SCENES.map((s) => s.corpus));
    if (replaced.size) console.info("[ascii] replaced glyphs:", Object.fromEntries(replaced));
    canvas.dataset.replaced = JSON.stringify(Object.fromEntries(replaced));
    const chars = [" ", ...[...new Set(texts.flatMap((s) => Array.from(s)))].filter((c) => c !== " ").sort()];
    const indexOf = new Map(chars.map((c, i) => [c, i]));
    const atlas = buildAtlas(chars, dpr);
    if (disposed) return atlas.tex.dispose();
    gu.tAtlas.value = atlas.tex;
    gu.uAtlasRows.value = atlas.rows;
    texts.forEach((t, i) => (corpora[i] = corpusTexture(t, indexOf)));
  }

  /* ---- one frame ---- */
  const zoomProgress = (zoom) => clamp01((zoom - 1) / 1.6);
  function renderUnderlay(clip, focus, anchor, zoom, target) {
    sourceMat.uniforms.tVideo.value = clip.tex;
    sourceMat.uniforms.uCover.value.set(...coverScale(clip.v, W, H));
    sourceMat.uniforms.uFocus.value.set(focus[0], 1 - focus[1]);
    sourceMat.uniforms.uAnchorS.value.set(anchor[0], 1 - anchor[1]);
    sourceMat.uniforms.uZoom.value = zoom;
    sourceMat.uniforms.uGain.value = clip.gain;
    renderer.setRenderTarget(rt.src);
    renderer.render(sourceScene, ortho);
    blurMat.uniforms.tSrc.value = rt.src.texture;
    blurMat.uniforms.uDir.value.set(1 / rt.src.width, 0);
    renderer.setRenderTarget(rt.tmp);
    renderer.render(blurScene, ortho);
    blurMat.uniforms.tSrc.value = rt.tmp.texture;
    blurMat.uniforms.uDir.value.set(0, 1 / rt.src.height);
    renderer.setRenderTarget(target);
    renderer.render(blurScene, ortho);
  }

  let frameNo = 0;
  // a: scene index, cam: shot() of a, trans: progress 0..1 into a+1 (or null), time: clock
  function draw(a, cam, trans, time) {
    const A = SCENES[a], ca = clips[a];
    const b = (a + 1) % SCENES.length, B = SCENES[b], cb = clips[b];
    const inTrans = trans !== null;
    const { zoom, anchor } = cam;
    const zs = zoom * OVERSCAN;                                       // sampling zoom
    const coverA = coverScale(ca.v, W, H);
    const focus = clampFocus(cam.focus, anchor, zs, [coverA[0], coverA[1]]); // never sample outside the clip
    renderUnderlay(ca, focus, anchor, zs, rt.blurA);
    if (inTrans) renderUnderlay(cb, [0.5, 0.5], [0.5, 0.5], OVERSCAN, rt.blurB);
    renderer.setRenderTarget(null);

    // cells grow with the zoom around the screen point the camera zooms around (the anchor), so the grid
    // grows outward with the image; width stays exactly 0.6x the height (unrounded) so it never steps sideways
    const restH = REST_CELL * dpr, restW = REST_CELL * 0.6 * dpr;
    const gx = Math.round(W / 2 / restW) * restW + (anchor[0] - 0.5) * W;
    const gy = Math.round(H / 2 / restH) * restH + (0.5 - anchor[1]) * H;
    gu.uAnchor.value.set(gx, gy);
    gu.uCell.value.set(restW * zoom, restH * zoom);
    gu.uCols.value = Math.ceil(W / restW);
    gu.uScroll.value = Math.floor(time * 1.5);
    gu.uTime.value = time;
    gu.uZoom.value = zs;

    gu.tVidA.value = ca.tex; gu.tBlurA.value = rt.blurA.texture; gu.uGainA.value = ca.gain;
    gu.uCoverA.value.set(...coverA);
    gu.uFocusA.value.set(focus[0], 1 - focus[1]);
    gu.uAnchorS.value.set(anchor[0], 1 - anchor[1]);
    gu.uZp.value = zoomProgress(zoom);
    const hi = (S) => (S.highlight ? [S.highlight.warmth ?? 0, S.highlight.saturation ?? 1, S.highlight.from ?? 0.5] : [0, 1, 1]);
    gu.uHiA.value.set(...hi(A));
    gu.uHiB.value.set(...hi(B));
    gu.uFloorA.value = A.floor; gu.uBlackA.value = A.black;
    gu.uUnderA.value = A.underlay + (UNDERLAY_ZOOMED - A.underlay) * zoomProgress(zoom);
    gu.tCorpusA.value = corpora[a].tex; gu.uLenA.value = corpora[a].len;
    gu.tVidB.value = inTrans ? cb.tex : ca.tex; gu.tBlurB.value = inTrans ? rt.blurB.texture : rt.blurA.texture;
    gu.uGainB.value = cb.gain;
    gu.uCoverB.value.set(...coverScale(cb.v, W, H));
    gu.uFocusB.value.set(0.5, 0.5); // the incoming scene starts wide
    gu.uFloorB.value = B.floor; gu.uBlackB.value = B.black; gu.uUnderB.value = B.underlay;
    gu.tCorpusB.value = corpora[b].tex; gu.uLenB.value = corpora[b].len;
    gu.uTrans.value = inTrans ? 1 : 0;
    gu.uOrigin.value.set(A.path.A[0], 1 - A.path.A[1]);  // the next scene grows out of the outgoing subject
    gu.uR.value = inTrans ? 1.6 * expoInOut(trans) : 0;
    // the headline follows the reveal edge (EvalsHeadline reads this) and the scene light
    setWallpaperState({ trans: inTrans ? { origin: [gu.uOrigin.value.x, gu.uOrigin.value.y], r: gu.uR.value, time } : null });
    const lightA = cam.lightA || A.path.A;                              // auto-focus A, in the framed clip
    const lightUv = [anchor[0] + (lightA[0] - focus[0]) * zs, anchor[1] + (lightA[1] - focus[1]) * zs]; // where it is on screen
    updateHeadline(time, { a, inTrans, lightUv });
    renderer.setRenderTarget(null);

    // CRT layer
    const E = EFFECTS;
    halation.threshold = Math.min(0.95, (inTrans && trans > 0.5 ? cb : ca).p90);
    cu.uTime.value = time;
    cu.uBarrel.value = E.curvature.on ? E.curvature.barrel : 0;
    cu.uCornerR.value = E.curvature.on ? E.curvature.cornerRadius : 0;
    cu.uCornerSoft.value = E.curvature.cornerSoftness;
    cu.uCornerVig.value = E.curvature.on ? E.curvature.vignette : 0;
    cu.uChromaPx.value = E.chromatic.on ? E.chromatic.edgePx * dpr : 0;
    cu.uScanOpacity.value = E.scanlines.on ? E.scanlines.opacity : 0;
    cu.uScanBase.value = E.scanlines.base;
    cu.uScanDepth.value = E.scanlines.depth;
    cu.uScanShift.value = reduce ? 0 : Math.floor(time / E.scanlines.scrollSeconds); // pattern moves down 1px per step
    cu.uGlitch.value = E.glitch.on && !reduce && inTrans ? Math.sin(Math.PI * trans) : 0;
    cu.uSnapBlur.value = reduce ? 0 : cam.blur;
    cu.uSnapC.value.set(anchor[0], 1 - anchor[1]);
    cu.uBands.value = E.glitch.bands;
    cu.uBandPx.value = E.glitch.bandOffsetPx * dpr;
    cu.uBleedPx.value = E.glitch.bleedPx * dpr;
    cu.uTracking.value = E.glitch.trackingBar ? 1 : 0;

    if (frameNo % 30 === 0) measureHeadline();
    fu.uScrim.value = scrimFound && !SCRIM_OFF ? (window.innerWidth < 700 ? SCRIM_PHONE : SCRIM) : 0;
    grainPass.uniforms.uFrame.value = frameNo++;
    composer.render();
    canvas.dataset.scene = (inTrans && trans > 0.5 ? B : A).name;
    canvas.dataset.clip = `${ca.v.currentTime.toFixed(2)}`; // for captures: which clip frame is on screen
    canvas.dataset.ready = "1";
  }

  resize();
  window.addEventListener("resize", resize);

  let raf = 0, coverTimer = 0, stopHeadListen = null;
  const cleanup = () => {
    disposed = true;
    cancelAnimationFrame(raf);
    clearInterval(coverTimer);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", syncRunning);
    for (const c of clips) {
      c.disposed = true;
      c.v.pause(); c.v.removeAttribute("src"); c.v.load(); c.tex.dispose();
      if (c.blobUrl) URL.revokeObjectURL(c.blobUrl);
    }
    for (const t of Object.values(rt)) t.dispose();
    sceneCol.forEach((t) => t.dispose());
    sceneColB.forEach((t) => t.dispose());
    headTex.dispose();
    stopHeadListen?.();
    corpora.forEach((c) => c?.tex.dispose());
    gu.tAtlas.value?.dispose();
    halation.dispose();
    persistence.dispose();
    composer.dispose?.();
    renderer.dispose();
  };

  /* ---- frozen frame (?scene=&t=) or reduced motion: one still ---- */
  if (freeze || reduce) {
    const a = freeze ? Math.min(SCENES.length, Math.max(1, freeze.scene | 0)) - 1 : 0;
    const tau = freeze ? Math.min(SCENE_SECONDS - 0.001, Math.max(0, +freeze.t || 0)) : 0;
    const trans = tau >= TRANSITION_START ? (tau - TRANSITION_START) / TRANSITION_SECONDS : null;
    (async () => {
      await buildGlyphs();
      let path = SCENES[a].path;
      if (freeze && tau >= SNAP_START) {                      // auto-focus reads the frame at the snap start
        await cue(clips[a], CLIP_START + SNAP_START, false);
        path = autoFocus(clips[a].v, coverScale(clips[a].v, W, H), W / H, SCENES[a].autoFocus?.prefer) || path;
        canvas.dataset.af = JSON.stringify(path);
      }
      const jobs = [cue(clips[a], CLIP_START + tau, false)];
      // the incoming clip started PRELOAD_LEAD before the transition
      if (trans !== null) jobs.push(cue(clips[(a + 1) % SCENES.length], CLIP_START + PRELOAD_LEAD + (tau - TRANSITION_START), false));
      await Promise.all(jobs);
      if (disposed) return;
      measureHeadline();
      const cam = freeze ? { ...shot(SCENES[a], tau, path), lightA: path.A } : { zoom: 1, focus: [0.5, 0.5], anchor: [0.5, 0.5], blur: 0 };
      // dev: ?hit=<ms> renders the snap hit that many ms after it started (seeded shake)
      const hitMs = new URLSearchParams(location.search).get("hit");
      if (freeze && hitMs !== null) {
        let seed = 7;
        startHit((freeze ? tau : 0) - (+hitMs || 0) / 1000, () => ((seed = (seed * 16807) % 2147483647) / 2147483647));
      }
      const drawStill = () => draw(a, cam, trans, freeze ? tau : 0);
      drawStill();
      // no loop here: redraw the still whenever the headline (drawn into it) changes
      let pending = 0;
      stopHeadListen = onHeadlineChange(() => {
        if (pending || disposed) return;
        pending = requestAnimationFrame(() => { pending = 0; if (!disposed) drawStill(); });
      });
    })();
    return cleanup;
  }

  /* ---- live timeline: aurora, city, ocean, earth, black hole, repeat ---- */
  let cur = 0, tau = 0, nextCued = false, running = false, active = false, last = 0, clock = 0, held = 0;
  let af = null; // auto-focus result for the current scene visit
  let snapped = false;
  const DEV = Boolean(import.meta.env && import.meta.env.DEV);
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    clock += dt;
    const next = (cur + 1) % SCENES.length;
    if (!nextCued && tau >= TRANSITION_START - PRELOAD_LEAD) {
      nextCued = true;
      cue(clips[next], CLIP_START, true);
    }
    // hold at rest until the next clip has its first frame, then run the transition; re-cue it if it stalls
    if (tau < TRANSITION_START || clips[next].ready) {
      tau += dt;
      held = 0;
    } else if ((held += dt) > 3) {
      held = 0;
      cue(clips[next], CLIP_START, true);
    }
    if (tau >= SCENE_SECONDS) {
      clips[cur].v.pause();
      cur = next;
      tau -= SCENE_SECONDS;
      nextCued = false;
      af = null;
      snapped = false;
      warmAhead(cur);
      if (DEV) console.info(`[ascii] scene ${cur + 1}/${SCENES.length}: ${SCENES[cur].name}`);
    }
    const trans = tau >= TRANSITION_START ? (tau - TRANSITION_START) / TRANSITION_SECONDS : null;
    if (!snapped && tau >= SNAP_START) { snapped = true; emitSnapIn(cur); if (!reduce) startHit(clock); }
    if (!af && tau >= SNAP_START) {
      af = autoFocus(clips[cur].v, coverScale(clips[cur].v, W, H), W / H, SCENES[cur].autoFocus?.prefer) || SCENES[cur].path;
      canvas.dataset.af = JSON.stringify(af);
      if (DEV) console.info(`[ascii] auto-focus ${SCENES[cur].name}: A ${af.A.map((x) => x.toFixed(2))} B ${af.B.map((x) => x.toFixed(2))}`);
    }
    draw(cur, { ...shot(SCENES[cur], tau, af || SCENES[cur].path), lightA: (af || SCENES[cur].path).A }, trans, clock);
  }

  // pause while the tab is hidden or an app window covers the wallpaper
  function covered() {
    if (!coverSelector) return false;
    const area = window.innerWidth * window.innerHeight;
    for (const el of document.querySelectorAll(coverSelector)) {
      const r = el.getBoundingClientRect();
      const w = Math.max(0, Math.min(r.right, window.innerWidth) - Math.max(r.left, 0));
      const h = Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0));
      if (w * h >= area * 0.95 && getComputedStyle(el).display !== "none") return true;
    }
    return false;
  }
  function syncRunning() {
    const should = running && !document.hidden && !covered();
    if (should === active || disposed) return;
    active = should;
    canvas.dataset.paused = should ? "0" : "1";
    if (should) {
      clips[cur].v.play().catch(() => {});
      if (nextCued) clips[(cur + 1) % SCENES.length].v.play().catch(() => {});
      last = performance.now();
      raf = requestAnimationFrame(loop);
    } else {
      cancelAnimationFrame(raf);
      clips.forEach((c) => c.v.pause());
    }
  }
  document.addEventListener("visibilitychange", syncRunning);
  coverTimer = setInterval(syncRunning, 500);

  (async () => {
    await buildGlyphs();
    warm(clips[0]); // first in the download queue
    warmAhead(0);   // then the next two, each at least 6s before its transition
    await cue(clips[0], CLIP_START, true);
    if (disposed) return;
    running = true;
    syncRunning();
  })();

  return cleanup;
}
