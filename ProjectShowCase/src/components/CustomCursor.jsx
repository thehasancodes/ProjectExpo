import { useEffect, useRef } from "react";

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
    let lastTarget = null;
    let labelActive = false;

    const setMode = (target) => {
      if (!target?.closest) return;
      const hit = labels ? labels.find((l) => target.closest(l.selector)) : null;
      const isLink = !hit && Boolean(target.closest(interactive));
      ring.classList.remove(
        "size-[36px]", "size-[56px]", "size-[76px]",
        "-mt-[18px]", "-mt-[28px]", "-mt-[38px]",
        "-ml-[18px]", "-ml-[28px]", "-ml-[38px]",
        "border-accent", "bg-[rgba(255,77,46,0.12)]", "bg-accent",
      );
      ring.classList.add("size-[36px]", "-mt-[18px]", "-ml-[18px]");
      if (isLink) {
        ring.classList.remove("size-[36px]");
        ring.classList.remove("-mt-[18px]", "-ml-[18px]");
        ring.classList.add("size-[56px]", "-mt-[28px]", "-ml-[28px]", "border-accent", "bg-[rgba(255,77,46,0.12)]");
      }
      if (labels) {
        const isLabel = Boolean(hit);
        labelActive = isLabel;
        if (isLabel) {
          ring.classList.remove("size-[36px]", "size-[56px]", "-mt-[18px]", "-mt-[28px]", "-ml-[18px]", "-ml-[28px]");
          ring.classList.add("size-[76px]", "-mt-[38px]", "-ml-[38px]", "border-accent", "bg-accent");
        }
        if (label) {
          label.classList.toggle("opacity-100", isLabel);
        }
        offsetX = hit ? 46 : 0;
        offsetY = hit ? 42 : 0;
        if (label) label.textContent = hit ? hit.text : "";
      }
    };

    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX; y = e.clientY;
      lastTarget = e.target;
      if (!shown) {
        shown = true; rx = x; ry = y;
        dot.classList.remove("opacity-0");
        dot.classList.add("opacity-100");
        ring.classList.remove("opacity-0");
        ring.classList.add("opacity-100");
        root.classList.add("cursor-none", "[&_*]:cursor-none");
      }
      dot.style.transform = `translate3d(${x}px,${y}px,0)`;
      setMode(e.target);
    };
    const onDown = (e) => {
      if (e.pointerType !== "mouse") return;
      ring.classList.remove("size-[36px]", "size-[56px]", "size-[76px]");
      ring.classList.remove("-mt-[18px]", "-mt-[28px]", "-mt-[38px]", "-mt-[32px]");
      ring.classList.remove("-ml-[18px]", "-ml-[28px]", "-ml-[38px]", "-ml-[32px]");
      if (labelActive) {
        ring.classList.add("size-[64px]", "-mt-[32px]", "-ml-[32px]");
      } else {
        ring.classList.add("size-[28px]", "-mt-[14px]", "-ml-[14px]");
      }
    };
    const onUp = () => {
      ring.classList.remove("size-[28px]", "size-[64px]", "-mt-[14px]", "-mt-[32px]", "-ml-[14px]", "-ml-[32px]");
      setMode(lastTarget);
    };
    const onOut = (e) => {
      if (!e.relatedTarget) {
        shown = false;
        dot.classList.remove("opacity-100");
        dot.classList.add("opacity-0");
        ring.classList.remove("opacity-100");
        ring.classList.add("opacity-0");
        root.classList.remove("cursor-none", "[&_*]:cursor-none");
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
      root.classList.remove("cursor-none", "[&_*]:cursor-none");
    };
  }, [interactive, labels]);

  return (
    <>
      <div
        id="cur-ring"
        ref={ringRef}
        className="fixed top-0 left-0 z-[9999] grid size-[36px] -mt-[18px] -ml-[18px] place-items-center rounded-full border border-[rgba(236,235,228,0.55)] pointer-events-none opacity-0 transition-[opacity,width,height,margin,background-color,border-color] duration-250 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
        aria-hidden="true"
      >
        {labels && (
          <span
            id="cur-label"
            ref={labelRef}
            className="font-mono text-[0.625rem] tracking-[0.12em] text-ground uppercase opacity-0 transition-opacity duration-200"
          />
        )}
      </div>
      <div
        id="cur-dot"
        ref={dotRef}
        className="fixed top-0 left-0 z-[9999] size-[6px] -mt-[3px] -ml-[3px] rounded-full bg-accent pointer-events-none opacity-0 transition-opacity duration-250"
        aria-hidden="true"
      />
    </>
  );
}
