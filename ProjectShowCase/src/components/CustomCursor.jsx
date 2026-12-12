import { useEffect, useRef } from "react";
import "./CustomCursor.css";

// Dot + ring cursor. `interactive` is the selector that turns the ring into a
// "link" ring; `labels` ([{ selector, text }]) enables the labelled ring used on
// the home carousel ("View" / "Drag").
export default function CustomCursor({ interactive = 'a,button,[role="button"]', labels = null }) {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const labelRef = useRef(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let x = -100, y = -100, rx = -100, ry = -100, shown = false, offsetX = 0, offsetY = 0, raf = 0;

    const setMode = (target) => {
      if (!target?.closest) return;
      const hit = labels ? labels.find((l) => target.closest(l.selector)) : null;
      const isLink = !hit && Boolean(target.closest(interactive));
      ring.classList.toggle("is-link", isLink);
      if (labels) {
        ring.classList.toggle("is-label", Boolean(hit));
        root.classList.toggle("cur-label", Boolean(hit));
        offsetX = hit ? 46 : 0;
        offsetY = hit ? 42 : 0;
        if (label) label.textContent = hit ? hit.text : "";
      }
    };

    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX; y = e.clientY;
      if (!shown) {
        shown = true; rx = x; ry = y;
        root.classList.add("cur-on", "cur-hide-native");
      }
      dot.style.transform = `translate3d(${x}px,${y}px,0)`;
      setMode(e.target);
    };
    const onDown = (e) => { if (e.pointerType === "mouse") ring.classList.add("is-down"); };
    const onUp = () => ring.classList.remove("is-down");
    const onOut = (e) => {
      if (!e.relatedTarget) {
        shown = false;
        root.classList.remove("cur-on", "cur-label", "cur-hide-native");
      }
    };
    const follow = () => {
      const easing = reduced ? 1 : 0.18;
      rx += (x + offsetX - rx) * easing;
      ry += (y + offsetY - ry) * easing;
      ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      raf = requestAnimationFrame(follow);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.addEventListener("pointerout", onOut);
    raf = requestAnimationFrame(follow);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerout", onOut);
      root.classList.remove("cur-on", "cur-label", "cur-hide-native");
    };
  }, [interactive, labels]);

  return (
    <>
      <div id="cur-ring" ref={ringRef} className="cur-ring" aria-hidden="true">
        {labels && <span id="cur-label" ref={labelRef} />}
      </div>
      <div id="cur-dot" ref={dotRef} className="cur-dot" aria-hidden="true" />
    </>
  );
}
