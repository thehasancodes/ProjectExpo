import { useEffect } from "react";
import Button from "../components/Button.jsx";
import CustomCursor from "../components/CustomCursor.jsx";
import Header from "../components/Header.jsx";
import { demoPosterFallback } from "../demo/media.js";
import {
  getProjectDetail,
  getHostedProjects,
} from "../services/projectService.js";

// Tracks listeners registered by the page script so StrictMode cleanup is complete.
function runScript(init) {
  const added = [];
  const eventTarget = EventTarget.prototype;
  const originalAdd = eventTarget.addEventListener;
  eventTarget.addEventListener = function (type, fn, opts) {
    added.push([this, type, fn, opts]);
    return originalAdd.call(this, type, fn, opts);
  };
  let dispose;
  try {
    dispose = init();
  } finally {
    eventTarget.addEventListener = originalAdd;
  }
  return () => {
    added.forEach(([t, type, fn, opts]) => t.removeEventListener(type, fn, opts));
    if (typeof dispose === "function") dispose();
  };
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

function safeWebUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "#";
  } catch {
    return "#";
  }
}

function toDetailProject(project) {
  const members = Array.isArray(project.members) ? project.members : [];
  const hasLeadProfile =
    Boolean(project.leadProfile) ||
    Boolean(project.lead && typeof project.lead === "object");
  const lead =
    project.leadProfile ||
    (project.lead && typeof project.lead === "object"
      ? project.lead
      : members[0] || {
          name: project.lead || project.submittedByName || "Team Lead",
        });
  const initials = (name) =>
    String(name || "PS")
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || "")
      .join("")
      .toUpperCase();

  return {
    ...project,
    description: Array.isArray(project.description)
      ? project.description
      : [project.description].filter(Boolean),
    stack: Array.isArray(project.stack)
      ? project.stack
      : String(project.stack || "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
    lead: {
      ...lead,
      name: lead.name || "Team Lead",
      initials: lead.initials || initials(lead.name),
      role: lead.role || "Project Contributor",
      github: safeWebUrl(lead.github),
      handle: lead.handle || lead.email || "",
    },
    members: (hasLeadProfile ? members : members.slice(1)).map((member) => ({
      ...member,
      initials: member.initials || initials(member.name),
      role: member.role || "Contributor",
      detail: member.detail || member.email || "",
      handle: member.handle || member.email || "",
      github: safeWebUrl(member.github),
    })),
    poster:
      (project.thumbnailUrl || project.poster) && safeWebUrl(project.thumbnailUrl || project.poster) !== "#"
        ? project.thumbnailUrl || project.poster
        : demoPosterFallback,
    github: safeWebUrl(project.github),
    githubLabel:
      project.githubLabel ||
      String(project.github || "Repository not provided").replace(/^https?:\/\//, ""),
    liveUrl: safeWebUrl(project.liveUrl),
    liveLabel:
      project.liveLabel ||
      (project.liveUrl
        ? project.liveUrl.replace(/^https?:\/\//, "")
        : "Not provided"),
    cohort: project.cohort || "Practice School",
    duration: project.duration || (project.durationSeconds ? formatDuration(project.durationSeconds) : "00:00"),
    accent: project.accent || "#ff4d2e",
  };
}

function formatDuration(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

async function initPage() {

      let ambientAnimation;
      let scrollCueAnimation;
      // Public details read from the same published-project service as the listing.
      let hostedProjects = [];
      try {
        const projectParam = new URLSearchParams(window.location.search).get("project");
        if (projectParam) {
          const project = await getProjectDetail(projectParam);
          hostedProjects = project ? [project] : [];
        } else {
          hostedProjects = await getHostedProjects();
        }
      } catch (error) {
        console.error("Unable to load published projects:", error);
      }
      const projects = hostedProjects.map(toDetailProject);
      if (!projects.length) {
        document.querySelector(".ambient-bg").classList.add("hidden");
        document.getElementById("video-stage").classList.add("hidden");
        document.getElementById("project-details").classList.add("hidden");
        document.getElementById("project-empty-state").hidden = false;
        return () => {};
      }

      const ghSvg = `<svg class="size-[14px] fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .7a11.3 11.3 0 0 0-3.57 22.02c.57.1.78-.25.78-.55v-2.16c-3.18.69-3.85-1.34-3.85-1.34-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.68 1.25 3.33.96.1-.74.4-1.25.73-1.54-2.54-.29-5.21-1.27-5.21-5.66 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.45.11-3.03 0 0 .96-.31 3.12 1.17a10.8 10.8 0 0 1 5.68 0c2.16-1.48 3.12-1.17 3.12-1.17.62 1.58.23 2.74.11 3.03.73.8 1.18 1.82 1.18 3.07 0 4.4-2.67 5.36-5.22 5.65.41.36.78 1.07.78 2.16v3.2c0 .3.2.66.79.55A11.3 11.3 0 0 0 12 .7Z"/></svg>`;

      let isPlaying = false;
      let isMuted = true;
      let progressPct = 28;
      let playInterval = null;

      function getInitialSlug() {
        try {
          const params = new URLSearchParams(window.location.search);
          return params.get("project");
        } catch {
          return null;
        }
      }

      function renderProject(index) {
        const p = projects[index];
        document.documentElement.style.setProperty("--accent", p.accent);

        const stage = document.getElementById("video-stage");
        stage.style.setProperty("--backdrop", `url(${p.poster})`);

        const poster = document.getElementById("player-poster");
        poster.onerror = () => {
          poster.src = demoPosterFallback;
        };
        poster.src = p.poster;
        poster.alt = `${p.title} walkthrough`;
        playerVideo.poster = p.poster;
        playerVideo.pause();
        playerVideo.removeAttribute("src");
        playerVideo.hidden = !p.videoUrl;
        if (p.videoUrl) {
          playerVideo.src = p.videoUrl;
          playerVideo.load();
        }

        document.getElementById("project-index").textContent =
          `${String(index + 1).padStart(2, "0")} / ${String(projects.length).padStart(2, "0")}`;
        document.getElementById("project-category").textContent = p.category;
        document.getElementById("project-title").textContent = p.title;
        document.getElementById("project-headline").textContent = p.headline;

        const descEl = document.getElementById("project-description");
        descEl.innerHTML = p.description
          .map((para) => `<p>${escapeHtml(para)}</p>`)
          .join("");

        const stackEl = document.getElementById("project-stack");
        stackEl.innerHTML = p.stack
          .map((tech) => `<span class="border border-line bg-surface px-[12px] py-[6px] font-mono text-[0.6875rem] tracking-[0.06em]">${escapeHtml(tech)}</span>`)
          .join("");

        const ghLink = document.getElementById("github-repo-link");
        ghLink.href = p.github;
        document.getElementById("github-repo-text").textContent = p.githubLabel;

        const liveLink = document.getElementById("live-site-link");
        const liveBadge = document.getElementById("live-badge");
        liveLink.href = p.liveUrl;
        document.getElementById("live-site-text").textContent = p.liveLabel;
        liveBadge.style.display = p.isHosted ? "inline-flex" : "none";

        document.getElementById("meta-cohort").textContent = p.cohort;
        document.getElementById("meta-duration").textContent = p.duration;
        document.getElementById("timecode").textContent = `00:48 / ${p.duration}`;

        // Team Lead
        document.getElementById("team-size-label").textContent =
          `${1 + p.members.length} Members`;

        document.getElementById("team-lead-card").innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-[24px] border border-line bg-surface p-[24px]">
            <div class="flex items-center gap-[18px]">
              <div class="grid size-[52px] shrink-0 place-items-center bg-accent font-mono text-[0.9375rem] font-medium text-ground">${escapeHtml(p.lead.initials)}</div>
              <div class="grid gap-[4px]">
              <div class="flex flex-wrap items-center gap-[10px]">
                <span class="text-[1.25rem] font-semibold tracking-[-0.02em]">${escapeHtml(p.lead.name)}</span>
                <span class="border border-accent bg-[rgba(255,77,46,0.14)] px-[8px] py-[3px] font-mono text-[0.625rem] tracking-[0.08em] text-accent uppercase">Team Lead</span>
              </div>
              <span class="text-[0.9375rem] text-muted">${escapeHtml(p.lead.role)}</span>
            </div>
          </div>
          <div class="flex items-center gap-[12px]">
            <a class="inline-flex items-center gap-[6px] border border-line px-[12px] py-[8px] font-mono text-muted transition-colors hover:border-ink hover:text-ink" href="${p.lead.github}" target="_blank" rel="noreferrer">
              ${ghSvg}
              <span>${escapeHtml(p.lead.handle)}</span>
            </a>
          </div>
          </div>
        `;

        // Team Members
        document.getElementById("members-grid").innerHTML = p.members
          .map(
            (m) => `
          <article class="grid content-between gap-[14px] border border-line bg-surface p-[20px]">
            <div class="grid gap-[12px]">
              <div class="flex items-center gap-[12px]">
                <div class="grid size-[40px] shrink-0 place-items-center bg-line font-mono text-[0.8125rem] text-ink">${escapeHtml(m.initials)}</div>
                <div>
                  <h4 class="text-[1.0625rem] font-medium tracking-[-0.02em]">${escapeHtml(m.name)}</h4>
                  <span class="font-mono text-[0.625rem] tracking-[0.08em] text-accent uppercase">${escapeHtml(m.role)}</span>
                </div>
              </div>
              <p class="text-[0.875rem] leading-[1.5] text-muted">${escapeHtml(m.detail)}</p>
            </div>
            <div class="mono flex items-center justify-between border-t border-line pt-[12px] text-muted">
              <a href="${m.github}" target="_blank" rel="noreferrer">${escapeHtml(m.handle)} ↗</a>
            </div>
          </article>
        `,
          )
          .join("");

        // Switcher
        document.getElementById("switcher-list").innerHTML = projects
          .map(
            (item, idx) => `
          <button class="border border-line bg-surface px-[16px] py-[10px] text-[0.875rem] text-muted transition-colors hover:border-ink hover:text-ink ${idx === index ? "border-accent text-ink" : ""}" data-idx="${idx}">
            0${idx + 1} · ${escapeHtml(item.title)}
          </button>
        `,
          )
          .join("");

        document.querySelectorAll(".switcher-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            renderProject(Number(btn.dataset.idx));
            window.scrollTo({ top: 0, behavior: "smooth" });
          });
        });
      }

      // Player controls
      const playerPoster = document.getElementById("player-poster");
      const playerVideo = document.getElementById("player-video");
      const centerBtn = document.getElementById("player-center-btn");
      const playToggle = document.getElementById("play-toggle");
      const playIconPath = document.getElementById("play-icon-path");
      const scrubber = document.getElementById("scrubber");
      const scrubberFill = document.getElementById("scrubber-fill");
      const muteToggle = document.getElementById("mute-toggle");

      function setPlaying(next) {
        isPlaying = next;
        if (isPlaying && playerVideo.src) playerVideo.play().catch(() => { isPlaying = false; });
        else playerVideo.pause();
        playerPoster.classList.toggle("scale-[1.015]", isPlaying);
        centerBtn.classList.toggle("opacity-0", isPlaying);
        playToggle.textContent = isPlaying ? "Pause" : "Play";
        playIconPath.setAttribute(
          "d",
          isPlaying ? "M6 5h4v14H6zm8 0h4v14h-4z" : "M8 5v14l11-7z",
        );
        clearInterval(playInterval);
        if (isPlaying && !playerVideo.src) {
          playInterval = setInterval(() => {
            progressPct = progressPct >= 100 ? 0 : progressPct + 0.5;
            scrubberFill.style.width = `${progressPct}%`;
          }, 250);
        }
      }

      centerBtn.addEventListener("click", () => setPlaying(!isPlaying));
      playToggle.addEventListener("click", () => setPlaying(!isPlaying));
      muteToggle.addEventListener("click", () => {
        isMuted = !isMuted;
        playerVideo.muted = isMuted;
        muteToggle.textContent = isMuted ? "Sound Off" : "Sound On";
      });
      scrubber.addEventListener("click", (e) => {
        const rect = scrubber.getBoundingClientRect();
        progressPct = Math.max(
          0,
          Math.min(100, ((e.clientX - rect.left) / rect.width) * 100),
        );
        scrubberFill.style.width = `${progressPct}%`;
        if (Number.isFinite(playerVideo.duration) && playerVideo.duration > 0) {
          playerVideo.currentTime = playerVideo.duration * (progressPct / 100);
        }
      });

      playerVideo.addEventListener("timeupdate", () => {
        if (!Number.isFinite(playerVideo.duration) || playerVideo.duration <= 0) return;
        progressPct = (playerVideo.currentTime / playerVideo.duration) * 100;
        scrubberFill.style.width = `${progressPct}%`;
        const formatTime = (time) => `${String(Math.floor(time / 60)).padStart(2, "0")}:${String(Math.floor(time % 60)).padStart(2, "0")}`;
        document.getElementById("timecode").textContent = `${formatTime(playerVideo.currentTime)} / ${formatTime(playerVideo.duration)}`;
      });
      playerVideo.addEventListener("ended", () => setPlaying(false));


      function updateScrollProgress() {
        const progress = Math.max(0, Math.min(1, window.scrollY / 380));
        document.documentElement.style.setProperty(
          "--scroll-progress",
          progress.toFixed(3),
        );
      }
      window.addEventListener("scroll", updateScrollProgress, { passive: true });
      updateScrollProgress();

      const ambientTrack = document.getElementById("ambient-track");
      ambientTrack.replaceChildren();
      if (ambientTrack) {
        [...projects, ...projects].forEach((item) => {
          const card = document.createElement("div");
          card.className = "aspect-video flex-[0_0_460px] overflow-hidden opacity-[0.65]";
          const image = document.createElement("img");
          image.className = "block size-full object-cover";
          image.alt = "";
          image.src = item.poster;
          image.addEventListener(
            "error",
            () => {
              image.src = demoPosterFallback;
            },
            { once: true },
          );
          card.appendChild(image);
          ambientTrack.appendChild(card);
        });
        ambientAnimation = ambientTrack.animate(
          [{ transform: "translateX(0)" }, { transform: "translateX(-50%)" }],
          { duration: 42000, iterations: Infinity, easing: "linear" },
        );
      }

      const scrollCueArrow = document.getElementById("scroll-cue-arrow");
      scrollCueAnimation = scrollCueArrow.animate(
        [
          { transform: "translateY(0)" },
          { offset: 0.5, transform: "translateY(4px)" },
          { transform: "translateY(0)" },
        ],
        { duration: 1800, iterations: Infinity, easing: "ease-in-out" },
      );

      const slug = getInitialSlug();
      const foundIdx = projects.findIndex((p) => p.slug === slug);
      renderProject(foundIdx >= 0 ? foundIdx : 0);

      return () => {
        clearInterval(playInterval);
        ambientAnimation?.cancel();
        scrollCueAnimation?.cancel();
      };
}

export default function ProjectDetail() {
  useEffect(() => runScript(initPage), []);
  return (
    <div className="min-h-dvh scroll-smooth overflow-x-hidden bg-ground font-display text-[1.125rem] leading-[1.5] text-ink antialiased">
      <Header
        className="fixed inset-x-0 top-0 z-30 flex items-center justify-between bg-[linear-gradient(180deg,rgba(17,18,14,0.72),transparent)] px-[clamp(20px,5vw,72px)] py-[24px] backdrop-blur-[8px]"
        logoClassName="flex items-center gap-[11px] text-[1.375rem] font-extrabold tracking-[-0.04em]"
        logoHref="/projects"
        markClassName="inline-block size-[14px] shrink-0 rotate-45 bg-accent"
      >
        <a
          href="/projects"
          className="inline-flex min-h-11 items-center gap-[8px] border border-[rgba(236,235,228,0.2)] bg-[rgba(17,18,14,0.55)] px-[14px] py-[8px] font-mono text-[0.6875rem] tracking-[0.1em] text-ink uppercase transition-[border-color,color,transform] duration-200 hover:-translate-x-[2px] hover:border-accent hover:text-accent max-[400px]:px-[10px]"
        >
          &larr; Projects
        </a>
      </Header>

    <main>
      <p
        id="project-empty-state"
        className="mx-auto mt-[180px] w-fit border border-line bg-surface px-6 py-5 text-muted"
        hidden
      >
        This project is not currently published.
      </p>
      <div className="ambient-bg pointer-events-none fixed inset-0 z-0 flex items-center overflow-hidden blur-[14px] saturate-[0.85] brightness-[0.58] opacity-[calc(1-var(--scroll-progress,0)*0.92)] scale-[1.04]" aria-hidden="true">
        <div id="ambient-track" className="ambient-track flex gap-[28px] pl-[28px]" />
      </div>
      <section id="video-stage" className="video-stage relative flex min-h-screen flex-col items-center justify-start overflow-hidden px-[clamp(20px,5vw,72px)] pt-[76px] pb-[36px]">
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(circle_at_50%_42%,rgba(17,18,14,calc(0.16+var(--scroll-progress,0)*0.84))_0%,rgba(17,18,14,calc(0.45+var(--scroll-progress,0)*0.55))_72%,rgba(17,18,14,calc(0.68+var(--scroll-progress,0)*0.32))_100%)] transition-[background] duration-[100ms] ease-linear" />
        <div className="stage-inner relative z-[2] grid w-full max-w-[920px] gap-[18px]">
          <div id="player-shell" className="player-shell group relative aspect-video max-h-[634px] w-full overflow-hidden border border-[rgba(236,235,228,0.16)] bg-[#080906] shadow-[0_36px_100px_rgba(0,0,0,0.72)]">
            <img id="player-poster" className="player-poster pointer-events-none absolute inset-0 block size-full object-cover transition-transform duration-[600ms] ease-out" src="https://lh3.googleusercontent.com/aida/ALJJyrDDVtB5mFLsRdPPH22uMq4pc-W_0v9rKSGHhni18Oo8DD03EqWUhIeT7cpYUvP-Aw-ykyCP7rX9FI6C6vm8-WYXmqmWxg0oJEID8dsUSzXDGUZYCn9otjjXFT9ZL0inUgnzobE6JYC3MaeBVzMECr46Oh1GPux7wfXtKxa3zGQXJb92d2k5c7JIoNUQ_nBGHkXHG_pKAHuB0e2xiHxUm_kV7Wat324oe8y1y_ZAZeOA1cxTjGThlHEQdFKUDLafw" alt="Lead Management walkthrough" />
            <video id="player-video" className="absolute inset-0 block size-full object-contain" playsInline preload="metadata" muted />
            <Button id="player-center-btn" className="player-center-btn absolute inset-0 m-auto grid size-[76px] place-items-center rounded-full border border-[rgba(236,235,228,0.45)] bg-[rgba(17,18,14,0.72)] text-ink backdrop-blur-[10px] transition-[transform,background-color,border-color,opacity] duration-[250ms] group-hover:opacity-100 hover:scale-[1.08] hover:border-accent hover:bg-accent hover:text-ground" aria-label="Play or pause walkthrough">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path id="play-icon-path" d="M8 5v14l11-7z" />
              </svg>
            </Button>
            <div className="player-controls absolute inset-x-0 bottom-0 grid gap-[10px] bg-[linear-gradient(180deg,transparent,rgba(8,9,6,0.88))] px-[20px] pt-[28px] pb-[16px]">
              <div id="scrubber" className="scrubber relative h-[4px] w-full cursor-pointer bg-[rgba(236,235,228,0.2)]" role="slider" aria-label="Video progress">
                <div id="scrubber-fill" className="scrubber-fill relative h-full w-[28%] bg-accent transition-[width] duration-200">
                  <span className="absolute top-[-3px] right-[-5px] size-[10px] rounded-full bg-ink" />
                </div>
              </div>
              <div className="controls-row flex items-center justify-between gap-[16px]">
                <div className="controls-left flex items-center gap-[14px]">
                  <Button id="play-toggle" className="ctrl-btn mono inline-flex items-center gap-[6px] text-ink opacity-[0.85] transition-[opacity,color] duration-200 hover:text-accent hover:opacity-100">Play</Button>
                  <span id="timecode" className="timecode mono text-muted tabular-nums">00:48 / 02:45</span>
                </div>
                <div className="controls-right flex items-center gap-[14px]">
                  <Button id="mute-toggle" className="ctrl-btn mono inline-flex items-center gap-[6px] text-ink opacity-[0.85] transition-[opacity,color] duration-200 hover:text-accent hover:opacity-100">Sound Off</Button>
                </div>
              </div>
            </div>
          </div>

          <div className="stage-caption flex flex-wrap items-end justify-between gap-[24px]">
            <div className="stage-title-group grid gap-[8px]">
              <div className="stage-meta-line flex items-center gap-[14px]">
                <span id="project-index" className="mono text-muted">01 / 05</span>
                <span id="project-category" className="mono text-accent">Product walkthrough</span>
              </div>
              <h1 id="project-title" className="text-[clamp(2.125rem,5vw,4rem)] leading-[0.94] font-semibold tracking-[-0.055em]">Lead Management</h1>
            </div>
            <a href="#project-details" className="scroll-cue mono inline-flex items-center gap-[10px] py-[10px] text-muted transition-colors hover:text-ink">
              Scroll for project details <span id="scroll-cue-arrow" className="arrow inline-block">&darr;</span>
            </a>
          </div>
        </div>
      </section>

      <section id="project-details" className="details-section relative z-[2] border-t border-[rgba(44,45,38,calc(0.4+var(--scroll-progress,0)*0.6))] bg-[rgba(17,18,14,calc(0.45+var(--scroll-progress,0)*0.55))] px-[clamp(20px,5vw,72px)] pt-[81px] pb-[84px] backdrop-blur-[24px]">
        <div className="mx-auto grid w-full max-w-[1080px] gap-[64px]">
          <div className="grid items-start gap-[clamp(28px,5vw,64px)] min-[861px]:grid-cols-[minmax(0,1.65fr)_minmax(280px,1fr)]">
            <div>
              <span className="mono mb-[14px] block text-accent">Project Description</span>
              <h2 id="project-headline" className="mb-[20px] text-[clamp(1.5rem,2.8vw,2.25rem)] leading-[1.12] font-medium tracking-[-0.04em]" />
              <div id="project-description" className="grid max-w-[65ch] gap-[16px] text-[1.0625rem] leading-[1.65] text-muted" />
              <div id="project-stack" className="mt-[24px] flex flex-wrap gap-[8px]" />
            </div>

            <aside className="grid gap-[18px] border border-line bg-surface p-[24px]">
              <span className="font-mono text-muted">Repository &amp; Deployment</span>

              <a id="github-repo-link" className="flex items-center justify-between gap-[12px] border border-line bg-ground px-[16px] py-[14px] transition-[border-color,transform] hover:translate-x-[3px] hover:border-accent" href="#" target="_blank" rel="noreferrer">
                <div className="flex min-w-0 items-center gap-[12px]">
                  <svg className="size-[18px] shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 .7a11.3 11.3 0 0 0-3.57 22.02c.57.1.78-.25.78-.55v-2.16c-3.18.69-3.85-1.34-3.85-1.34-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.68 1.25 3.33.96.1-.74.4-1.25.73-1.54-2.54-.29-5.21-1.27-5.21-5.66 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.45.11-3.03 0 0 .96-.31 3.12 1.17a10.8 10.8 0 0 1 5.68 0c2.16-1.48 3.12-1.17 3.12-1.17.62 1.58.23 2.74.11 3.03.73.8 1.18 1.82 1.18 3.07 0 4.4-2.67 5.36-5.22 5.65.41.36.78 1.07.78 2.16v3.2c0 .3.2.66.79.55A11.3 11.3 0 0 0 12 .7Z" />
                  </svg>
                  <div className="grid min-w-0 gap-[2px]">
                    <span className="text-[0.9375rem] font-medium">GitHub Repository</span>
                    <span id="github-repo-text" className="truncate font-mono text-[0.6875rem] text-muted" />
                  </div>
                </div>
                <span className="shrink-0 font-mono">&nearrow;</span>
              </a>

              <a id="live-site-link" className="flex items-center justify-between gap-[12px] border border-line bg-ground px-[16px] py-[14px] transition-[border-color,transform] hover:translate-x-[3px] hover:border-accent" href="#" target="_blank" rel="noreferrer">
                <div className="flex min-w-0 items-center gap-[12px]">
                  <svg className="size-[18px] shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8ZM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96ZM4.26 14a8.26 8.26 0 0 1 0-4h3.38a16.52 16.52 0 0 0-.14 2 16.52 16.52 0 0 0 .14 2Zm.82 2h2.95a15.65 15.65 0 0 0 1.38 3.56A8.03 8.03 0 0 1 5.08 16Zm2.95-8H5.08a8.03 8.03 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.03 8ZM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96ZM14.34 14H9.66a14.7 14.7 0 0 1-.16-2 14.7 14.7 0 0 1 .16-2h4.68a14.7 14.7 0 0 1 .16 2 14.7 14.7 0 0 1-.16 2Zm.25 5.56A15.65 15.65 0 0 0 15.97 16h2.95a8.03 8.03 0 0 1-4.33 3.56ZM16.36 14c.09-.66.14-1.33.14-2s-.05-1.34-.14-2h3.38a8.26 8.26 0 0 1 0 4Z" />
                  </svg>
                  <div className="grid min-w-0 gap-[2px]">
                    <span className="text-[0.9375rem] font-medium">Hosted Website</span>
                    <span id="live-site-text" className="truncate font-mono text-[0.6875rem] text-muted" />
                  </div>
                </div>
                <span id="live-badge" className="inline-flex shrink-0 items-center gap-[6px] font-mono text-[0.625rem] tracking-[0.08em] text-[#a5b8a0] uppercase">
                  <span className="size-[6px] rounded-full bg-[#a5b8a0]" />
                  Live
                </span>
              </a>

              <div className="grid grid-cols-2 gap-[12px] border-t border-line pt-[16px]">
                <div className="grid gap-[3px]">
                  <span className="font-mono text-[0.625rem] text-muted">Cohort</span>
                  <span id="meta-cohort" className="text-[0.875rem]">Practice School &rsquo;26</span>
                </div>
                <div className="grid gap-[3px]">
                  <span className="font-mono text-[0.625rem] text-muted">Duration</span>
                  <span id="meta-duration" className="text-[0.875rem]">02:45</span>
                </div>
              </div>
            </aside>
          </div>

          <div className="grid gap-[28px] border-t border-line pt-[52px]">
            <div className="flex flex-wrap items-end justify-between gap-[16px]">
              <div>
                <span className="mono mb-[14px] block text-accent">Team &amp; Contributors</span>
                <h3 className="text-[clamp(1.625rem,3vw,2.375rem)] font-medium tracking-[-0.04em]">Built by</h3>
              </div>
              <span id="team-size-label" className="mono text-muted">4 Members</span>
            </div>

            <div id="team-lead-card" />
            <div id="members-grid" className="grid grid-cols-1 gap-[18px] min-[861px]:grid-cols-3" />
          </div>

          <div className="grid gap-[16px] border-t border-line pt-[40px]">
            <span className="mono text-muted">Switch Project Walkthrough</span>
            <div id="switcher-list" className="flex flex-wrap gap-[10px]" />
          </div>
        </div>
      </section>
    </main>

      <CustomCursor interactive={'a,button,[role="button"],[role="slider"]'} />
    </div>
  );
}
