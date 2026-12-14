import { useEffect, useRef } from "react";
import { asciiCinema } from "./AsciiCinema";
import { WINDOW_CONFIG } from "#constants";

// ASCII video wallpaper behind the desktop UI: 5 scenes, zooms, noise-reveal transitions.
// Debug: ?scene=<1-5>&t=<seconds> freezes the timeline at that point.
// Rendering pauses while the tab is hidden or an app window covers the whole screen.
const coverSelector = Object.keys(WINDOW_CONFIG).flatMap((k) => [`#${k}`, `#mobile-${k}`]).join(",");

const AnimatedWallpaper = () => {
  const ref = useRef(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const freeze = q.has("scene") && q.has("t") ? { scene: parseInt(q.get("scene"), 10), t: parseFloat(q.get("t")) } : null;
    // the WebGL canvas is opaque black until its first frame: keep it invisible over the poster (App.jsx) until then
    const canvas = ref.current;
    const show = () => { if (canvas.dataset.ready === "1") canvas.style.opacity = "1"; };
    const watch = new MutationObserver(show);
    watch.observe(canvas, { attributes: true, attributeFilter: ["data-ready"] });
    const stop = asciiCinema(canvas, { freeze, coverSelector });
    return () => { watch.disconnect(); stop(); };
  }, []);
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, zIndex: 0, pointerEvents: "none", opacity: 0, transition: "opacity 400ms ease" }}
    />
  );
};

export default AnimatedWallpaper;
