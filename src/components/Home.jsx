import { useEffect } from "react";
import clsx from "clsx";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Draggable } from "gsap/Draggable";

import useWindowStore from "#store/window";
import useLocationStore from "#store/location";
import { locations } from "#constants";

const projects = locations.work?.children ?? [];

// keep desktop folders clear of the headline: any folder whose box touches it moves to the nearest free grid slot
const SLOT_W = 112, SLOT_H = 108, EDGE = 16, HEADLINE_PAD = 12, FOLDER_PAD = 8, TOP_RESERVE = 48, DOCK_RESERVE = 110;
const overlaps = (a, b, pad = 0) =>
  a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
const rectAt = (x, y, w, h) => ({ left: x, top: y, right: x + w, bottom: y + h });

function keepFoldersClear() {
  const block = document.querySelector("#welcome .headline-block");
  const folders = [...document.querySelectorAll("#home li.folder")];
  if (!block || !folders.length || getComputedStyle(folders[0]).display === "none") return;

  // folders moved last time go back to their own spot first, then get re-checked
  folders.forEach((el) => {
    if (!el.dataset.relocated) return;
    el.style.left = el.style.top = "";
    delete el.dataset.relocated;
    gsap.set(el, { x: 0, y: 0 });
  });

  const head = block.getBoundingClientRect();
  const vw = window.innerWidth, vh = window.innerHeight;
  const rects = new Map(folders.map((el) => [el, el.getBoundingClientRect()]));

  for (const el of folders) {
    const r = rects.get(el);
    if (!overlaps(r, head, HEADLINE_PAD)) continue;
    const w = r.width, h = r.height, cx = r.left + w / 2, cy = r.top + h / 2;
    const slots = [];
    for (let y = TOP_RESERVE; y + h <= vh - DOCK_RESERVE; y += SLOT_H)
      for (let x = EDGE; x + w <= vw - EDGE; x += SLOT_W) slots.push([x, y]);
    slots.sort((a, b) => Math.hypot(a[0] + w / 2 - cx, a[1] + h / 2 - cy) - Math.hypot(b[0] + w / 2 - cx, b[1] + h / 2 - cy));
    const free = slots.find(([x, y]) => {
      const s = rectAt(x, y, w, h);
      if (overlaps(s, head, HEADLINE_PAD)) return false;
      for (const [other, o] of rects) if (other !== el && overlaps(s, o, FOLDER_PAD)) return false;
      return true;
    });
    if (!free) continue;
    const parent = (el.offsetParent || document.body).getBoundingClientRect();
    gsap.set(el, { x: 0, y: 0 });
    el.style.left = `${free[0] - parent.left}px`;
    el.style.top = `${free[1] - parent.top}px`;
    el.dataset.relocated = "1";
    rects.set(el, el.getBoundingClientRect());
  }
}

const Home = () => {
  const { openWindow } = useWindowStore();
  const { setActiveLocation } = useLocationStore();

  const handleOpenProjectFinder = (project) => {
    setActiveLocation(project);
    openWindow("finder");
  };

  useGSAP(() => {
    Draggable.create(".folder", {
      // a folder the user placed is theirs: keep it where it was dropped unless it lands on the headline
      onDragEnd() {
        delete this.target.dataset.relocated;
        keepFoldersClear();
      },
    });
  }, []);

  useEffect(() => {
    let raf = requestAnimationFrame(keepFoldersClear);
    const again = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(keepFoldersClear);
    };
    window.addEventListener("resize", again);
    window.addEventListener("headline:layout", again);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", again);
      window.removeEventListener("headline:layout", again);
    };
  }, []);

  return (
    <section id="home">
      <ul>
        {projects.map((project) => (
          <li
            key={project.id}
            className={clsx("group folder", project.windowPosition)}
            onClick={() => handleOpenProjectFinder(project)}
          >
            <img src={project.icon} />
            <p>{project.name}</p>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default Home;
