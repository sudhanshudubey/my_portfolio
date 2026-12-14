/*
 * Link between the DOM headline (EvalsHeadline.js) and the wallpaper (AsciiCinema.js), so the headline can be drawn
 * as part of the wallpaper image.
 *
 * A source is { version, rect(), paint(ctx, dpr) }:
 * - version goes up whenever the headline looks different (glyph, fade, band, layout);
 * - rect() is the <pre>'s screen rect (CSS px);
 * - paint() draws the current state into a 2D context sized rect x dpr: red = █ and scrambled glyphs, green = the
 *   box-drawing shadow cells.
 */
let source = null;
const listeners = new Set();

export function setHeadlineSource(s) {
  source = s;
  notifyHeadline();
}

export function clearHeadlineSource(s) {
  if (source === s) source = null;
  notifyHeadline();
}

export const getHeadlineSource = () => source;

// the wallpaper only listens when it is not running its own loop (frozen captures, reduced motion)
export function onHeadlineChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notifyHeadline() {
  listeners.forEach((fn) => fn());
}

/*
 * What the wallpaper is doing, for the headline's scene-reactive effects. Written by the wallpaper every frame:
 * { trans: null | { origin: [x, y] (screen uv, bottom-left), r, time } } — the noise-reveal edge of a transition.
 */
let wallpaperState = { trans: null };
export const setWallpaperState = (s) => { wallpaperState = s; };
export const getWallpaperState = () => wallpaperState;
