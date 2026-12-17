import { useEffect } from "react";
import Button from "../components/Button.jsx";
import CustomCursor from "../components/CustomCursor.jsx";
import Header from "../components/Header.jsx";
import Modal from "../components/Modal.jsx";
import { CurtainSidebar } from "../components/Sidebar.jsx";
import { demoPosterFallback } from "../demo/media.js";
import { getSession } from "../services/authService.js";
import { getHostedProjects, getProjectFileUrl, getPublishedProjectMedia } from "../services/projectService.js";
import { isApiMode } from "../services/dataMode.js";

const CURSOR_LABELS = [
  { selector: ".video-card", text: "View" },
  { selector: ".carousel-viewport", text: "Drag" },
];
const EMPTY_POSTER = demoPosterFallback;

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
  let isDisposed = false;
  let result;
  try {
    result = init(() => !isDisposed);
  } finally {
    eventTarget.addEventListener = originalAdd;
  }
  if (result && typeof result.then === "function") {
    result
      .then((cleanup) => {
        if (typeof cleanup !== "function") return;
        if (isDisposed) cleanup();
        else dispose = cleanup;
      })
      .catch((error) => console.error("Unable to initialize the projects page.", error));
  } else {
    dispose = result;
  }
  return () => {
    isDisposed = true;
    added.forEach(([t, type, fn, opts]) => t.removeEventListener(type, fn, opts));
    if (typeof dispose === "function") dispose();
  };
}

async function initPage(isActive) {

      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      // The service supplies the shared demo/API data source for this page.
      const escapeHtml = (value) => String(value || "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
      }[char]));
      const safeWebUrl = (value) => {
        try {
          const parsed = new URL(value);
          return ["http:", "https:"].includes(parsed.protocol) ? escapeHtml(value) : "#";
        } catch {
          return "#";
        }
      };
      const safeVideoUrl = (value) => {
        if (!value) return "";
        try {
          const parsed = new URL(value, window.location.href);
          return ["http:", "https:", "blob:"].includes(parsed.protocol)
            ? parsed.href
            : "";
        } catch {
          return "";
        }
      };
      let hostedProjects = [];
      try {
        hostedProjects = await getHostedProjects();
      } catch (error) {
        console.error("Unable to load published projects:", error);
      }
      if (!isActive()) return () => {};
      const videos = hostedProjects.map((project) => {
        const members = Array.isArray(project.members) ? project.members : [];
        const lead =
          project.leadProfile ||
          (project.lead && typeof project.lead === "object"
            ? project.lead
            : members[0] || {
                name: project.lead || project.submittedByName || "Student Team",
                email: "",
              });
        const hasLeadProfile = Boolean(project.leadProfile) ||
          Boolean(project.lead && typeof project.lead === "object");
        const teamMembers = hasLeadProfile ? members : members.slice(1);
        const initials = (name) => String(name || "PS").split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
        const description = Array.isArray(project.description)
          ? project.description
          : [project.description].filter(Boolean);
        const stack = Array.isArray(project.stack)
          ? project.stack
          : String(project.stack || "").split(",").map((item) => item.trim()).filter(Boolean);
        return {
          projectId: isApiMode ? project.id : "",
          slug: escapeHtml(project.slug),
          detailUrl: `/project-detail?project=${encodeURIComponent(project.id || project.slug)}`,
          title: escapeHtml(project.title),
          category: escapeHtml(project.category || "Student Project"),
          poster: escapeHtml(project.poster || EMPTY_POSTER),
          videoUrl: safeVideoUrl(project.videoUrl),
          walkthroughKey: escapeHtml(project.walkthroughKey),
          github: safeWebUrl(project.github),
          githubLabel: escapeHtml(project.githubLabel || (project.github || "Repository not provided").replace(/^https?:\/\//, "")),
          liveUrl: safeWebUrl(project.liveUrl),
          liveLabel: escapeHtml(project.liveLabel || (project.liveUrl ? project.liveUrl.replace(/^https?:\/\//, "") : "Not provided")),
          accent: project.accent || "#ff4d2e",
          headline: escapeHtml(project.headline || description[0]),
          description: description.map(escapeHtml),
          stack: stack.map(escapeHtml),
          lead: {
            name: escapeHtml(lead.name),
            initials: lead.initials || initials(lead.name),
            role: escapeHtml(lead.role || "Project Contributor"),
            github: safeWebUrl(lead.github),
            handle: escapeHtml(lead.handle || lead.email || ""),
          },
          members: teamMembers.map((member) => ({
            name: escapeHtml(member.name),
            initials: member.initials || initials(member.name),
            role: escapeHtml(member.role || "Contributor"),
            detail: escapeHtml(member.detail || member.email || ""),
            handle: escapeHtml(member.handle || member.email || ""),
            github: safeWebUrl(member.github),
          })),
        };
      });
      const currentSession = getSession();
      const headerAuthButton = document.getElementById("header-auth-btn");
      if (currentSession) {
        headerAuthButton.textContent = "My Profile";
        headerAuthButton.href = "/profile";
      }

      const curlStripBends = [-12, -6, 9, 18, 9, -6, -12];

      // ProjectCountdown
      (function initCountdown() {
        const container = document.getElementById("project-countdown");
        const stack = document.getElementById("countdown-stack");
        const underNum = document.getElementById("countdown-under-number");
        const currentNum = document.getElementById("countdown-current-number");
        const currentSheet = stack.querySelector(".countdown-sheet--current");
        const targetNumber = videos.length;
        container.setAttribute("aria-label", `${targetNumber} published project${targetNumber === 1 ? "" : "s"}`);
        let count = targetNumber ? targetNumber + 15 : 0;
        let started = false;

        function renderNumbers() {
          underNum.textContent = String(Math.max(targetNumber, count - 1)).padStart(2, "0");
          currentNum.textContent = String(count).padStart(2, "0");
          if (started && count <= targetNumber) {
            currentSheet.classList.remove(
              "bg-[rgba(255,255,255,0.85)]",
              "backdrop-blur-[4px]",
              "border-[rgba(255,255,255,0.62)]",
              "shadow-[0_12px_30px_rgba(0,0,0,0.16)]",
            );
            currentSheet.classList.add(
              "bg-[#f1f0e9]",
              "border-[rgba(255,255,255,0.9)]",
              "shadow-[0_14px_32px_rgba(0,0,0,0.24)]",
            );
          }
        }

        function spawnDepartingPage(value) {
          const page = document.createElement("div");
          page.className =
            "countdown-sheet countdown-sheet--departing absolute inset-0 z-[2] origin-top flex flex-col items-center justify-center gap-[5px] overflow-hidden border border-[rgba(255,255,255,0.62)] bg-[rgba(255,255,255,0.85)] text-[#24251f] shadow-[0_12px_30px_rgba(0,0,0,0.16)] backdrop-blur-[4px] [backface-visibility:hidden] [transform-style:preserve-3d] [will-change:transform,opacity]";

          const strips = document.createElement("div");
          strips.className =
            "countdown-curl-strips pointer-events-none absolute inset-0 z-[1] overflow-visible [transform-style:preserve-3d]";
          strips.setAttribute("aria-hidden", "true");
          curlStripBends.forEach((bend, index) => {
            const strip = document.createElement("span");
            strip.className =
              "countdown-curl-strip absolute top-[var(--strip-top)] left-0 h-[var(--strip-height)] w-full origin-top [background:linear-gradient(180deg,rgba(255,255,255,0.32),rgba(255,255,255,0.02)_40%,rgba(28,29,25,var(--strip-shade)))] opacity-0 [backface-visibility:hidden] [will-change:transform,opacity,filter]";
            strip.style.setProperty("--strip-top", `${(index * 100) / curlStripBends.length}%`);
            strip.style.setProperty("--strip-height", `${100 / curlStripBends.length}%`);
            strip.style.setProperty("--strip-delay", `${index * 18}ms`);
            strip.style.setProperty("--strip-bend", `${bend}deg`);
            strip.style.setProperty("--strip-bend-end", `${-bend * 0.65}deg`);
            strip.style.setProperty("--strip-shade", `${0.08 + Math.abs(bend) * 0.012}`);
            strips.appendChild(strip);
          });

          const numSpan = document.createElement("span");
          numSpan.className =
            "countdown-number relative z-[2] max-[700px]:text-[2.125rem] font-display text-[clamp(2.125rem,4.2vw,3.125rem)] leading-none font-extrabold tracking-[-0.07em] tabular-nums";
          numSpan.textContent = String(value).padStart(2, "0");

          const labelSpan = document.createElement("span");
          labelSpan.className =
            "countdown-label relative z-[2] font-mono text-[0.5rem] tracking-[0.16em] text-[#77776f] uppercase";
          labelSpan.textContent = "Projects";

          page.appendChild(strips);
          page.appendChild(numSpan);
          page.appendChild(labelSpan);
          stack.appendChild(page);
          page.addEventListener(
            "animationend",
            (event) => {
              if (event.target === page) page.remove();
            },
            { once: true },
          );
        }

        function step() {
          if (!started || count <= targetNumber) return;
          const remaining = count - targetNumber;
          const progress = Math.max(0, (4 - remaining) / 3);
          const delay = remaining > 4 ? 180 : 180 + 800 * progress ** 2;
          setTimeout(() => {
            spawnDepartingPage(count);
            count -= 1;
            renderNumbers();
            step();
          }, delay);
        }

        function start() {
          if (started) return;
          started = true;
          step();
        }

        renderNumbers();
        if (!("IntersectionObserver" in window)) {
          start();
        } else {
          const observer = new IntersectionObserver(
            ([entry]) => {
              if (entry.isIntersecting) {
                start();
                observer.disconnect();
              }
            },
            { threshold: 0.5 },
          );
          observer.observe(container);
        }
      })();

      // Projects Carousel & Modal
      const disposeProjects = (function initProjects() {
        const track = document.getElementById("video-track");
        const viewport = document.getElementById("carousel-viewport");
        const previousButton = document.getElementById("carousel-prev");
        const nextButton = document.getElementById("carousel-next");
        const dotsContainer = document.getElementById("carousel-dots");
        const modal = document.getElementById("video-modal");
        const modalClose = document.getElementById("modal-close");
        const modalPoster = document.getElementById("modal-poster");
        const modalVideo = document.getElementById("modal-video");
        const modalCategory = document.getElementById("modal-category");
        const modalTitle = document.getElementById("modal-title");
        track.replaceChildren();
        dotsContainer.replaceChildren();

        let position = videos.length; // continuous slot index; never wraps, so the track always slides forward/backward
        let openIndex = null;
        let timer = null;
        let swipeStart = null;
        let isDragging = false;
        let suppressClickUntil = 0;

        if (videos.length === 0) {
          previousButton.hidden = true;
          nextButton.hidden = true;
          track.classList.add("min-h-[280px]", "justify-center", "items-center", "p-[28px]", "transform-none");
          track.classList.remove("[transform:translateX(calc(50%-(var(--position)*(var(--card-width)+var(--card-gap)))-var(--card-width)/2))]");
          track.innerHTML = `
            <div class="w-full max-w-[520px] border border-line bg-surface p-[42px] text-center">
              <span class="mono text-accent">Showcase · 00</span>
              <h2 class="mt-[14px] mb-[8px] text-[clamp(1.5rem,4vw,2.375rem)] tracking-[-0.05em]">No published projects yet</h2>
              <p class="text-muted">Approved student projects will appear here.</p>
            </div>`;
          document.querySelector(".carousel-controls").classList.add("hidden");
          return () => {};
        }

        const n = videos.length;
        const mod = (value) => ((value % n) + n) % n;
        const PREVIEW_DURATION_SECONDS = 5;
        const cardElements = [];
        const dotElements = [];
        if (n < 2) {
          previousButton.hidden = true;
          nextButton.hidden = true;
        }

        videos.forEach((video, index) => {
          const card = document.createElement("div");
          card.className =
            "video-card group relative z-0 flex-[0_0_var(--card-width)] text-left opacity-[0.34] max-[700px]:opacity-[0.2] scale-[0.82] origin-top transition-[opacity,transform] duration-[600ms]";
          card.setAttribute("role", "button");
          card.setAttribute("tabindex", "0");
          card.setAttribute("aria-label", `Play ${video.title}`);
          card.style.setProperty("--accent", video.accent);

          card.innerHTML = `
            <div class="video-frame relative aspect-video overflow-hidden bg-[linear-gradient(135deg,#25261f,var(--accent))] shadow-[0_16px_70px_rgba(0,0,0,0.28)]">
              <video class="video-poster absolute inset-0 block h-full max-h-full w-full max-w-full object-cover saturate-[0.72] contrast-[1.05] transition-[filter_450ms,transform_700ms] group-hover:saturate-[0.95] group-hover:contrast-[1.08] group-hover:scale-[1.025]" poster="${video.poster}" muted loop playsinline preload="metadata" aria-label="${video.title} project video"></video>
              <span class="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.08),transparent_50%,rgba(0,0,0,0.35))]"></span>
              <span class="play-mark absolute right-[20px] bottom-[18px] z-[1] grid size-[48px] place-items-center rounded-full border border-[rgba(255,255,255,0.55)] text-[1.375rem] transition-[background-color,color,transform] duration-[250ms] group-hover:rotate-45 group-hover:bg-ink group-hover:text-ground">↗</span>
            </div>
            <div class="video-meta grid grid-cols-2 gap-[8px] pt-[15px]">
              <span class="mono">0${index + 1} / ${String(videos.length).padStart(2, "0")}</span>
              <span class="mono text-right text-accent">${video.category}</span>
              <h2 class="col-span-full text-[clamp(1.75rem,3.5vw,3.25rem)] leading-[0.95] font-medium tracking-[-0.06em]">${video.title}</h2>
              <a
                class="github-link col-span-full inline-flex w-max items-center gap-[7px] text-[0.6875rem] text-muted transition-[color,transform] hover:translate-x-[3px] hover:text-ink"
                href="${video.github}"
                target="_blank"
                rel="noreferrer"
                aria-label="Open GitHub for ${video.title}"
              >
                <svg class="size-[15px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 .7a11.3 11.3 0 0 0-3.57 22.02c.57.1.78-.25.78-.55v-2.16c-3.18.69-3.85-1.34-3.85-1.34-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.68 1.25 3.33.96.1-.74.4-1.25.73-1.54-2.54-.29-5.21-1.27-5.21-5.66 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.45.11-3.03 0 0 .96-.31 3.12 1.17a10.8 10.8 0 0 1 5.68 0c2.16-1.48 3.12-1.17 3.12-1.17.62 1.58.23 2.74.11 3.03.73.8 1.18 1.82 1.18 3.07 0 4.4-2.67 5.36-5.22 5.65.41.36.78 1.07.78 2.16v3.2c0 .3.2.66.79.55A11.3 11.3 0 0 0 12 .7Z" />
                </svg>
                <span class="mono">GitHub</span>
              </a>
            </div>
          `;

          card.addEventListener("click", () => openModal(index));
          card.addEventListener("keydown", (e) => {
            if (e.key === "Enter") openModal(index);
          });
          const gh = card.querySelector(".github-link");
          gh.addEventListener("click", (e) => e.stopPropagation());

          track.appendChild(card);
          const videoElement = card.querySelector(".video-poster");
          const frame = card.querySelector(".video-frame");
          const handleCardMetadata = () => {
            if (!videoElement.videoWidth || !videoElement.videoHeight) return;
            const isPortrait = videoElement.videoHeight > videoElement.videoWidth;
            videoElement.classList.toggle("object-contain", isPortrait);
            videoElement.classList.toggle("object-cover", !isPortrait);
            frame.classList.toggle("bg-black", isPortrait);
            frame.style.backgroundImage = isPortrait ? "none" : "";
          };
          const handlePreviewTime = () => {
            if (
              videoElement.duration > PREVIEW_DURATION_SECONDS &&
              videoElement.currentTime >= PREVIEW_DURATION_SECONDS
            ) {
              videoElement.currentTime = 0;
            }
          };
          videoElement.addEventListener("loadedmetadata", handleCardMetadata);
          videoElement.addEventListener("timeupdate", handlePreviewTime);
          cardElements.push({
            card,
            videoElement,
            handleCardMetadata,
            handlePreviewTime,
            index,
            slot: index,
          });
        });

        videos.forEach((video, index) => {
          const dot = document.createElement("button");
          dot.className = "size-[7px] rounded-full bg-line transition-all duration-200";
          dot.setAttribute("aria-label", `Go to project ${index + 1}`);
          dot.addEventListener("click", () => select(index));
          dotsContainer.appendChild(dot);
          dotElements.push(dot);
        });

        const getActive = () => mod(position);
        const getVisibleIndexes = (active = getActive()) =>
          new Set([mod(active - 1), active, mod(active + 1)]);

        // Card width + gap: moving a card one full lap along the track shifts it by n * step.
        let step = 0;
        function measure() {
          const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
          step = cardElements[0].card.offsetWidth + gap;
        }

        function shiftCard(c) {
          c.card.style.translate = c.slot === c.index ? "" : `${(c.slot - c.index) * step}px 0`;
        }

        // Each card sits on the slot nearest the centre (slot = index + k * n), so the list wraps
        // around. Big lists only move a card when its new slot is a few slots from the centre
        // (still off-screen), so cards never pop in or out of view. Small lists always use the nearest slot.
        const REACH = n >= 10 ? 4 : Infinity;
        function placeCards() {
          cardElements.forEach((c) => {
            const nearest = c.index + Math.round((position - c.index) / n) * n;
            if (nearest !== c.slot && Math.abs(nearest - position) <= REACH) {
              c.slot = nearest;
              shiftCard(c);
            }
          });
        }

        function setCardState({ card }, isActive) {
          card.classList.toggle("opacity-[0.34]", !isActive);
          card.classList.toggle("max-[700px]:opacity-[0.2]", !isActive);
          card.classList.toggle("scale-[0.82]", !isActive);
          card.classList.toggle("opacity-100", isActive);
          card.classList.toggle("scale-100", isActive);
          const poster = card.querySelector(".video-poster");
          poster.classList.toggle("saturate-[0.72]", !isActive);
          poster.classList.toggle("contrast-[1.05]", !isActive);
          poster.classList.toggle("saturate-[0.95]", isActive);
          poster.classList.toggle("contrast-[1.08]", isActive);
          poster.classList.toggle("scale-[1.025]", isActive);
        }

        const mediaUrlPromises = new Map();
        const generatedVideoUrls = new Set();
        let mediaDisposed = false;
        function resolveVideoUrl(video) {
          if (video.videoUrl) return Promise.resolve(video.videoUrl);
          if (video.previewUrl && !video.projectId) return Promise.resolve(video.previewUrl);
          if (video.projectId) {
            const cached = mediaUrlPromises.get(video.projectId);
            if (!cached || cached.expiresAt <= Date.now()) {
              const request = getPublishedProjectMedia(video.projectId)
                .then((media) => {
                  if (!media) return "";
                  video.poster = media.thumbnailUrl || video.poster;
                  video.previewUrl = media.previewUrl || "";
                  const card = cardElements.find((entry) => entry.index === videos.indexOf(video))?.videoElement;
                  if (card && video.poster) card.poster = video.poster;
                  if (openIndex === videos.indexOf(video) && video.poster) {
                    modalPoster.src = video.poster;
                  }
                  return video.previewUrl;
                })
                .catch((error) => {
                  console.error("Unable to load published project media.", error);
                  return "";
                });
              mediaUrlPromises.set(video.projectId, {
                promise: request,
                expiresAt: Date.now() + 4 * 60 * 1000,
              });
            }
            return mediaUrlPromises.get(video.projectId).promise;
          }
          if (!video.walkthroughKey) return Promise.resolve("");
          if (!mediaUrlPromises.has(video.walkthroughKey)) {
            const request = getProjectFileUrl(video.walkthroughKey)
              .then((url) => {
                if (url && url.startsWith("blob:")) {
                  if (mediaDisposed) URL.revokeObjectURL(url);
                  else generatedVideoUrls.add(url);
                }
                return url || "";
              })
              .catch((error) => {
                console.error("Unable to load project walkthrough.", error);
                return "";
              });
            mediaUrlPromises.set(video.walkthroughKey, request);
          }
          return mediaUrlPromises.get(video.walkthroughKey);
        }

        function pauseCardVideo(videoElement) {
          videoElement.pause();
          if (videoElement.hasAttribute("src")) {
            videoElement.removeAttribute("src");
            videoElement.load();
          }
        }

        function syncCardPlayback(active) {
          const visibleIndexes = getVisibleIndexes(active);
          cardElements.forEach(({ videoElement, index }) => {
            if (!visibleIndexes.has(index) || openIndex !== null || reducedMotion) {
              pauseCardVideo(videoElement);
              return;
            }
            resolveVideoUrl(videos[index]).then((url) => {
              if (
                !url ||
                openIndex !== null ||
                !getVisibleIndexes().has(index) ||
                !videoElement.isConnected
              ) {
                return;
              }
              if (videoElement.getAttribute("src") !== url) {
                videoElement.src = url;
                videoElement.load();
              }
              if (videoElement.paused) {
                videoElement.play().catch((error) => {
                  if (!["AbortError", "NotAllowedError"].includes(error.name)) {
                    console.error("Unable to play carousel project video.", error);
                  }
                });
              }
            });
          });
        }

        function setDotState(dot, isActive) {
          dot.classList.toggle("w-[28px]", isActive);
          dot.classList.toggle("rounded-[10px]", isActive);
          dot.classList.toggle("bg-accent", isActive);
        }

        let lit = -1;
        function renderActive() {
          const active = getActive();
          placeCards();
          track.style.setProperty("--position", String(position));
          if (active !== lit) {
            if (lit >= 0) {
              setCardState(cardElements[lit], false);
              setDotState(dotElements[lit], false);
            }
            setCardState(cardElements[active], true);
            setDotState(dotElements[active], true);
            lit = active;
          }
          syncCardPlayback(active);
        }

        function move(delta) {
          if (n < 2) return;
          position += delta;
          renderActive();
        }

        function resetTimer() {
          clearInterval(timer);
          timer = setInterval(() => move(1), 5000);
        }

        function select(index) {
          let delta = mod(index - position);
          if (delta > n / 2) delta -= n; // take the shorter way round
          position += delta;
          renderActive();
          resetTimer();
        }

        previousButton.addEventListener("click", () => {
          move(-1);
          resetTimer();
        });
        nextButton.addEventListener("click", () => {
          move(1);
          resetTimer();
        });

        const modalDetails = document.getElementById("modal-details");

        function updateModalScroll() {
          const progress = Math.max(0, Math.min(1, modal.scrollTop / 360));
          modal.style.setProperty("--modal-scroll", progress.toFixed(3));
        }

        function openModal(index) {
          openIndex = index;
          const video = videos[index];
          syncCardPlayback(getActive());
          modalVideo.pause();
          modalVideo.removeAttribute("src");
          modalVideo.load();
          modalVideo.classList.remove("object-contain", "bg-black");
          modalVideo.classList.add("object-cover", "bg-[#080906]");
          modalVideo.hidden = true;
          modalPoster.hidden = false;
          modal.setAttribute("aria-label", video.title);
          modal.style.setProperty("--accent", video.accent);
          modal.style.setProperty("--modal-scroll", "0");
          modalPoster.onerror = () => {
            modalPoster.src = EMPTY_POSTER;
          };
          modalPoster.src = video.poster;
          modalPoster.alt = video.title;
          modalCategory.textContent = video.category;
          modalTitle.textContent = video.title;
          const modalShell = modal.querySelector(".modal-video-shell");
          modalShell.animate(
            [
              { opacity: 0, transform: "translateY(24px) scale(0.95)" },
              { opacity: 1, transform: "translateY(0) scale(1)" },
            ],
            { duration: reducedMotion ? 1 : 360, easing: "cubic-bezier(0.22,0.61,0.36,1)", fill: "both" },
          );
          resolveVideoUrl(video).then((url) => {
            if (!url) return;
            if (openIndex === index) {
              modalVideo.src = url;
              modalVideo.poster = video.poster;
              modalVideo.hidden = false;
              modalPoster.hidden = true;
              modalVideo.play().catch((error) => {
                if (!["AbortError", "NotAllowedError"].includes(error.name)) {
                  console.error("Unable to play project walkthrough.", error);
                }
              });
            }
          });

          modalDetails.innerHTML = `
            <div class="grid grid-cols-1 items-start gap-[clamp(24px,4vw,52px)] min-[821px]:grid-cols-[minmax(0,1.55fr)_minmax(260px,1fr)]">
              <div>
                <span class="mono text-accent">Project Description</span>
                <h3 class="mt-[10px] mb-[16px] text-[clamp(1.375rem,2.5vw,2rem)] leading-[1.15] font-medium tracking-[-0.04em]">${video.headline}</h3>
                <div class="grid gap-[12px] text-[1rem] leading-[1.65] text-muted">
                  ${video.description.map((p) => `<p>${p}</p>`).join("")}
                </div>
                <div class="mt-[18px] flex flex-wrap gap-[8px]">
                  ${video.stack.map((t) => `<span class="border border-line bg-surface px-[11px] py-[5px] font-mono text-[0.6875rem]">${t}</span>`).join("")}
                </div>
              </div>
              <aside class="grid gap-[14px] border border-line bg-surface p-[20px]">
                <span class="mono text-muted">Repository &amp; Deployment</span>
                <a class="flex items-center justify-between gap-[10px] border border-line bg-ground px-[14px] py-[12px] transition-[border-color,transform] hover:translate-x-[3px] hover:border-accent" href="${video.github}" target="_blank" rel="noreferrer">
                  <div>
                    <span class="block text-[0.875rem] font-medium">GitHub Repository</span>
                    <span class="block font-mono text-[0.625rem] text-muted">${video.githubLabel}</span>
                  </div>
                  <span class="mono">↗</span>
                </a>
                <a class="flex items-center justify-between gap-[10px] border border-line bg-ground px-[14px] py-[12px] transition-[border-color,transform] hover:translate-x-[3px] hover:border-accent" href="${video.liveUrl}" target="_blank" rel="noreferrer">
                  <div>
                    <span class="block text-[0.875rem] font-medium">Hosted Website</span>
                    <span class="block font-mono text-[0.625rem] text-muted">${video.liveLabel}</span>
                  </div>
                  <span class="mono text-[#a5b8a0]">Live ↗</span>
                </a>
                <a class="flex items-center justify-between gap-[10px] border border-line bg-ground px-[14px] py-[12px] transition-[border-color,transform] hover:translate-x-[3px] hover:border-accent" href="${video.detailUrl}">
                  <span class="text-[0.875rem] font-medium">Open project page</span>
                  <span class="mono">Details</span>
                </a>
              </aside>
            </div>
            <div class="grid gap-[20px] border-t border-line pt-[40px]">
              <span class="mono text-accent">Team &amp; Contributors</span>
              <div class="flex flex-wrap items-center justify-between gap-[18px] border border-line bg-surface p-[20px]">
                <div class="flex items-center gap-[16px]">
                  <div class="grid size-[46px] shrink-0 place-items-center bg-accent font-mono text-[0.875rem] text-ground">${video.lead.initials}</div>
                  <div>
                    <div>
                      <strong class="font-semibold">${video.lead.name}</strong>
                      <span class="ml-[8px] border border-accent px-[7px] py-[2px] font-mono text-[0.625rem] text-accent uppercase">Team Lead</span>
                    </div>
                    <div class="text-[0.875rem] text-muted">${video.lead.role}</div>
                  </div>
                </div>
                <a class="mono text-muted" href="${video.lead.github}" target="_blank" rel="noreferrer">${video.lead.handle} ↗</a>
              </div>
              <div class="grid grid-cols-1 gap-[16px] min-[821px]:grid-cols-3">
                ${video.members
                  .map(
                    (m) => `
                  <article class="grid content-between gap-[12px] border border-line bg-surface p-[18px]">
                    <div class="grid gap-[10px]">
                      <div class="flex items-center gap-[10px]">
                        <div class="grid size-[36px] shrink-0 place-items-center bg-line font-mono text-[0.75rem] text-ink">${m.initials}</div>
                        <div>
                          <div class="text-[1rem] font-medium">${m.name}</div>
                          <div class="mono text-[0.625rem] text-accent">${m.role}</div>
                        </div>
                      </div>
                      <p class="text-[0.875rem] leading-[1.5] text-muted">${m.detail}</p>
                    </div>
                    <a class="mono text-[0.625rem] text-muted" href="${m.github}" target="_blank" rel="noreferrer">${m.handle} ↗</a>
                  </article>
                `,
                  )
                  .join("")}
              </div>
            </div>
          `;

          modal.hidden = false;
          modal.scrollTop = 0;
          document.body.classList.add("overflow-hidden");
          document.querySelector("header").classList.add("blur-[10px]", "brightness-[0.72]", "scale-[0.99]");
          document.querySelector(".projects-heading").classList.add("blur-[10px]", "brightness-[0.72]", "scale-[0.99]");
          viewport.classList.add("blur-[10px]", "brightness-[0.72]", "scale-[0.99]");
          document.querySelector(".carousel-controls").classList.add("blur-[10px]", "brightness-[0.72]", "scale-[0.99]");
        }

        function closeModal() {
          openIndex = null;
          modalVideo.pause();
          modalVideo.removeAttribute("src");
          modalVideo.load();
          modalVideo.hidden = true;
          modalPoster.hidden = false;
          syncCardPlayback(getActive());
          modal.hidden = true;
          document.body.classList.remove("overflow-hidden");
          document.querySelector("header").classList.remove("blur-[10px]", "brightness-[0.72]", "scale-[0.99]");
          document.querySelector(".projects-heading").classList.remove("blur-[10px]", "brightness-[0.72]", "scale-[0.99]");
          viewport.classList.remove("blur-[10px]", "brightness-[0.72]", "scale-[0.99]");
          document.querySelector(".carousel-controls").classList.remove("blur-[10px]", "brightness-[0.72]", "scale-[0.99]");
        }

        modal.addEventListener("scroll", updateModalScroll, { passive: true });
        modalClose.addEventListener("click", closeModal);
        modal.addEventListener("click", (e) => {
          if (e.target === modal || e.target.classList.contains("modal-stage"))
            closeModal();
        });
        window.addEventListener("keydown", (e) => {
          if (e.key === "Escape" && openIndex !== null) closeModal();
        });
        function handleModalVideoError() {
          if (openIndex === null || !modalVideo.hasAttribute("src")) return;
          console.error("Unable to load project walkthrough video.", modalVideo.error);
          modalVideo.hidden = true;
          modalPoster.hidden = false;
        }
        function handleModalVideoMetadata() {
          if (!modalVideo.videoWidth || !modalVideo.videoHeight) return;
          const isPortrait = modalVideo.videoHeight > modalVideo.videoWidth;
          modalVideo.classList.toggle("object-contain", isPortrait);
          modalVideo.classList.toggle("object-cover", !isPortrait);
          modalVideo.classList.toggle("bg-black", isPortrait);
          modalVideo.classList.toggle("bg-[#080906]", !isPortrait);
        }
        modalVideo.addEventListener("error", handleModalVideoError);
        modalVideo.addEventListener("loadedmetadata", handleModalVideoMetadata);

        // Wheel navigation
        let accumulatedDelta = 0;
        let gestureHandled = false;
        let idleTimer;
        viewport.addEventListener(
          "wheel",
          (event) => {
            if (
              !event.deltaX ||
              Math.abs(event.deltaX) <= Math.abs(event.deltaY)
            )
              return;
            event.preventDefault();
            const scale =
              event.deltaMode === WheelEvent.DOM_DELTA_LINE
                ? 16
                : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
                  ? window.innerHeight
                  : 1;
            accumulatedDelta += event.deltaX * scale;
            clearTimeout(idleTimer);
            idleTimer = setTimeout(() => {
              accumulatedDelta = 0;
              gestureHandled = false;
            }, 180);

            if (gestureHandled || Math.abs(accumulatedDelta) < 30) return;
            gestureHandled = true;
            const direction = accumulatedDelta > 0 ? 1 : -1;
            accumulatedDelta = 0;
            move(direction);
            resetTimer();
          },
          { passive: false },
        );

        // Pointer drag
        viewport.addEventListener("pointerdown", (event) => {
          if (
            !event.isPrimary ||
            (event.pointerType === "mouse" && event.button !== 0)
          )
            return;
          swipeStart = { x: event.clientX, y: event.clientY };
          isDragging = false;
        });
        viewport.addEventListener("pointermove", (event) => {
          if (!swipeStart) return;
          const deltaX = event.clientX - swipeStart.x;
          const deltaY = event.clientY - swipeStart.y;
          if (Math.abs(deltaX) < 8 || Math.abs(deltaX) <= Math.abs(deltaY))
            return;
          if (!isDragging) {
            isDragging = true;
            viewport.setPointerCapture(event.pointerId);
          }
          event.preventDefault();
        });
        viewport.addEventListener("pointerup", (event) => {
          const start = swipeStart;
          swipeStart = null;
          const wasDragging = isDragging;
          isDragging = false;
          if (!start) return;
          const deltaX = event.clientX - start.x;
          const deltaY = event.clientY - start.y;
          if (
            !wasDragging ||
            Math.abs(deltaX) < 40 ||
            Math.abs(deltaX) <= Math.abs(deltaY)
          )
            return;
          suppressClickUntil = Date.now() + 400;
          move(deltaX < 0 ? 1 : -1);
          resetTimer();
        });
        viewport.addEventListener("pointercancel", () => {
          swipeStart = null;
          isDragging = false;
        });
        viewport.addEventListener(
          "click",
          (event) => {
            if (Date.now() < suppressClickUntil) {
              event.preventDefault();
              event.stopPropagation();
            }
          },
          true,
        );

        function handleResize() {
          measure();
          cardElements.forEach(shiftCard);
        }
        window.addEventListener("resize", handleResize);

        measure();
        renderActive();
        resetTimer();

        return () => {
          mediaDisposed = true;
          clearInterval(timer);
          clearTimeout(idleTimer);
          window.removeEventListener("resize", handleResize);
          modalVideo.removeEventListener("error", handleModalVideoError);
          modalVideo.removeEventListener("loadedmetadata", handleModalVideoMetadata);
          cardElements.forEach(({ videoElement, handleCardMetadata, handlePreviewTime }) => {
            videoElement.removeEventListener("loadedmetadata", handleCardMetadata);
            videoElement.removeEventListener("timeupdate", handlePreviewTime);
            pauseCardVideo(videoElement);
          });
          modalVideo.pause();
          modalVideo.removeAttribute("src");
          modalVideo.load();
          generatedVideoUrls.forEach((url) => URL.revokeObjectURL(url));
        };
      })();


      // Pull Ribbon & Curtain Sidebar
      (function initCurtainSidebar() {
        const ribbon = document.getElementById("pull-ribbon");
        const sidebar = document.getElementById("curtain-sidebar");
        const backdrop = document.getElementById("curtain-backdrop");
        const items = document.querySelectorAll(".curtain-item");
        let isOpen = false;

        function setOpen(next) {
          isOpen = next;
          ribbon.classList.toggle("h-[64px]", !isOpen);
          ribbon.classList.toggle("h-[86px]", isOpen);
          ribbon.classList.toggle("bg-accent", !isOpen);
          ribbon.classList.toggle("bg-ink", isOpen);
          ribbon.querySelector(".pull-ribbon-icon").classList.toggle("rotate-180", isOpen);
          ribbon.setAttribute("aria-expanded", String(isOpen));
          sidebar.classList.toggle("[clip-path:inset(0_0_100%_0)]", !isOpen);
          sidebar.classList.toggle("[clip-path:inset(0_0_0%_0)]", isOpen);
          sidebar.classList.toggle("translate-y-[-18px]", !isOpen);
          sidebar.classList.toggle("translate-y-0", isOpen);
          sidebar.classList.toggle("opacity-0", !isOpen);
          sidebar.classList.toggle("opacity-100", isOpen);
          sidebar.classList.toggle("pointer-events-none", !isOpen);
          sidebar.classList.toggle("pointer-events-auto", isOpen);
          sidebar.setAttribute("aria-hidden", String(!isOpen));
          backdrop.classList.toggle("opacity-0", !isOpen);
          backdrop.classList.toggle("opacity-100", isOpen);
          backdrop.classList.toggle("pointer-events-none", !isOpen);
          backdrop.classList.toggle("pointer-events-auto", isOpen);
        }

        ribbon.addEventListener("click", () => setOpen(!isOpen));
        backdrop.addEventListener("click", () => setOpen(false));
        window.addEventListener("keydown", (e) => {
          if (e.key === "Escape" && isOpen) setOpen(false);
        });

        items.forEach((btn) => {
          btn.addEventListener("click", () => {
            items.forEach((el) => {
              el.classList.remove("border-accent", "bg-[rgba(255,77,46,0.08)]");
              el.querySelector(".curtain-item-idx").classList.remove("text-accent");
            });
            btn.classList.add("border-accent", "bg-[rgba(255,77,46,0.08)]");
            btn.querySelector(".curtain-item-idx").classList.add("text-accent");
            const nav = btn.dataset.nav;
            if (nav === "uploads") {
              window.__go("/uploads");
              return;
            }
            if (nav === "profile") {
              window.__go(currentSession ? "/profile" : "/login");
              return;
            }
            setTimeout(() => setOpen(false), 180);
          });
        });
      })();

      // Header blur-on-scroll
      (function initHeaderScrollBlur() {
        function updatePageScroll() {
          const progress = Math.max(0, Math.min(1, window.scrollY / 80));
          document.documentElement.style.setProperty(
            "--page-scroll",
            progress.toFixed(3),
          );
        }
        window.addEventListener("scroll", updatePageScroll, { passive: true });
        updatePageScroll();
      })();

      return () => disposeProjects();
}

export default function Home() {
  useEffect(() => {
    const hadScrollSmooth = document.documentElement.classList.contains("scroll-smooth");
    document.documentElement.classList.add("scroll-smooth");
    const cleanup = runScript(initPage);
    return () => {
      cleanup();
      if (!hadScrollSmooth) document.documentElement.classList.remove("scroll-smooth");
    };
  }, []);
  return (
    <div className="min-h-dvh overflow-x-hidden bg-ground font-display text-[1.0625rem] leading-[1.5] text-ink antialiased">
      <Header
        className="fixed inset-x-0 top-0 z-20 flex items-center justify-between px-[clamp(20px,5vw,72px)] py-[24px] transition-[filter,transform] duration-[400ms] ease-in-out max-[700px]:pt-[20px]"
        logoClassName="flex items-center gap-[11px] text-[1.375rem] font-extrabold tracking-[-0.04em] max-[400px]:text-[1.125rem]"
        logoHref="#hero"
        markClassName="inline-block size-[14px] shrink-0 rotate-45 bg-accent"
      >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-[1] h-[132px] [background:linear-gradient(180deg,rgba(17,18,14,calc(var(--page-scroll,0)*0.92))_0%,rgba(17,18,14,calc(var(--page-scroll,0)*0.56))_52%,rgba(17,18,14,0)_100%)] [backdrop-filter:blur(calc(var(--page-scroll,0)*18px))] [mask-image:linear-gradient(to_bottom,#000_45%,transparent_100%)]"
      />
      <div className="mr-[56px] flex items-center gap-[18px] max-[400px]:gap-[8px]">
        <span className="mono mr-[56px] text-muted max-[700px]:hidden">Student Showcase · Cohort '26</span>
        <a
          href="/login"
          id="header-auth-btn"
          className="inline-flex min-h-11 items-center border border-line bg-[rgba(26,27,22,0.72)] px-[14px] py-[8px] font-mono text-[0.6875rem] tracking-[0.1em] text-ink uppercase transition-colors duration-200 hover:border-accent hover:text-accent max-[400px]:px-[10px]"
        >
          Sign In
        </a>
      </div>
    </Header>

    <Button id="pull-ribbon" className="pull-ribbon pull-ribbon--ambient fixed top-0 right-[clamp(20px,5vw,72px)] z-[44] flex h-[64px] w-[36px] flex-col items-center justify-end gap-[4px] overflow-hidden bg-accent pb-[14px] text-ground shadow-[0_10px_26px_rgba(0,0,0,0.38)] [clip-path:polygon(0_0,100%_0,100%_100%,50%_calc(100%_-_10px),0_100%)] transition-[height,background-color,clip-path] duration-[420ms] ease-[cubic-bezier(0.34,1.56,0.64,1)]" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="curtain-sidebar">
      <span className="absolute top-0 left-1/2 h-[18px] w-px -translate-x-1/2 bg-[rgba(17,18,14,0.28)]" />
      <span className="pull-ribbon-icon font-mono text-[0.6875rem] font-medium leading-none transition-[translate,rotate] duration-[350ms]">&darr;</span>
    </Button>

    <div id="curtain-backdrop" className="curtain-backdrop pointer-events-none fixed inset-0 z-[41] bg-[rgba(17,18,14,0.45)] opacity-0 backdrop-blur-[4px] transition-opacity duration-[400ms]" aria-hidden="true" />

    <CurtainSidebar active="dashboard" asButtons ariaLabel="Workspace navigation">
      <span>Cohort '26</span>
      <span>Pull ribbon to close</span>
    </CurtainSidebar>

    <main className="min-h-screen">
      <section
        id="hero"
        className="projects-page flex min-h-screen flex-col justify-center overflow-hidden pt-[122px] pb-[36px] max-[700px]:justify-start max-[700px]:pt-[105px]"
      >
        <div className="projects-heading relative z-[2] -translate-y-[14px] px-[clamp(20px,5vw,72px)] transition-[filter,transform] duration-[400ms] ease-in-out">

          <div className="flex items-baseline gap-[clamp(12px,2.4vw,36px)] max-[700px]:gap-[10px]">
            <h1 className="mt-[20px] mb-[18px] text-[clamp(3.75rem,12vw,11.25rem)] leading-[0.82] font-semibold tracking-[-0.045em] after:content-none max-[700px]:mt-[18px] max-[700px]:mb-[14px] max-[700px]:text-[19vw]">
              Projects<span className="text-accent">.</span>
            </h1>
            <div id="project-countdown" className="project-countdown shrink-0 -translate-y-[0.04em]" style={{ "--flip-drift": "8px" }} aria-label="5 projects">
              <div id="countdown-stack" className="countdown-stack relative h-[clamp(98px,11vw,132px)] w-[clamp(76px,9vw,108px)] [perspective:1200px] rotate-[-4deg] [transform-origin:14px_-1px] max-[700px]:h-[88px] max-[700px]:w-[68px]" aria-hidden="true">
                <div className="countdown-sheet countdown-sheet--back absolute inset-[5px_-5px_-5px_5px] flex origin-top flex-col items-center justify-center gap-[5px] overflow-hidden border border-[rgba(255,255,255,0.62)] bg-[rgba(255,255,255,0.38)] text-[#24251f] shadow-[0_7px_22px_rgba(0,0,0,0.12)] backdrop-blur-[4px]" />
                <div className="countdown-sheet countdown-sheet--under absolute inset-[2px_-2px_-2px_2px] flex origin-top flex-col items-center justify-center gap-[5px] overflow-hidden border border-[rgba(255,255,255,0.62)] bg-[rgba(255,255,255,0.58)] text-[#24251f] shadow-[0_12px_30px_rgba(0,0,0,0.16)] backdrop-blur-[4px]">
                  <span id="countdown-under-number" className="countdown-number font-display text-[clamp(2.125rem,4.2vw,3.125rem)] leading-none font-extrabold tracking-[-0.07em] tabular-nums max-[700px]:text-[2.125rem]">24</span>
                </div>
                <div className="countdown-sheet countdown-sheet--current absolute inset-0 z-[1] flex origin-top flex-col items-center justify-center gap-[5px] overflow-hidden border border-[rgba(255,255,255,0.62)] bg-[rgba(255,255,255,0.85)] text-[#24251f] shadow-[0_12px_30px_rgba(0,0,0,0.16)] backdrop-blur-[4px]">
                  <span id="countdown-current-number" className="countdown-number font-display text-[clamp(2.125rem,4.2vw,3.125rem)] leading-none font-extrabold tracking-[-0.07em] tabular-nums max-[700px]:text-[2.125rem]">25</span>
                  <span className="countdown-label font-mono text-[0.5rem] tracking-[0.16em] text-[#77776f] uppercase">Projects</span>
                </div>
                <span className="countdown-holder absolute top-[-7px] left-[8px] z-[5] size-[12px] rounded-full border-2 border-[rgba(255,255,255,0.82)] bg-accent shadow-[0_2px_8px_rgba(0,0,0,0.28)]" />
              </div>
            </div>
          </div>
          <p className="text-[clamp(1.0625rem,1.6vw,1.4375rem)] tracking-[-0.03em] text-muted">
            Ideas in motion, built with feeling.
          </p>
        </div>

        <div id="carousel-viewport" className="carousel-viewport relative mt-[61px] mb-[24px] w-full overflow-hidden transition-[filter,transform] duration-[400ms] ease-in-out max-[700px]:mt-[52px] [touch-action:pan-y]">
          <Button
            id="carousel-prev"
            type="button"
            aria-label="Previous project"
            aria-controls="video-track"
            className="absolute top-[30%] left-[clamp(16px,5vw,72px)] z-[2] grid size-[48px] place-items-center border border-[rgba(236,235,228,0.48)] bg-[rgba(17,18,14,0.4)] font-mono text-[1.375rem] text-ink opacity-[0.72] backdrop-blur-[4px] transition-[opacity,border-color,background-color] duration-200 hover:border-accent hover:opacity-100 focus-visible:opacity-100 max-[700px]:left-[12px] max-[700px]:size-[40px]"
          >
            <span aria-hidden="true">&larr;</span>
          </Button>
          <div id="video-track" className="video-track flex items-start [--card-gap:18px] [gap:var(--card-gap)] [--card-width:min(61vw,650px)] [transform:translateX(calc(50%-(var(--position)*(var(--card-width)+var(--card-gap)))-var(--card-width)/2))] transition-transform duration-[800ms] ease-[cubic-bezier(0.22,0.61,0.36,1)] max-[700px]:[--card-gap:12px] max-[700px]:[--card-width:82vw]" style={{ "--position": "5" }} />
          <Button
            id="carousel-next"
            type="button"
            aria-label="Next project"
            aria-controls="video-track"
            className="absolute top-[30%] right-[clamp(16px,5vw,72px)] z-[2] grid size-[48px] place-items-center border border-[rgba(236,235,228,0.48)] bg-[rgba(17,18,14,0.4)] font-mono text-[1.375rem] text-ink opacity-[0.72] backdrop-blur-[4px] transition-[opacity,border-color,background-color] duration-200 hover:border-accent hover:opacity-100 focus-visible:opacity-100 max-[700px]:right-[12px] max-[700px]:size-[40px]"
          >
            <span aria-hidden="true">&rarr;</span>
          </Button>
        </div>

        <div className="carousel-controls flex items-center justify-between gap-[18px] px-[clamp(20px,5vw,72px)] text-muted transition-[filter,transform] duration-[400ms] ease-in-out max-[700px]:items-start">
          <span className="mono max-[700px]:max-w-[135px] max-[700px]:leading-[1.3]">Drag to explore / click to watch</span>
          <div id="carousel-dots" className="flex items-center gap-[7px]" />
          <span className="mono max-[700px]:hidden">Auto / 05 sec</span>
        </div>

        <Modal id="video-modal" className="video-modal fixed inset-0 z-50 overflow-x-hidden overflow-y-auto bg-[rgba(17,18,14,calc(0.14+var(--modal-scroll,0)*0.86))] px-[clamp(18px,5vw,72px)] pt-[30px] pb-[84px] backdrop-blur-[calc(8px+var(--modal-scroll,0)*14px)]" aria-label="Project preview" hidden>
            <div className="modal-stage grid min-h-[calc(1024px_-_clamp(32px,61px,64px))] place-items-start justify-items-center pt-[20px]">
              <div className="modal-video-shell relative z-[1] grid w-full max-w-[940px] gap-[14px]">
                <Button id="modal-close" className="modal-close mono justify-self-end py-[8px] text-ink transition-colors hover:text-accent">Close &#10005;</Button>
                <img id="modal-poster" className="modal-poster aspect-video max-h-[614px] w-full border border-[rgba(236,235,228,0.16)] bg-[#080906] object-cover shadow-[0_36px_100px_rgba(0,0,0,0.7)] max-[700px]:max-h-[634px]" src={EMPTY_POSTER} alt="" />
                <video id="modal-video" className="modal-poster aspect-video max-h-[614px] w-full border border-[rgba(236,235,228,0.16)] bg-[#080906] object-cover shadow-[0_36px_100px_rgba(0,0,0,0.7)] max-[700px]:max-h-[634px]" controls playsInline hidden />
                <div className="modal-caption-row flex flex-wrap items-end justify-between gap-[18px]">
                  <div className="modal-caption flex flex-wrap items-baseline gap-[18px] max-[700px]:flex-col max-[700px]:gap-[4px]">
                    <span id="modal-category" className="mono text-accent" />
                    <h2 className="text-[clamp(1.75rem,4vw,3.375rem)] font-medium tracking-[-0.06em]"><span id="modal-title" /><span className="ml-[14px] align-middle font-mono text-[0.6875rem] tracking-[0.1em] text-muted uppercase max-[700px]:mt-[6px] max-[700px]:ml-0 max-[700px]:block">/ now playing</span></h2>
                </div>
                  <span className="modal-scroll-cue mono text-muted">Scroll down for details &darr;</span>
              </div>
            </div>
          </div>
            <div id="modal-details" className="modal-details mx-auto mt-[48px] grid w-full max-w-[980px] gap-[48px] border-t border-line pt-[48px] [border-top-color:rgba(44,45,38,calc(0.25+var(--modal-scroll,0)*0.75))] [opacity:calc(0.15+var(--modal-scroll,0)*0.85)] [transform:translateY(calc((1-var(--modal-scroll,0))*28px))]" />
        </Modal>
      </section>

      <section
        id="about"
        aria-labelledby="about-heading"
        className="border-t border-line px-[clamp(20px,5vw,72px)] py-[clamp(64px,10vw,128px)]"
      >
        <div className="mx-auto grid w-full max-w-[1200px] gap-[clamp(36px,7vw,96px)] md:grid-cols-[0.8fr_1.2fr]">
          <div>

            <h2
              id="about-heading"
              className="mt-[18px] text-[clamp(3rem,8vw,7rem)] leading-[0.9] font-semibold tracking-[-0.06em]"
            >
              Made to share<span className="text-accent">.</span>
            </h2>
          </div>
          <div className="flex flex-col justify-end">
            <p className="max-w-[620px] text-[clamp(1.125rem,2vw,1.5rem)] leading-[1.45] tracking-[-0.03em] text-muted">
              This project showcase was developed for{" "}
              <span className="text-accent">Practice School</span> to bring
              student projects together and share the ideas behind them.
            </p>
            <div className="mt-[36px] border-t border-line pt-[20px]">
              <span className="mono text-muted">Developed By </span>
              <ul className="mt-[18px] flex flex-col items-start gap-[10px]">
                {[
                  "Mehedi Hasan",
                  "Junevenson M. Kharkongor",
                  "Sourav Pratim Kashyap",
                  "Kapil Boro",
                ].map((name) => (
                  <li
                    key={name}
                    className="inline-flex items-center gap-[10px] border border-line px-[14px] py-[10px] text-[clamp(0.9375rem,1.5vw,1.125rem)] tracking-[-0.02em]"
                  >
                    <span aria-hidden="true" className="size-[7px] rotate-45 bg-accent" />
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </main>

      <CustomCursor labels={CURSOR_LABELS} />
    </div>
  );
}
