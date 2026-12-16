import { useEffect } from "react";
import Button from "../components/Button.jsx";
import CustomCursor from "../components/CustomCursor.jsx";
import Header from "../components/Header.jsx";
import { CurtainSidebar } from "../components/Sidebar.jsx";
import { getSession } from "../services/authService.js";
import { getStudentProjects } from "../services/projectService.js";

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
  let disposed = false;
  try {
    const result = init();
    if (result && typeof result.then === "function") {
      result.then((cleanup) => {
        if (disposed && typeof cleanup === "function") cleanup();
        else dispose = cleanup;
      });
    } else {
      dispose = result;
    }
  } finally {
    eventTarget.addEventListener = originalAdd;
  }
  return () => {
    disposed = true;
    added.forEach(([t, type, fn, opts]) => t.removeEventListener(type, fn, opts));
    if (typeof dispose === "function") dispose();
  };
}

function applySubmissionWorkflow(project, statusElement, progressElement) {
  const projectStatus = String(project.status || "").toLowerCase();
  const mediaStatus = String(project.media?.status || "not_uploaded").toLowerCase();
  let label = "Submitting";
  let step = 1;
  if (projectStatus === "published") {
    label = "Approved";
    step = 4;
  } else if (projectStatus === "unpublished") {
    label = "Approved · unpublished";
    step = 4;
  } else if (projectStatus === "rejected") {
    label = "Rejected";
    step = 3;
  } else if (mediaStatus === "ready") {
    label = "Waiting for approval";
    step = 3;
  } else if (["queued", "processing"].includes(mediaStatus)) {
    label = "Processing video";
    step = 2;
  } else if (mediaStatus === "failed") {
    label = "Video processing failed";
    step = 2;
  }

  statusElement.textContent = label;
  statusElement.classList.toggle("border-accent", projectStatus === "rejected" || mediaStatus === "failed");
  statusElement.classList.toggle("text-accent", projectStatus === "rejected" || mediaStatus === "failed");
  progressElement.replaceChildren();
  const caption = document.createElement("p");
  caption.className = "mb-2 font-mono text-[0.625rem] uppercase tracking-[0.08em] text-muted";
  caption.textContent = projectStatus === "rejected" || mediaStatus === "failed"
    ? label
    : step === 3
      ? "Video and project details are ready for admin review."
      : `Submission progress · step ${step} of 4`;
  const track = document.createElement("div");
  track.className = "grid grid-cols-4 gap-1";
  ["Submitting", "Processing video", "Waiting for approval", "Approved"].forEach((name, index) => {
    const segment = document.createElement("span");
    segment.className = `h-1 ${index < step ? "bg-accent" : "bg-line"}`;
    segment.setAttribute("aria-label", name);
    track.appendChild(segment);
  });
  progressElement.append(caption, track);
}

async function initPage() {
  const session = getSession();
  const focusedSubmissionId = new URLSearchParams(window.location.search).get("submission") || "";
  const uploadFailed = new URLSearchParams(window.location.search).get("uploadFailed") === "1";
  if (!session) {
    window.__go("/login");
    return;
  }

  document.getElementById("profile-avatar").textContent = session.name
    .split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
  document.getElementById("profile-name").textContent = session.name;
  document.getElementById("profile-email").textContent = session.email;
  document.getElementById("meta-cohort").textContent = session.cohort || "Not specified";
  document.getElementById("meta-track").textContent = session.track || "Not specified";

  // The service owns demo/API selection; keep this page focused on rendering.
  let submissions;
  let loadError = "";
  try {
    submissions = await getStudentProjects(session.email);
  } catch (error) {
    submissions = [];
    loadError = error instanceof Error ? error.message : "Unable to load submissions.";
  }
  document.getElementById("meta-count").textContent =
    `${submissions.length} Project${submissions.length === 1 ? "" : "s"}`;

  const list = document.getElementById("project-list");
  const workflowElements = new Map();
  list.replaceChildren();
  if (loadError) {
    const empty = document.createElement("div");
    empty.className = "border border-dashed border-line px-[24px] py-[24px] text-muted";
    empty.textContent = loadError;
    list.appendChild(empty);
  } else if (submissions.length === 0) {
    const empty = document.createElement("div");
    empty.className = "border border-dashed border-line px-[24px] py-[24px] text-muted";
    empty.textContent = "You have not submitted any projects yet.";
    list.appendChild(empty);
  } else {
    submissions.forEach((project) => {
      const isFocusedSubmission = focusedSubmissionId && String(project.id) === focusedSubmissionId;
      const card = document.createElement("article");
      card.className =
        `flex items-start justify-between gap-[20px] border ${isFocusedSubmission ? "border-accent ring-1 ring-accent/30" : "border-line"} bg-surface px-[24px] py-[22px]`;
      const details = document.createElement("div");
      details.className = "min-w-0";
      const title = document.createElement("h3");
      title.className = "mb-[6px] text-[1.25rem]";
      title.textContent = project.title;
      if (isFocusedSubmission) {
        const submittedLabel = document.createElement("span");
        submittedLabel.className = "mb-2 block font-mono text-xs uppercase tracking-[0.08em] text-accent";
        submittedLabel.textContent = "Just submitted";
        details.appendChild(submittedLabel);
      }
      const description = document.createElement("p");
      description.className = "text-muted";
      description.textContent = project.description;
      const status = document.createElement("span");
      status.className =
        "inline-flex shrink-0 border border-line px-[9px] py-[3px] font-mono text-[0.625rem] text-[#a5b8a0]";
      const progress = document.createElement("div");
      progress.className = "mt-4 max-w-[360px]";
      applySubmissionWorkflow(project, status, progress);
      workflowElements.set(String(project.id), { status, progress });
      details.append(title, description);
      details.appendChild(progress);
      if (isFocusedSubmission && uploadFailed) {
        const uploadWarning = document.createElement("p");
        uploadWarning.className = "mt-2 text-[0.875rem] text-accent";
        uploadWarning.setAttribute("role", "alert");
        uploadWarning.textContent = "The video upload did not complete. This project is not ready for admin review; contact support before submitting it again.";
        details.appendChild(uploadWarning);
      }
      if (project.reviewFeedback) {
        const feedback = document.createElement("p");
        feedback.className = "mt-2 text-[0.875rem] text-accent";
        feedback.textContent = `Review feedback: ${project.reviewFeedback}`;
        details.appendChild(feedback);
      }
      card.append(details, status);
      list.appendChild(card);
      if (isFocusedSubmission) {
        card.tabIndex = -1;
        window.requestAnimationFrame(() => {
          card.scrollIntoView({ behavior: "smooth", block: "center" });
          card.focus({ preventScroll: true });
        });
      }
    });
  }

  let refreshTimer;
  if (submissions.some((project) => String(project.status).toLowerCase() === "pending")) {
    refreshTimer = setInterval(async () => {
      try {
        const latestProjects = await getStudentProjects(session.email);
        latestProjects.forEach((project) => {
          const elements = workflowElements.get(String(project.id));
          if (elements) applySubmissionWorkflow(project, elements.status, elements.progress);
        });
        if (!latestProjects.some((project) => String(project.status).toLowerCase() === "pending")) {
          clearInterval(refreshTimer);
        }
      } catch {
        // Keep the last known status visible when a background refresh is unavailable.
      }
    }, 5000);
  }

  (function initCurtainSidebar() {
    const ribbon = document.getElementById("pull-ribbon");
    const sidebar = document.getElementById("curtain-sidebar");
    const backdrop = document.getElementById("curtain-backdrop");
    let isOpen = false;
    function setOpen(next) {
      isOpen = next;
      ribbon.classList.toggle("h-[54px]", !isOpen);
      ribbon.classList.toggle("hover:h-[64px]", !isOpen);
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
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isOpen) setOpen(false);
    });
  })();

  return () => {
    if (refreshTimer) clearInterval(refreshTimer);
  };
}

export default function Profile() {
  useEffect(() => runScript(initPage), []);
  return (
    <div className="min-h-dvh overflow-x-hidden bg-ground font-display text-[1.0625rem] leading-[1.5] text-ink antialiased">
      <Header
        className="fixed inset-x-0 top-0 z-20 flex items-center justify-between bg-[linear-gradient(180deg,rgba(17,18,14,0.88),transparent)] px-[clamp(20px,5vw,72px)] py-[24px]"
        logoClassName="flex items-center gap-[11px] text-[1.375rem] font-extrabold tracking-[-0.04em]"
        logoHref="/projects"
        markClassName="inline-block size-[14px] shrink-0 rotate-45 bg-accent"
      >
        <span className="header-note mono mr-[56px] text-muted max-[820px]:hidden">Student Account</span>
      </Header>
      <Button id="pull-ribbon" className="pull-ribbon fixed top-0 right-[clamp(20px,5vw,72px)] z-[44] flex h-[54px] w-[36px] flex-col items-center justify-end gap-[4px] overflow-hidden bg-accent pb-[14px] text-ground shadow-[0_10px_26px_rgba(0,0,0,0.38)] [clip-path:polygon(0_0,100%_0,100%_100%,50%_calc(100%_-_10px),0_100%)] transition-[height,background-color] duration-[420ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:h-[64px]" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="curtain-sidebar">
        <span className="absolute top-0 left-1/2 h-[18px] w-px -translate-x-1/2 bg-[rgba(17,18,14,0.28)]" />
        <span className="pull-ribbon-icon font-mono text-[0.6875rem] font-medium leading-none transition-transform duration-[350ms]">&darr;</span>
      </Button>
      <div id="curtain-backdrop" className="curtain-backdrop pointer-events-none fixed inset-0 z-[41] bg-[rgba(17,18,14,0.45)] opacity-0 backdrop-blur-[4px] transition-opacity duration-[400ms]" aria-hidden="true" />
      <CurtainSidebar active="profile">
        <a href="/logout">Sign Out ↗</a>
      </CurtainSidebar>
      <main className="min-h-screen px-[clamp(20px,5vw,72px)] pt-[122px] pb-[84px]">
        <div className="mx-auto grid w-full max-w-[1040px] gap-[44px]">
          <section className="grid gap-[28px] border border-line bg-surface p-[clamp(24px,4vw,36px)]">
            <div className="flex flex-wrap items-start justify-between gap-[24px]">
              <div className="flex flex-wrap items-center gap-[20px]">
                <div id="profile-avatar" className="grid size-[72px] shrink-0 place-items-center bg-accent font-mono text-[1.375rem] font-medium text-ground">PS</div>
                <div className="grid gap-[4px]">
                  <span className="mono text-accent">Signed-in Student</span>
                  <h1 id="profile-name" className="text-[clamp(1.875rem,4vw,2.875rem)] leading-[0.96] font-semibold tracking-[-0.05em]">Student</h1>
                  <span id="profile-email" className="font-mono text-[0.75rem] text-muted" />
                </div>
              </div>
              <a href="/logout" className="inline-flex items-center gap-[6px] bg-accent px-[14px] py-[8px] font-mono text-[0.6875rem] font-semibold tracking-[0.1em] text-ground uppercase">Sign Out</a>
            </div>
            <div className="grid grid-cols-4 gap-[16px] border-t border-line pt-[22px] max-[820px]:grid-cols-2">
              <div className="grid gap-[4px]"><span className="mono text-[0.625rem] text-muted">Cohort</span><span id="meta-cohort" className="text-[0.9375rem]" /></div>
              <div className="grid gap-[4px]"><span className="mono text-[0.625rem] text-muted">Track</span><span id="meta-track" className="text-[0.9375rem]" /></div>
              <div className="grid gap-[4px]"><span className="mono text-[0.625rem] text-muted">Account Type</span><span className="text-[0.9375rem]">Student</span></div>
              <div className="grid gap-[4px]"><span className="mono text-[0.625rem] text-muted">Submissions</span><span className="text-[0.9375rem]" id="meta-count">0 Projects</span></div>
            </div>
          </section>
          <section className="grid gap-[20px]">
            <div className="flex flex-wrap items-end justify-between gap-[16px]">
              <div><span className="mono mb-[6px] block text-accent">Your Account</span><h2 className="text-[clamp(1.5rem,3vw,2.125rem)] font-medium tracking-[-0.04em]">My submissions</h2></div>
              <a href="/uploads" className="mono text-accent">Upload a project &nearrow;</a>
            </div>
            <div id="project-list" className="grid gap-[18px]" />
          </section>
        </div>
      </main>
      <CustomCursor />
    </div>
  );
}
