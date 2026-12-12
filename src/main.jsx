import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const videos = [
  {
    title: "Lead Management",
    category: "Product walkthrough",
    preview: "/videos/lead-management-preview.mp4",
    full: "/videos/lead-management-full.mp4",
    poster: "/videos/lead-management-poster.webp",
    github: "https://github.com/",
    accent: "#ff4d2e",
  },
  {
    title: "Skill Tracker",
    category: "Product walkthrough",
    preview: "/videos/skill-tracker-preview.mp4",
    full: "/videos/skill-tracker-full.mp4",
    poster: "/videos/skill-tracker-poster.webp",
    github: "https://github.com/",
    accent: "#dfbb7e",
  },
  {
    title: "Skill Tracker Mobile App",
    category: "Product walkthrough",
    preview: "/videos/skilltracker-mobile-app-preview.mp4",
    full: "/videos/skilltracker-mobile-app-full.mp4",
    poster: "/videos/skilltracker-mobile-app-poster.webp",
    github: "https://github.com/",
    accent: "#91a7bb",
  },
  {
    title: "Timegen",
    category: "Product walkthrough",
    preview: "/videos/timegen-preview.mp4",
    full: "/videos/timegen-full.mp4",
    poster: "/videos/timegen-poster.webp",
    github: "https://github.com/",
    accent: "#a5b8a0",
  },
  {
    title: "AI Counsellor",
    category: "Product walkthrough",
    preview: "/videos/ai-counsellor-preview.mp4",
    full: "/videos/ai-counsellor-full.mp4",
    poster: "/videos/ai-counsellor-poster.webp",
    github: "https://github.com/",
    accent: "#b7a6d9",
  },
];

const curlStripBends = [-12, -6, 9, 18, 9, -6, -12];

function Header() {
  return (
    <header>
      <a href="#hero" className="logo">
        <i />
        Practice School
      </a>
      <span className="header-note mono">Independent creative practice</span>
    </header>
  );
}

function Snowfall() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 56 }, (_, index) => ({
        left: `${(index * 37) % 101}%`,
        size: `${8 + (index % 4) * 2}px`,
        duration: `${7 + (index % 7) * 1.6}s`,
        delay: `${-(index % 12) * 1.3}s`,
        drift: `${-40 + (index % 9) * 10}px`,
        opacity: 0.65 + (index % 4) * 0.08,
      })),
    [],
  );
  return (
    <div className="snow-layer" aria-hidden="true">
      {flakes.map((flake, index) => (
        <span
          key={index}
          className="snowflake"
          style={{
            "--left": flake.left,
            "--size": flake.size,
            "--duration": flake.duration,
            "--delay": flake.delay,
            "--drift": flake.drift,
            "--flake-opacity": flake.opacity,
          }}
        />
      ))}
    </div>
  );
}

function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const labelRef = useRef(null);
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches)
      return undefined;
    const root = document.documentElement;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let x = -100,
      y = -100,
      rx = -100,
      ry = -100,
      shown = false,
      offsetX = 0,
      offsetY = 0,
      frame;
    const setMode = (target) => {
      const ring = ringRef.current;
      if (!ring || !target?.closest) return;
      const isCard = target.closest(".video-card");
      const isDrag = target.closest(".carousel-viewport");
      const isInteractive = target.closest('a,button,[role="button"]');
      const mode = isCard
        ? "label"
        : isDrag
          ? "label"
          : isInteractive
            ? "link"
            : "";
      ring.classList.toggle("is-link", mode === "link");
      ring.classList.toggle("is-label", mode === "label");
      root.classList.toggle("cur-label", mode === "label");
      offsetX = mode === "label" ? 46 : 0;
      offsetY = mode === "label" ? 42 : 0;
      if (labelRef.current)
        labelRef.current.textContent = isCard ? "View" : isDrag ? "Drag" : "";
    };
    const move = (event) => {
      if (event.pointerType !== "mouse") return;
      x = event.clientX;
      y = event.clientY;
      if (!shown) {
        shown = true;
        rx = x;
        ry = y;
        root.classList.add("cur-on", "cur-hide-native");
      }
      if (dotRef.current)
        dotRef.current.style.transform = `translate3d(${x}px,${y}px,0)`;
      setMode(event.target);
    };
    const down = (event) => {
      if (event.pointerType === "mouse")
        ringRef.current?.classList.add("is-down");
    };
    const up = () => ringRef.current?.classList.remove("is-down");
    const out = (event) => {
      if (!event.relatedTarget) {
        shown = false;
        root.classList.remove("cur-on", "cur-label", "cur-hide-native");
      }
    };
    const follow = () => {
      const easing = reduced ? 1 : 0.18;
      rx += (x + offsetX - rx) * easing;
      ry += (y + offsetY - ry) * easing;
      if (ringRef.current)
        ringRef.current.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      frame = requestAnimationFrame(follow);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.addEventListener("pointerout", out);
    frame = requestAnimationFrame(follow);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("pointerout", out);
      root.classList.remove("cur-on", "cur-label", "cur-hide-native");
    };
  }, []);
  return (
    <>
      <div ref={ringRef} className="cur-ring" aria-hidden="true">
        <span ref={labelRef} />
      </div>
      <div ref={dotRef} className="cur-dot" aria-hidden="true" />
    </>
  );
}

function ProjectCountdown({
  startNumber = 25,
  targetNumber,
  windDirection = "right",
}) {
  const [count, setCount] = useState(startNumber);
  const [started, setStarted] = useState(false);
  const [departingPages, setDepartingPages] = useState([]);
  const containerRef = useRef(null);
  const nextPageId = useRef(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!("IntersectionObserver" in window)) {
      setStarted(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!started || count <= targetNumber) return;

    const remaining = count - targetNumber;
    const progress = Math.max(0, (4 - remaining) / 3);
    const delay = remaining > 4 ? 180 : 180 + 800 * progress ** 2;
    const timer = setTimeout(() => {
      const page = { id: nextPageId.current++, value: count };
      setDepartingPages((pages) => [...pages, page]);
      setCount((value) => value - 1);
    }, delay);
    return () => clearTimeout(timer);
  }, [count, started, targetNumber]);

  const flipStyle =
    windDirection === "left"
      ? { "--flip-drift": "-8px" }
      : { "--flip-drift": "8px" };

  return (
    <div
      ref={containerRef}
      className="project-countdown"
      style={flipStyle}
      aria-label={`${targetNumber} projects`}
    >
      <div
        className={`countdown-stack ${started && count <= targetNumber ? "is-settled" : ""}`}
        aria-hidden="true"
      >
        <div className="countdown-sheet countdown-sheet--back" />
        <div className="countdown-sheet countdown-sheet--under">
          <span className="countdown-number">
            {String(Math.max(targetNumber, count - 1)).padStart(2, "0")}
          </span>
        </div>
        <div className="countdown-sheet countdown-sheet--current">
          <span className="countdown-number">
            {String(count).padStart(2, "0")}
          </span>
          <span className="countdown-label">Projects</span>
        </div>
        {departingPages.map((page) => (
          <div
            key={page.id}
            className="countdown-sheet countdown-sheet--departing"
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget)
                setDepartingPages((pages) =>
                  pages.filter((item) => item.id !== page.id),
                );
            }}
          >
            <div className="countdown-curl-strips" aria-hidden="true">
              {curlStripBends.map((bend, index) => (
                <span
                  key={index}
                  className="countdown-curl-strip"
                  style={{
                    "--strip-top": `${(index * 100) / curlStripBends.length}%`,
                    "--strip-height": `${100 / curlStripBends.length}%`,
                    "--strip-delay": `${index * 18}ms`,
                    "--strip-bend": `${bend}deg`,
                    "--strip-bend-end": `${-bend * 0.65}deg`,
                    "--strip-shade": `${0.08 + Math.abs(bend) * 0.012}`,
                  }}
                />
              ))}
            </div>
            <span className="countdown-number">
              {String(page.value).padStart(2, "0")}
            </span>
            <span className="countdown-label">Projects</span>
          </div>
        ))}
        <span className="countdown-holder" />
      </div>
    </div>
  );
}

function VideoCard({ video, index, active, onOpen, modalOpen }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const preview = videoRef.current;
    if (!preview) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !modalOpen) preview.play().catch(() => {});
        else preview.pause();
      },
      { threshold: 0.35 },
    );

    observer.observe(preview);
    return () => observer.disconnect();
  }, [modalOpen]);

  return (
    <div
      className={`video-card ${active ? "active" : ""}`}
      onClick={() => onOpen(index)}
      onKeyDown={(e) => e.key === "Enter" && onOpen(index)}
      role="button"
      tabIndex="0"
      aria-label={`Play ${video.title}`}
      style={{ "--accent": video.accent }}
    >
      <div className="video-frame">
        <video
          ref={videoRef}
          src={video.preview}
          poster={video.poster}
          muted
          autoPlay
          loop
          playsInline
          preload="metadata"
        />
        <span className="play-mark">↗</span>
      </div>
      <div className="video-meta">
        <span className="mono">
          0{index + 1} / {String(videos.length).padStart(2, "0")}
        </span>
        <span className="mono">{video.category}</span>
        <h2>{video.title}</h2>
        <a
          className="github-link"
          href={video.github}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          aria-label={`Open GitHub for ${video.title}`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 .7a11.3 11.3 0 0 0-3.57 22.02c.57.1.78-.25.78-.55v-2.16c-3.18.69-3.85-1.34-3.85-1.34-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.68 1.25 3.33.96.1-.74.4-1.25.73-1.54-2.54-.29-5.21-1.27-5.21-5.66 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.45.11-3.03 0 0 .96-.31 3.12 1.17a10.8 10.8 0 0 1 5.68 0c2.16-1.48 3.12-1.17 3.12-1.17.62 1.58.23 2.74.11 3.03.73.8 1.18 1.82 1.18 3.07 0 4.4-2.67 5.36-5.22 5.65.41.36.78 1.07.78 2.16v3.2c0 .3.2.66.79.55A11.3 11.3 0 0 0 12 .7Z" />
          </svg>
          <span className="mono">GitHub</span>
        </a>
      </div>
    </div>
  );
}

function VideoModal({ index, onClose }) {
  useEffect(() => {
    const close = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);
  if (index == null) return null;
  const video = videos[index];
  return (
    <div
      className="video-modal"
      role="dialog"
      aria-modal="true"
      aria-label={video.title}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ "--backdrop": `url(${video.poster})` }}
    >
      <div className="modal-video-shell">
        <button className="modal-close mono" onClick={onClose}>
          Close ✕
        </button>
        <video
          src={video.full}
          controls
          autoPlay
          playsInline
          muted
          preload="auto"
        />
        <div className="modal-caption">
          <span className="mono">{video.category}</span>
          <h2>{video.title}</h2>
        </div>
      </div>
    </div>
  );
}

function Projects() {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(null);
  const timer = useRef(null);
  const carouselRef = useRef(null);
  const activeRef = useRef(active);
  const selectRef = useRef(null);
  const swipeStart = useRef(null);
  const isDragging = useRef(false);
  const suppressClickUntil = useRef(0);
  useEffect(() => {
    timer.current = setInterval(
      () => setActive((current) => (current + 1) % videos.length),
      5000,
    );
    return () => clearInterval(timer.current);
  }, []);
  const select = (index) => {
    setActive(index);
    clearInterval(timer.current);
    timer.current = setInterval(
      () => setActive((current) => (current + 1) % videos.length),
      5000,
    );
  };
  useEffect(() => {
    activeRef.current = active;
    selectRef.current = select;
  }, [active, select]);
  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    let accumulatedDelta = 0;
    let gestureHandled = false;
    let idleTimer;
    const handleWheel = (event) => {
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;
      if (!delta) return;

      event.preventDefault();
      const scale =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 16
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? window.innerHeight
            : 1;
      accumulatedDelta += delta * scale;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        accumulatedDelta = 0;
        gestureHandled = false;
      }, 180);

      if (gestureHandled || Math.abs(accumulatedDelta) < 30) return;
      gestureHandled = true;
      const direction = accumulatedDelta > 0 ? 1 : -1;
      accumulatedDelta = 0;
      selectRef.current?.(
        (activeRef.current + direction + videos.length) % videos.length,
      );
    };

    carousel.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      clearTimeout(idleTimer);
      carousel.removeEventListener("wheel", handleWheel);
    };
  }, []);
  const handlePointerDown = (event) => {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0))
      return;
    swipeStart.current = { x: event.clientX, y: event.clientY };
    isDragging.current = false;
  };
  const handlePointerMove = (event) => {
    const start = swipeStart.current;
    if (!start) return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 8 || Math.abs(deltaX) <= Math.abs(deltaY)) return;

    if (!isDragging.current) {
      isDragging.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
  };
  const handlePointerUp = (event) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    const wasDragging = isDragging.current;
    isDragging.current = false;
    if (!start) return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (!wasDragging || Math.abs(deltaX) < 40 || Math.abs(deltaX) <= Math.abs(deltaY)) return;

    suppressClickUntil.current = Date.now() + 400;
    select((active + (deltaX < 0 ? 1 : -1) + videos.length) % videos.length);
  };
  const handleClickCapture = (event) => {
    if (Date.now() < suppressClickUntil.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  const loopedVideos = [...videos, ...videos, ...videos];
  return (
    <section id="hero" className="projects-page">
      <div className="projects-heading">
        <span className="mono"> Our</span>
        <div className="projects-heading-row">
          <h1>
            Projects<span>.</span>
          </h1>
          <ProjectCountdown targetNumber={videos.length} />
        </div>
        <p>Ideas in motion, built with feeling.</p>
      </div>
      <div
        ref={carouselRef}
        className="carousel-viewport"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          swipeStart.current = null;
          isDragging.current = false;
        }}
        onClickCapture={handleClickCapture}
      >
        <div
          className="video-track"
          style={{ "--position": active + videos.length }}
        >
          {loopedVideos.map((video, index) => {
            const logicalIndex = index % videos.length;
            return (
              <VideoCard
                key={`${video.title}-${index}`}
                video={video}
                index={logicalIndex}
                active={
                  logicalIndex === active && index === active + videos.length
                }
                onOpen={setOpen}
                modalOpen={open != null}
              />
            );
          })}
        </div>
      </div>
      <div className="carousel-controls">
        <span className="mono">Drag to explore / click to watch</span>
        <div className="dots">
          {videos.map((video, index) => (
            <button
              key={video.title + index}
              className={index === active ? "selected" : ""}
              onClick={() => select(index)}
              aria-label={`Go to project ${index + 1}`}
            />
          ))}
        </div>
        <span className="mono">Auto / 05 sec</span>
      </div>
      <VideoModal index={open} onClose={() => setOpen(null)} />
    </section>
  );
}

function App() {
  return (
    <>
      <Header />
      <main>
        <Projects />
      </main>
      <Snowfall />
      <CustomCursor />
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);
