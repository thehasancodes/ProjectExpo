import { useEffect } from "react";
import Button from "../components/Button.jsx";
import CustomCursor from "../components/CustomCursor.jsx";
import Header from "../components/Header.jsx";
import { CurtainSidebar } from "../components/Sidebar.jsx";
import { getSession } from "../services/authService.js";
import { saveProjectFile, submitProject } from "../services/projectService.js";

// Keep uploads and submission status behind these services when the API is added.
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

function initPage() {
  const MAX_VIDEO_BYTES = 30 * 1024 * 1024;
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
  const uploadForm = document.getElementById("upload-form");
  const reviewBanner = document.getElementById("review-banner");
  const errorEl = document.getElementById("project-submit-error");
  const session = getSession();
  const selectedFiles = {};

  if (session) {
    document.getElementById("registered-student-label").textContent = session.name;
    const firstMember = document.querySelector(".member-pair-row");
    firstMember.querySelector(".member-name-input").value = session.name;
    firstMember.querySelector(".member-email-input").value = session.email;
  }

  function showFileError(errorEl, message) {
    errorEl.textContent = message;
    errorEl.classList.toggle("hidden", !message);
  }

  function videoDuration(file) {
    return new Promise((resolve, reject) => {
      const video = document.createElement("video");
      const url = URL.createObjectURL(file);
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        URL.revokeObjectURL(url);
        resolve(video.duration);
      };
      video.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Unable to read the video file."));
      };
      video.src = url;
    });
  }

  function initUploadSlot(dropzone) {
    const field = dropzone.closest(".field");
    const slot = dropzone.dataset.slot;
    const input = dropzone.querySelector(".slot-input");
    const errorEl = field.querySelector(".file-error");
    const uploadedCard = field.querySelector(".uploaded-file");
    const nameEl = field.querySelector(".uploaded-name");
    const sizeEl = field.querySelector(".uploaded-size");
    const removeBtn = field.querySelector(".remove-file-btn");

    async function handleFile(file) {
      if (!file) return;
      showFileError(errorEl, "");
      if (slot === "thumbnail") {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > MAX_IMAGE_BYTES) {
          showFileError(errorEl, "Upload a JPG, PNG, or WebP image under 5 MB.");
          return;
        }
      } else {
        if (!file.type.startsWith("video/") || file.size > MAX_VIDEO_BYTES) {
          showFileError(errorEl, "Upload a video file under 30 MB.");
          return;
        }
        if (slot === "preview") {
          try {
            if (await videoDuration(file) > 15) {
              showFileError(errorEl, "The highlight clip must be 15 seconds or shorter.");
              return;
            }
          } catch (error) {
            showFileError(errorEl, error.message);
            return;
          }
        }
      }

      selectedFiles[slot] = file;
      nameEl.textContent = file.name;
      sizeEl.textContent = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
      uploadedCard.hidden = false;
    }

    dropzone.querySelector(".browse-btn").addEventListener("click", () => input.click());
    input.addEventListener("change", (event) => handleFile(event.target.files?.[0]));
    dropzone.addEventListener("dragover", (event) => {
      event.preventDefault();
      dropzone.classList.add("border-accent", "bg-[rgba(255,77,46,0.08)]");
    });
    dropzone.addEventListener("dragleave", () => {
      dropzone.classList.remove("border-accent", "bg-[rgba(255,77,46,0.08)]");
    });
    dropzone.addEventListener("drop", (event) => {
      event.preventDefault();
      dropzone.classList.remove("border-accent", "bg-[rgba(255,77,46,0.08)]");
      handleFile(event.dataTransfer?.files?.[0]);
    });
    removeBtn.addEventListener("click", () => {
      delete selectedFiles[slot];
      uploadedCard.hidden = true;
      input.value = "";
      showFileError(errorEl, "");
    });
  }

  document.querySelectorAll(".dropzone").forEach(initUploadSlot);

  const membersRepeater = document.getElementById("members-repeater");
  const addMemberBtn = document.getElementById("add-member-btn");

  function syncRemoveButtons() {
    const rows = membersRepeater.querySelectorAll(".member-pair-row");
    rows.forEach((row, index) => {
      const button = row.querySelector(".remove-member-btn");
      if (button) {
        const hidden = rows.length === 1 && index === 0;
        button.hidden = false;
        button.classList.toggle("invisible", hidden);
        button.classList.toggle("pointer-events-none", hidden);
      }
    });
  }

  addMemberBtn.addEventListener("click", () => {
    const row = document.createElement("div");
    row.className =
      "member-pair-row grid grid-cols-1 items-center gap-[12px] min-[721px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]";
    row.innerHTML = `
      <input class="member-name-input w-full border border-line bg-surface px-[16px] py-[13px] text-[0.9375rem] text-ink outline-none transition-colors placeholder:text-[#6d6d64] focus:border-accent focus:bg-[#1f201a]" type="text" required placeholder="Member name" />
      <input class="member-email-input w-full border border-line bg-surface px-[16px] py-[13px] text-[0.9375rem] text-ink outline-none transition-colors placeholder:text-[#6d6d64] focus:border-accent focus:bg-[#1f201a]" type="email" required placeholder="Member email" />
      <button type="button" class="remove-member-btn grid size-[44px] place-items-center border border-line bg-surface text-muted transition-colors hover:border-accent hover:text-accent" aria-label="Remove team member" title="Remove team member">✕</button>
    `;
    row.querySelector(".remove-member-btn").addEventListener("click", () => {
      row.remove();
      syncRemoveButtons();
    });
    membersRepeater.appendChild(row);
    syncRemoveButtons();
    row.querySelector(".member-name-input").focus();
  });

  uploadForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorEl.classList.add("hidden");
    const github = document.getElementById("github-link").value.trim();
    const liveUrl = document.getElementById("hosted-link").value.trim();
    const validWebUrl = (value) => {
      if (!value) return true;
      try {
        return ["http:", "https:"].includes(new URL(value).protocol);
      } catch {
        return false;
      }
    };
    if (!validWebUrl(github) || !validWebUrl(liveUrl)) {
      errorEl.textContent = "Project links must use a valid http or https address.";
      errorEl.classList.remove("hidden");
      return;
    }

    const submitButton = uploadForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    try {
      const fileKeys = {};
      for (const slot of ["preview", "main", "thumbnail"]) {
        if (selectedFiles[slot]) fileKeys[slot] = await saveProjectFile(selectedFiles[slot]);
      }
      const members = Array.from(membersRepeater.querySelectorAll(".member-pair-row")).map((row) => ({
        name: row.querySelector(".member-name-input").value.trim(),
        email: row.querySelector(".member-email-input").value.trim().toLowerCase(),
      }));
      submitProject({
        title: document.getElementById("project-name").value.trim(),
        headline: document.getElementById("project-name").value.trim(),
        category: document.getElementById("project-category").value.trim(),
        description: document.getElementById("project-desc").value.trim(),
        github,
        liveUrl,
        stack: document.getElementById("project-stack").value.trim(),
        members,
        submittedBy: session.email,
        submittedByName: session.name,
        thumbnailKey: fileKeys.thumbnail || "",
        walkthroughKey: fileKeys.main || "",
        clipKey: fileKeys.preview || "",
        fileNames: Object.fromEntries(Object.entries(selectedFiles).map(([key, file]) => [key, file.name])),
        poster: "",
      });
      reviewBanner.classList.remove("hidden");
      uploadForm.reset();
      Object.keys(selectedFiles).forEach((key) => delete selectedFiles[key]);
      document.querySelectorAll(".uploaded-file").forEach((card) => { card.hidden = true; });
      const firstMember = membersRepeater.querySelector(".member-pair-row");
      firstMember.querySelector(".member-name-input").value = session.name;
      firstMember.querySelector(".member-email-input").value = session.email;
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      errorEl.textContent = error instanceof Error ? error.message : "Unable to submit this project.";
      errorEl.classList.remove("hidden");
    } finally {
      submitButton.disabled = false;
    }
  });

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

}

export default function Uploads() {
  useEffect(() => runScript(initPage), []);
  return (
    <div className="min-h-dvh overflow-x-hidden bg-ground font-display text-[1.0625rem] leading-[1.5] text-ink antialiased">
      <Header
        className="fixed inset-x-0 top-0 z-20 flex items-center justify-between bg-[linear-gradient(180deg,rgba(17,18,14,0.88),transparent)] px-[clamp(20px,5vw,72px)] py-[24px]"
        logoClassName="flex items-center gap-[11px] text-[1.375rem] font-extrabold tracking-[-0.04em]"
        logoHref="/projects"
        markClassName="inline-block size-[14px] shrink-0 rotate-45 bg-accent"
      >
        <span className="header-note mono mr-[56px] text-muted max-[720px]:hidden">Student Submission</span>
      </Header>

    <Button id="pull-ribbon" className="pull-ribbon fixed top-0 right-[clamp(20px,5vw,72px)] z-[44] flex h-[54px] w-[36px] flex-col items-center justify-end gap-[4px] overflow-hidden bg-accent pb-[14px] text-ground shadow-[0_10px_26px_rgba(0,0,0,0.38)] [clip-path:polygon(0_0,100%_0,100%_100%,50%_calc(100%_-_10px),0_100%)] transition-[height,background-color] duration-[420ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:h-[64px]" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="curtain-sidebar">
      <span className="absolute top-0 left-1/2 h-[18px] w-px -translate-x-1/2 bg-[rgba(17,18,14,0.28)]" />
      <span className="pull-ribbon-icon font-mono text-[0.6875rem] font-medium leading-none transition-transform duration-[350ms]">&darr;</span>
    </Button>
    <div id="curtain-backdrop" className="curtain-backdrop pointer-events-none fixed inset-0 z-[41] bg-[rgba(17,18,14,0.45)] opacity-0 backdrop-blur-[4px] transition-opacity duration-[400ms]" aria-hidden="true" />
    <CurtainSidebar active="uploads" />

    <main className="min-h-screen px-[clamp(20px,5vw,72px)] pt-[122px] pb-[84px]">
      <div className="mx-auto grid w-full max-w-[920px] gap-[36px]">
        <div className="flex flex-wrap items-end justify-between gap-[20px] border-b border-line pb-[24px]">
          <div>
            <span className="mono mb-[10px] block text-accent">Uploads &middot; Student Showcase</span>
            <h1 className="text-[clamp(2.375rem,5vw,4rem)] leading-[0.94] font-semibold tracking-[-0.055em]">Submit your project.</h1>
            <p className="mt-[10px] max-w-[56ch] text-muted">
              Registered students can upload their team&rsquo;s walkthrough video, links, and member
              details for review before appearing on the Practice School board.
            </p>
          </div>
          <div className="mono inline-flex items-center gap-[8px] border border-line bg-surface px-[14px] py-[8px] text-muted">
            <span className="size-[7px] rounded-full bg-[#a5b8a0]" />
            <span id="registered-student-label">Registered Student</span>
            <a href="/profile" className="ml-[6px] text-accent underline">Account Profile &nearrow;</a>
          </div>
        </div>

        <div id="review-banner" className="hidden items-center justify-between gap-[16px] border border-[#a5b8a0] bg-[rgba(165,184,160,0.1)] px-[20px] py-[18px] text-ink">
          <div>
            <strong className="block">Submitted for review</strong>
            <span className="text-[0.875rem] text-muted">Your team&rsquo;s project walkthrough and metadata are queued for Practice School review.</span>
          </div>
          <a href="/projects" className="mono text-accent">
            Back to Projects &nearrow;
          </a>
        </div>

        <form id="upload-form" className="grid gap-[28px]">
          <div className="grid gap-[8px]">
            <div className="flex items-baseline justify-between gap-[12px]">
              <label htmlFor="project-name" className="text-[0.875rem] font-medium">Project Name</label>
              <span className="mono text-[0.625rem] text-muted">Required</span>
            </div>
            <input id="project-name" className="w-full border border-line bg-surface px-[16px] py-[13px] text-[0.9375rem] text-ink outline-none transition-colors placeholder:text-[#6d6d64] focus:border-accent focus:bg-[#1f201a]" type="text" required placeholder="Enter your project name (e.g. Lead Management)" />
          </div>

          <div className="grid gap-[8px]">
            <div className="flex items-baseline justify-between gap-[12px]">
              <label className="text-[0.875rem] font-medium">Team Members (Name &amp; Email Pair)</label>
              <span className="mono text-[0.625rem] text-muted">Required &middot; Click + to add member</span>
            </div>
            <div id="members-repeater" className="grid gap-[12px]">
              <div className="member-pair-row grid grid-cols-1 items-center gap-[12px] min-[721px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                <input className="member-name-input w-full border border-line bg-surface px-[16px] py-[13px] text-[0.9375rem] text-ink outline-none transition-colors placeholder:text-[#6d6d64] focus:border-accent focus:bg-[#1f201a]" type="text" required placeholder="Member name (e.g. Aarav Mehta)" />
                <input className="member-email-input w-full border border-line bg-surface px-[16px] py-[13px] text-[0.9375rem] text-ink outline-none transition-colors placeholder:text-[#6d6d64] focus:border-accent focus:bg-[#1f201a]" type="email" required placeholder="Member email (e.g. aarav@practiceschool.edu)" />
                <Button type="button" className="remove-member-btn invisible pointer-events-none grid size-[44px] place-items-center border border-line bg-surface text-muted transition-colors hover:border-accent hover:text-accent" aria-label="Remove team member">
                  &#10005;
                </Button>
              </div>
            </div>
            <Button type="button" id="add-member-btn" className="mono inline-flex w-max items-center gap-[8px] border border-line bg-surface px-[14px] py-[9px] text-ink transition-colors hover:border-accent hover:text-accent">
              <span>+</span> Add Team Member
            </Button>
          </div>

          <div className="grid gap-[8px]">
            <div className="flex items-baseline justify-between gap-[12px]">
              <label htmlFor="project-desc" className="text-[0.875rem] font-medium">Project Description</label>
              <span className="mono text-[0.625rem] text-muted">Required</span>
            </div>
            <textarea id="project-desc" className="min-h-[120px] w-full resize-y border border-line bg-surface px-[16px] py-[13px] text-[0.9375rem] leading-[1.55] text-ink outline-none transition-colors placeholder:text-[#6d6d64] focus:border-accent focus:bg-[#1f201a]" required placeholder="Describe what your project does, the problem it solves, and the key tools or stack used..." />
          </div>

          <div className="grid grid-cols-1 gap-[20px] min-[721px]:grid-cols-2">
            <div className="grid gap-[8px]">
              <div className="flex items-baseline justify-between gap-[12px]">
                <label htmlFor="project-category" className="text-[0.875rem] font-medium">Category</label>
                <span className="mono text-[0.625rem] text-muted">Required</span>
              </div>
              <input id="project-category" className="w-full border border-line bg-surface px-[16px] py-[13px] text-[0.9375rem] text-ink outline-none transition-colors placeholder:text-[#6d6d64] focus:border-accent focus:bg-[#1f201a]" type="text" required placeholder="e.g. Education, Productivity" />
            </div>
            <div className="grid gap-[8px]">
              <div className="flex items-baseline justify-between gap-[12px]">
                <label htmlFor="project-stack" className="text-[0.875rem] font-medium">Tech Stack</label>
                <span className="mono text-[0.625rem] text-muted">Optional</span>
              </div>
              <input id="project-stack" className="w-full border border-line bg-surface px-[16px] py-[13px] text-[0.9375rem] text-ink outline-none transition-colors placeholder:text-[#6d6d64] focus:border-accent focus:bg-[#1f201a]" type="text" placeholder="e.g. React, Node.js, PostgreSQL" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-[20px] min-[721px]:grid-cols-2">
            <div className="grid gap-[8px]">
              <div className="flex items-baseline justify-between gap-[12px]">
                <label htmlFor="github-link" className="text-[0.875rem] font-medium">GitHub Link</label>
                <span className="mono text-[0.625rem] text-muted">Required</span>
              </div>
              <input id="github-link" className="w-full border border-line bg-surface px-[16px] py-[13px] text-[0.9375rem] text-ink outline-none transition-colors placeholder:text-[#6d6d64] focus:border-accent focus:bg-[#1f201a]" type="url" required placeholder="https://github.com/practice-school/your-project-repo" />
            </div>

            <div className="grid gap-[8px]">
              <div className="flex items-baseline justify-between gap-[12px]">
                <label htmlFor="hosted-link" className="text-[0.875rem] font-medium">Hosted Website Link</label>
                <span className="mono text-[0.625rem] text-muted">Optional</span>
              </div>
              <input id="hosted-link" className="w-full border border-line bg-surface px-[16px] py-[13px] text-[0.9375rem] text-ink outline-none transition-colors placeholder:text-[#6d6d64] focus:border-accent focus:bg-[#1f201a]" type="url" placeholder="https://your-project.practiceschool.dev (if hosted)" />
            </div>
          </div>

          { /* 1. 15-Second Main Function Clip */ }
          <div className="field grid gap-[8px]">
            <div className="flex items-baseline justify-between gap-[12px]">
              <label className="text-[0.875rem] font-medium">1. 15-Second Main Function Clip</label>
              <span className="mono text-[0.625rem] text-muted">Max 15 sec &middot; MP4 / WebM / MOV</span>
            </div>

            <div className="dropzone grid justify-items-center gap-[12px] border border-dashed border-line bg-surface px-[24px] py-[36px] text-center transition-colors" data-slot="preview">
              <div className="grid size-[44px] place-items-center border border-line text-[1.25rem] text-accent">&uarr;</div>
              <div className="text-[1.0625rem] font-medium">Drag and drop your 15-second highlight clip here</div>
              <div className="mono text-[0.6875rem] tracking-[0.06em] text-muted">
                Upload a 15-second video showing the main function of your app or website
              </div>
              <Button type="button" className="browse-btn mono mt-[4px] border border-ink px-[16px] py-[9px] text-ink transition-colors hover:bg-ink hover:text-ground">
                Select File from Folder
              </Button>
              <input className="slot-input" type="file" accept="video/*" hidden />
            </div>

            <div className="file-error hidden font-mono text-[0.6875rem] text-accent">
              Clip exceeds 15 seconds or is invalid. Please upload a clip up to 15 seconds.
            </div>

            <div className="uploaded-file items-center justify-between gap-[16px] border border-accent bg-surface px-[18px] py-[14px]" hidden>
              <div className="flex min-w-0 items-center gap-[14px]">
                <span className="bg-[rgba(255,77,46,0.14)] px-[8px] py-[4px] font-mono text-[0.625rem] text-accent">15S CLIP</span>
                <span className="uploaded-name truncate text-[0.9375rem] font-medium">lead-management-15s-preview.mp4</span>
                <span className="uploaded-size font-mono text-[0.6875rem] text-muted">6.2 MB &middot; 00:14</span>
              </div>
              <Button type="button" className="remove-file-btn grid size-[32px] shrink-0 place-items-center border border-line text-muted transition-colors hover:border-accent hover:text-accent" aria-label="Remove 15-second clip" title="Remove clip">
                &#10005;
              </Button>
            </div>
          </div>

          { /* 2. Main Walkthrough Video (Under 30 MB) */ }
          <div className="field grid gap-[8px]">
            <div className="flex items-baseline justify-between gap-[12px]">
              <label className="text-[0.875rem] font-medium">2. Main Walkthrough Video</label>
              <span className="mono text-[0.625rem] text-muted">Under 30 MB &middot; MP4 / WebM / MOV</span>
            </div>

            <div className="dropzone grid justify-items-center gap-[12px] border border-dashed border-line bg-surface px-[24px] py-[36px] text-center transition-colors" data-slot="main">
              <div className="grid size-[44px] place-items-center border border-line text-[1.25rem] text-accent">&uarr;</div>
              <div className="text-[1.0625rem] font-medium">Drag and drop your main walkthrough video here</div>
              <div className="mono text-[0.6875rem] tracking-[0.06em] text-muted">
                Size limit: 30 MB max &middot; Or select the full walkthrough video from your folder
              </div>
              <Button type="button" className="browse-btn mono mt-[4px] border border-ink px-[16px] py-[9px] text-ink transition-colors hover:bg-ink hover:text-ground">
                Select File from Folder
              </Button>
              <input className="slot-input" type="file" accept="video/*" hidden />
            </div>

            <div className="file-error hidden font-mono text-[0.6875rem] text-accent">
              File exceeds the 30 MB video limit. Please choose a smaller video.
            </div>

            <div className="uploaded-file items-center justify-between gap-[16px] border border-accent bg-surface px-[18px] py-[14px]" hidden>
              <div className="flex min-w-0 items-center gap-[14px]">
                <span className="bg-[rgba(255,77,46,0.14)] px-[8px] py-[4px] font-mono text-[0.625rem] text-accent">MAIN VIDEO</span>
                <span className="uploaded-name truncate text-[0.9375rem] font-medium">lead-management-walkthrough.mp4</span>
                <span className="uploaded-size font-mono text-[0.6875rem] text-muted">18.4 MB</span>
              </div>
              <Button type="button" className="remove-file-btn grid size-[32px] shrink-0 place-items-center border border-line text-muted transition-colors hover:border-accent hover:text-accent" aria-label="Remove main video" title="Remove video">
                &#10005;
              </Button>
            </div>
          </div>

          { /* 3. Project Thumbnail */ }
          <div className="field grid gap-[8px]">
            <div className="flex items-baseline justify-between gap-[12px]">
              <label className="text-[0.875rem] font-medium">3. Project Thumbnail</label>
              <span className="mono text-[0.625rem] text-muted">16:9 Cover &middot; JPG / PNG / WebP</span>
            </div>

            <div className="dropzone grid justify-items-center gap-[12px] border border-dashed border-line bg-surface px-[24px] py-[36px] text-center transition-colors" data-slot="thumbnail">
              <div className="grid size-[44px] place-items-center border border-line text-[1.25rem] text-accent">&uarr;</div>
              <div className="text-[1.0625rem] font-medium">Drag and drop your project thumbnail here</div>
              <div className="mono text-[0.6875rem] tracking-[0.06em] text-muted">
                Upload a 16:9 cover image for your project card and video poster (max 5 MB)
              </div>
              <Button type="button" className="browse-btn mono mt-[4px] border border-ink px-[16px] py-[9px] text-ink transition-colors hover:bg-ink hover:text-ground">
                Select Image from Folder
              </Button>
              <input className="slot-input" type="file" accept="image/*" hidden />
            </div>

            <div className="file-error hidden font-mono text-[0.6875rem] text-accent">
              Please upload a valid image file (JPG, PNG, or WebP) under 5 MB.
            </div>

            <div className="uploaded-file items-center justify-between gap-[16px] border border-accent bg-surface px-[18px] py-[14px]" hidden>
              <div className="flex min-w-0 items-center gap-[14px]">
                <span className="bg-[rgba(255,77,46,0.14)] px-[8px] py-[4px] font-mono text-[0.625rem] text-accent">THUMBNAIL</span>
                <span className="uploaded-name truncate text-[0.9375rem] font-medium">lead-management-cover.jpg</span>
                <span className="uploaded-size font-mono text-[0.6875rem] text-muted">1.2 MB</span>
              </div>
              <Button type="button" className="remove-file-btn grid size-[32px] shrink-0 place-items-center border border-line text-muted transition-colors hover:border-accent hover:text-accent" aria-label="Remove thumbnail" title="Remove thumbnail">
                &#10005;
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-[20px] border-t border-line pt-[12px]">
            <p id="project-submit-error" className="hidden text-accent" role="alert" />
            <span className="text-[0.875rem] text-muted">
              Your submission will be reviewed before publishing to the main showcase.
            </span>
            <Button type="submit" className="inline-flex items-center gap-[10px] bg-accent px-[28px] py-[15px] text-[0.9375rem] font-semibold tracking-[-0.01em] text-ground transition-[transform,background-color] hover:-translate-y-[1px] hover:bg-ink">
              Submit for Review <span>&rarr;</span>
            </Button>
          </div>
        </form>
      </div>
    </main>

      <CustomCursor interactive="a,button,input,textarea" />
    </div>
  );
}
