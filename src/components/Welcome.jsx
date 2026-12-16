import { useEffect, useRef, useState } from "react";
import "@fontsource/geist-mono/400.css";
import "@fontsource/jetbrains-mono/700.css";
import { createEvalsHeadline } from "./EvalsHeadline.js";

const HEADLINE = "Sudhanshu Dubey, applied AI engineer. Evals over vibes.";
// "I" is glued to "ship" (no-break space) so a wrap never leaves it alone at the end of a line
const SMALL = "Applied AI engineer. I\u00a0ship LLM systems that are measured, not guessed.";
// a HUD-style label: one line on desktop; below 700px the two halves stack as two explicit lines
const CREDIBILITY = ["Founder, Divinark · since 2023", "MSc Data Science & AI Strategy, emlyon"];
const TYPE_MS = 14;

const skipTyping = () => {
  const q = new URLSearchParams(window.location.search);
  return q.has("hl") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
};

const Welcome = () => {
  const blockRef = useRef(null);
  const preRef = useRef(null);
  const smallRef = useRef(null);
  const credRef = useRef(null);
  const [instant] = useState(skipTyping);
  const [typed, setTyped] = useState(instant ? SMALL.length : 0);
  const [credIn, setCredIn] = useState(false);

  useEffect(() => {
    const h = createEvalsHeadline({
      pre: preRef.current,
      block: blockRef.current,
      follow: [smallRef.current, credRef.current], // parallax moves them with the drawn headline
      onCredVisible: () => setCredIn(true),
    });
    let interval = 0;
    if (instant) {
      h.typingStarted(performance.now() - 200); // t0 = now
    } else {
      const start = performance.now();
      h.typingStarted(start); // the art starts sweeping 200 ms in, while the line is still typing
      // count from the clock, not the ticks, so a busy main thread can't slow the typing down
      interval = setInterval(() => {
        const n = Math.min(SMALL.length, Math.floor((performance.now() - start) / TYPE_MS));
        setTyped(n);
        if (n >= SMALL.length) {
          clearInterval(interval);
        }
      }, TYPE_MS);
    }
    return () => {
      clearInterval(interval);
      h.destroy();
    };
  }, [instant]);

  return (
    <section id="welcome">
      <h1 className="sr-only">{HEADLINE}</h1>
      <div className="headline-block" ref={blockRef} aria-hidden="true">
        {/* the untyped part keeps its space, so the line never reflows while typing */}
        <p className="headline-small" ref={smallRef}>
          <span className="headline-text">
            {SMALL.slice(0, typed)}
            <span className="headline-untyped">{SMALL.slice(typed)}</span>
          </span>
        </p>
        <pre className="headline-art" ref={preRef} aria-hidden="true" />
        <p className={`headline-cred${credIn ? " in" : ""}`} ref={credRef}>
          <span className="headline-text">
            <span className="half">{CREDIBILITY[0]}</span>
            <span className="sep" aria-hidden="true">/</span>
            <span className="half">{CREDIBILITY[1]}</span>
          </span>
        </p>
      </div>
    </section>
  );
};

export default Welcome;
