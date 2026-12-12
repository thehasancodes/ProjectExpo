import { useEffect } from "react";
import Button from "../components/Button.jsx";
import CustomCursor from "../components/CustomCursor.jsx";
import Header from "../components/Header.jsx";
import { CurtainSidebar } from "../components/Sidebar.jsx";
import { getSession } from "../services/authService.js";
import { saveProjectFile, submitProject } from "../services/projectService.js";

const css = String.raw`@import url("https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,300;12..96,400;12..96,500;12..96,600;12..96,800&family=IBM+Plex+Mono:wght@400;500&display=swap");

      :root {
        --ground: #11120e;
        --ground-2: #1a1b16;
        --line: #2c2d26;
        --ink: #ecebe4;
        --muted: #9a998e;
        --accent: #ff4d2e;
        --display: "Bricolage Grotesque", system-ui, sans-serif;
        --mono: "IBM Plex Mono", ui-monospace, monospace;
      }
      * {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
      }
      body {
        background: var(--ground);
        color: var(--ink);
        font-family: var(--display);
        font-size: 1.0625rem;
        line-height: 1.5;
        overflow-x: hidden;
        -webkit-font-smoothing: antialiased;
      }
      a {
        color: inherit;
        text-decoration: none;
      }
      button {
        font: inherit;
        color: inherit;
        background: none;
        border: 0;
        cursor: pointer;
      }
      .mono {
        font-family: var(--mono);
        font-size: 0.6875rem;
        letter-spacing: 0.1em;
        text-transform: uppercase;
      }

      /* Custom Cursor */
      .cur-dot,
      .cur-ring {
        position: fixed;
        left: 0;
        top: 0;
        pointer-events: none;
        z-index: 9999;
        opacity: 0;
        transition: opacity 0.25s;
      }
      .cur-dot {
        width: 6px;
        height: 6px;
        margin: -3px 0 0 -3px;
        border-radius: 50%;
        background: var(--accent);
      }
      .cur-ring {
        width: 36px;
        height: 36px;
        margin: -18px 0 0 -18px;
        border-radius: 50%;
        border: 1px solid rgba(236, 235, 228, 0.55);
        display: grid;
        place-items: center;
        transition:
          opacity 0.25s,
          width 0.3s cubic-bezier(0.2, 0.8, 0.2, 1),
          height 0.3s cubic-bezier(0.2, 0.8, 0.2, 1),
          margin 0.3s cubic-bezier(0.2, 0.8, 0.2, 1),
          background-color 0.3s,
          border-color 0.3s;
      }
      html.cur-on .cur-dot,
      html.cur-on .cur-ring {
        opacity: 1;
      }
      .cur-ring.is-link {
        width: 56px;
        height: 56px;
        margin: -28px 0 0 -28px;
        border-color: var(--accent);
        background-color: rgba(255, 77, 46, 0.12);
      }
      .cur-ring.is-down {
        width: 28px;
        height: 28px;
        margin: -14px 0 0 -14px;
      }
      html.cur-hide-native,
      html.cur-hide-native * {
        cursor: none !important;
      }

      /* Header & Pull Ribbon */
      header {
        position: fixed;
        inset: 0 0 auto;
        z-index: 20;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 24px clamp(20px, 5vw, 72px);
        background: linear-gradient(180deg, rgba(17, 18, 14, 0.88), transparent);
      }
      .logo {
        font-weight: 800;
        font-size: 1.375rem;
        letter-spacing: -0.04em;
        display: flex;
        align-items: center;
        gap: 11px;
      }
      .logo i {
        width: 14px;
        height: 14px;
        background: var(--accent);
        display: inline-block;
        transform: rotate(45deg);
      }
      .header-note {
        color: var(--muted);
        margin-right: 56px;
      }

      .pull-ribbon {
        position: fixed;
        top: 0;
        right: clamp(20px, 5vw, 72px);
        z-index: 44;
        width: 36px;
        height: 54px;
        background: var(--accent);
        color: var(--ground);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-end;
        padding-bottom: 14px;
        clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 10px), 0 100%);
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.38);
        transition:
          height 0.42s cubic-bezier(0.34, 1.56, 0.64, 1),
          background-color 0.25s ease;
      }
      .pull-ribbon:hover {
        height: 64px;
      }
      .pull-ribbon.is-pulled {
        height: 86px;
        background: var(--ink);
      }
      .pull-ribbon-icon {
        font-family: var(--mono);
        font-size: 0.6875rem;
        transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .pull-ribbon.is-pulled .pull-ribbon-icon {
        transform: rotate(180deg);
      }
      .curtain-backdrop {
        position: fixed;
        inset: 0;
        z-index: 41;
        background: rgba(17, 18, 14, 0.45);
        backdrop-filter: blur(4px);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.4s ease;
      }
      .curtain-backdrop.is-open {
        opacity: 1;
        pointer-events: auto;
      }
      .curtain-sidebar {
        position: fixed;
        top: 0;
        right: clamp(20px, 5vw, 72px);
        z-index: 43;
        width: min(320px, calc(100vw - 40px));
        background: rgba(26, 27, 22, 0.96);
        border: 1px solid var(--line);
        border-top: 0;
        box-shadow: 0 32px 80px rgba(0, 0, 0, 0.65);
        padding: 36px 28px 32px;
        display: grid;
        gap: 28px;
        clip-path: inset(0 0 100% 0);
        transform: translateY(-18px);
        opacity: 0;
        pointer-events: none;
        transition:
          clip-path 0.55s cubic-bezier(0.22, 1, 0.36, 1),
          transform 0.55s cubic-bezier(0.22, 1, 0.36, 1),
          opacity 0.3s ease;
      }
      .curtain-sidebar.is-open {
        clip-path: inset(0 0 0% 0);
        transform: translateY(0);
        opacity: 1;
        pointer-events: auto;
      }
      .curtain-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-right: 44px;
        padding-bottom: 16px;
        border-bottom: 1px solid var(--line);
      }
      .curtain-header .mono {
        color: var(--accent);
      }
      .curtain-nav {
        display: grid;
        gap: 6px;
      }
      .curtain-item {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        padding: 14px 12px;
        border: 1px solid transparent;
        transition: border-color 0.2s, background-color 0.2s, transform 0.2s;
      }
      .curtain-item:hover {
        border-color: var(--line);
        background: rgba(17, 18, 14, 0.6);
        transform: translateX(4px);
      }
      .curtain-item.active {
        border-color: var(--accent);
        background: rgba(255, 77, 46, 0.08);
      }
      .curtain-item-left {
        display: flex;
        align-items: baseline;
        gap: 14px;
      }
      .curtain-item-idx {
        color: var(--muted);
      }
      .curtain-item.active .curtain-item-idx {
        color: var(--accent);
      }
      .curtain-item-label {
        font-size: 1.5rem;
        font-weight: 500;
        letter-spacing: -0.04em;
      }

      /* Main Upload Layout */
      main {
        min-height: 100vh;
        padding: clamp(104px, 122px, 136px) clamp(20px, 5vw, 72px) 84px;
      }
      .upload-shell {
        width: min(920px, 100%);
        margin: 0 auto;
        display: grid;
        gap: 36px;
      }
      .upload-top {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 20px;
        flex-wrap: wrap;
        border-bottom: 1px solid var(--line);
        padding-bottom: 24px;
      }
      .upload-top .eyebrow {
        color: var(--accent);
        display: block;
        margin-bottom: 10px;
      }
      .upload-top h1 {
        font-size: clamp(2.375rem, 5vw, 4rem);
        font-weight: 600;
        letter-spacing: -0.055em;
        line-height: 0.94;
      }
      .upload-top p {
        color: var(--muted);
        margin-top: 10px;
        max-width: 56ch;
      }
      .reg-status {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 14px;
        border: 1px solid var(--line);
        background: var(--ground-2);
        color: var(--muted);
      }
      .reg-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #a5b8a0;
      }
      .reg-switch {
        color: var(--accent);
        text-decoration: underline;
        margin-left: 6px;
      }

      /* Form */
      .upload-form {
        display: grid;
        gap: 28px;
      }
      .form-grid-2 {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 20px;
      }
      .field {
        display: grid;
        gap: 8px;
      }
      .field-label {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
      }
      .field-label label {
        font-size: 0.875rem;
        font-weight: 500;
      }
      .field-label .hint {
        color: var(--muted);
        font-size: 0.625rem;
      }
      .input,
      .textarea {
        width: 100%;
        background: var(--ground-2);
        border: 1px solid var(--line);
        color: var(--ink);
        font-family: var(--display);
        font-size: 0.9375rem;
        padding: 13px 16px;
        outline: none;
        transition: border-color 0.2s, background-color 0.2s;
      }
      .input::placeholder,
      .textarea::placeholder {
        color: #6d6d64;
      }
      .input:focus,
      .textarea:focus {
        border-color: var(--accent);
        background: #1f201a;
      }
      .textarea {
        min-height: 120px;
        resize: vertical;
        line-height: 1.55;
      }

      /* Drag & Drop Video Uploader */
      .dropzone {
        position: relative;
        border: 1px dashed var(--line);
        background: var(--ground-2);
        padding: 36px 24px;
        text-align: center;
        display: grid;
        gap: 12px;
        justify-items: center;
        transition:
          border-color 0.2s,
          background-color 0.2s;
      }
      .dropzone.is-dragover {
        border-color: var(--accent);
        background: rgba(255, 77, 46, 0.08);
      }
      .dropzone-icon {
        width: 44px;
        height: 44px;
        border: 1px solid var(--line);
        display: grid;
        place-items: center;
        color: var(--accent);
        font-size: 1.25rem;
      }
      .dropzone-title {
        font-size: 1.0625rem;
        font-weight: 500;
      }
      .dropzone-placeholder {
        color: var(--muted);
        font-family: var(--mono);
        font-size: 0.6875rem;
        letter-spacing: 0.06em;
      }
      .browse-btn {
        margin-top: 4px;
        padding: 9px 16px;
        border: 1px solid var(--ink);
        color: var(--ink);
        transition: background-color 0.2s, color 0.2s;
      }
      .browse-btn:hover {
        background: var(--ink);
        color: var(--ground);
      }
      .file-error {
        color: var(--accent);
        font-family: var(--mono);
        font-size: 0.6875rem;
        display: none;
      }
      .file-error.is-visible {
        display: block;
      }

      .uploaded-file {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 14px 18px;
        background: var(--ground-2);
        border: 1px solid var(--accent);
      }
      .uploaded-file[hidden] {
        display: none !important;
      }
      .uploaded-file-info {
        display: flex;
        align-items: center;
        gap: 14px;
        min-width: 0;
      }
      .uploaded-badge {
        padding: 4px 8px;
        background: rgba(255, 77, 46, 0.14);
        color: var(--accent);
        font-family: var(--mono);
        font-size: 0.625rem;
      }
      .uploaded-name {
        font-size: 0.9375rem;
        font-weight: 500;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .uploaded-size {
        color: var(--muted);
        font-family: var(--mono);
        font-size: 0.6875rem;
      }
      .remove-file-btn {
        width: 32px;
        height: 32px;
        display: grid;
        place-items: center;
        border: 1px solid var(--line);
        color: var(--muted);
        flex: none;
        transition: border-color 0.2s, color 0.2s;
      }
      .remove-file-btn:hover {
        border-color: var(--accent);
        color: var(--accent);
      }

      /* Submit Row */
      .submit-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        flex-wrap: wrap;
        padding-top: 12px;
        border-top: 1px solid var(--line);
      }
      .submit-note {
        color: var(--muted);
        font-size: 0.875rem;
      }
      .submit-btn {
        padding: 15px 28px;
        background: var(--accent);
        color: var(--ground);
        font-weight: 600;
        font-size: 0.9375rem;
        letter-spacing: -0.01em;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        transition: transform 0.2s, background-color 0.2s;
      }
      .submit-btn:hover {
        background: var(--ink);
        transform: translateY(-1px);
      }

      .review-banner {
        padding: 18px 20px;
        border: 1px solid #a5b8a0;
        background: rgba(165, 184, 160, 0.1);
        color: var(--ink);
        display: none;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
      }
      .review-banner.is-visible {
        display: flex;
      }

      /* Team Members Paired Repeater */
      .members-repeater {
        display: grid;
        gap: 12px;
      }
      .member-pair-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
        gap: 12px;
        align-items: center;
      }
      .add-member-btn {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        width: max-content;
        padding: 9px 14px;
        border: 1px solid var(--line);
        background: var(--ground-2);
        color: var(--ink);
        transition: border-color 0.2s, color 0.2s;
      }
      .add-member-btn:hover {
        border-color: var(--accent);
        color: var(--accent);
      }
      .remove-member-btn {
        width: 44px;
        height: 46px;
        display: grid;
        place-items: center;
        border: 1px solid var(--line);
        background: var(--ground-2);
        color: var(--muted);
        transition: border-color 0.2s, color 0.2s;
      }
      .remove-member-btn:hover {
        border-color: var(--accent);
        color: var(--accent);
      }
      .remove-member-btn[hidden] {
        visibility: hidden;
        pointer-events: none;
        display: grid !important;
      }

      @media (max-width: 720px) {
        .form-grid-2 {
          grid-template-columns: 1fr;
        }
        .member-pair-row {
          grid-template-columns: 1fr;
        }
        .header-note {
          display: none;
        }
      }`;

// Runs the page script and returns a cleanup that removes the window/document
// listeners it registered (plus any cleanup the script itself returns).
function runScript(init) {
  const added = [];
  const wrap = (t) => {
    const orig = t.addEventListener;
    t.addEventListener = function (type, fn, opts) { added.push([t, type, fn, opts]); return orig.call(this, type, fn, opts); };
    return () => { t.addEventListener = orig; };
  };
  const undo = [wrap(document), wrap(window)];
  let dispose;
  try { dispose = init(); } finally { undo.forEach((u) => u()); }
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
    errorEl.classList.toggle("is-visible", Boolean(message));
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
      dropzone.classList.add("is-dragover");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
    dropzone.addEventListener("drop", (event) => {
      event.preventDefault();
      dropzone.classList.remove("is-dragover");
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
      if (button) button.hidden = rows.length === 1 && index === 0;
    });
  }

  addMemberBtn.addEventListener("click", () => {
    const row = document.createElement("div");
    row.className = "member-pair-row";
    row.innerHTML = `
      <input class="input member-name-input" type="text" required placeholder="Member name" />
      <input class="input member-email-input" type="email" required placeholder="Member email" />
      <button type="button" class="remove-member-btn" aria-label="Remove team member" title="Remove team member">✕</button>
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
    errorEl.hidden = true;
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
      errorEl.hidden = false;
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
      reviewBanner.classList.add("is-visible");
      uploadForm.reset();
      Object.keys(selectedFiles).forEach((key) => delete selectedFiles[key]);
      document.querySelectorAll(".uploaded-file").forEach((card) => { card.hidden = true; });
      const firstMember = membersRepeater.querySelector(".member-pair-row");
      firstMember.querySelector(".member-name-input").value = session.name;
      firstMember.querySelector(".member-email-input").value = session.email;
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      errorEl.textContent = error instanceof Error ? error.message : "Unable to submit this project.";
      errorEl.hidden = false;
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
      ribbon.classList.toggle("is-pulled", isOpen);
      ribbon.setAttribute("aria-expanded", String(isOpen));
      sidebar.classList.toggle("is-open", isOpen);
      sidebar.setAttribute("aria-hidden", String(!isOpen));
      backdrop.classList.toggle("is-open", isOpen);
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
    <>
      <style>{css}</style>
<><Header logoHref="/projects">
      <span className="header-note mono">Student Submission</span>
    </Header>

    <Button id="pull-ribbon" className="pull-ribbon" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="curtain-sidebar">
      <span className="pull-ribbon-icon">&darr;</span>
    </Button>
    <div id="curtain-backdrop" className="curtain-backdrop" aria-hidden="true" />
    <CurtainSidebar active="uploads" />

    <main>
      <div className="upload-shell">
        <div className="upload-top">
          <div>
            <span className="eyebrow mono">Uploads &middot; Student Showcase</span>
            <h1>Submit your project.</h1>
            <p>
              Registered students can upload their team&rsquo;s walkthrough video, links, and member
              details for review before appearing on the Practice School board.
            </p>
          </div>
          <div className="reg-status mono">
            <span className="reg-dot" />
            <span id="registered-student-label">Registered Student</span>
            <a href="/profile" className="reg-switch">Account Profile &nearrow;</a>
          </div>
        </div>

        <div id="review-banner" className="review-banner">
          <div>
            <strong style={{ display: "block" }}>Submitted for review</strong>
            <span style={{ color: "var(--muted)", fontSize: "0.875rem" }}>Your team&rsquo;s project walkthrough and metadata are queued for Practice School review.</span>
          </div>
          <a href="/projects" className="mono" style={{ color: "var(--accent)" }}>
            Back to Projects &nearrow;
          </a>
        </div>

        <form id="upload-form" className="upload-form">
          <div className="field">
            <div className="field-label">
              <label htmlFor="project-name">Project Name</label>
              <span className="hint mono">Required</span>
            </div>
            <input id="project-name" className="input" type="text" required placeholder="Enter your project name (e.g. Lead Management)" />
          </div>

          <div className="field">
            <div className="field-label">
              <label>Team Members (Name &amp; Email Pair)</label>
              <span className="hint mono">Required &middot; Click + to add member</span>
            </div>
            <div id="members-repeater" className="members-repeater">
              <div className="member-pair-row">
                <input className="input member-name-input" type="text" required placeholder="Member name (e.g. Aarav Mehta)" />
                <input className="input member-email-input" type="email" required placeholder="Member email (e.g. aarav@practiceschool.edu)" />
                <Button type="button" className="remove-member-btn" aria-label="Remove team member" hidden>
                  &#10005;
                </Button>
              </div>
            </div>
            <Button type="button" id="add-member-btn" className="add-member-btn mono">
              <span>+</span> Add Team Member
            </Button>
          </div>

          <div className="field">
            <div className="field-label">
              <label htmlFor="project-desc">Project Description</label>
              <span className="hint mono">Required</span>
            </div>
            <textarea id="project-desc" className="textarea" required placeholder="Describe what your project does, the problem it solves, and the key tools or stack used..." />
          </div>

          <div className="form-grid-2">
            <div className="field">
              <div className="field-label">
                <label htmlFor="project-category">Category</label>
                <span className="hint mono">Required</span>
              </div>
              <input id="project-category" className="input" type="text" required placeholder="e.g. Education, Productivity" />
            </div>
            <div className="field">
              <div className="field-label">
                <label htmlFor="project-stack">Tech Stack</label>
                <span className="hint mono">Optional</span>
              </div>
              <input id="project-stack" className="input" type="text" placeholder="e.g. React, Node.js, PostgreSQL" />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <div className="field-label">
                <label htmlFor="github-link">GitHub Link</label>
                <span className="hint mono">Required</span>
              </div>
              <input id="github-link" className="input" type="url" required placeholder="https://github.com/practice-school/your-project-repo" />
            </div>

            <div className="field">
              <div className="field-label">
                <label htmlFor="hosted-link">Hosted Website Link</label>
                <span className="hint mono">Optional</span>
              </div>
              <input id="hosted-link" className="input" type="url" placeholder="https://your-project.practiceschool.dev (if hosted)" />
            </div>
          </div>

          { /* 1. 15-Second Main Function Clip */ }
          <div className="field">
            <div className="field-label">
              <label>1. 15-Second Main Function Clip</label>
              <span className="hint mono">Max 15 sec &middot; MP4 / WebM / MOV</span>
            </div>

            <div className="dropzone" data-slot="preview">
              <div className="dropzone-icon">&uarr;</div>
              <div className="dropzone-title">Drag and drop your 15-second highlight clip here</div>
              <div className="dropzone-placeholder">
                Upload a 15-second video showing the main function of your app or website
              </div>
              <Button type="button" className="browse-btn mono">
                Select File from Folder
              </Button>
              <input className="slot-input" type="file" accept="video/*" hidden />
            </div>

            <div className="file-error">
              Clip exceeds 15 seconds or is invalid. Please upload a clip up to 15 seconds.
            </div>

            <div className="uploaded-file" hidden>
              <div className="uploaded-file-info">
                <span className="uploaded-badge">15S CLIP</span>
                <span className="uploaded-name">lead-management-15s-preview.mp4</span>
                <span className="uploaded-size">6.2 MB &middot; 00:14</span>
              </div>
              <Button type="button" className="remove-file-btn" aria-label="Remove 15-second clip" title="Remove clip">
                &#10005;
              </Button>
            </div>
          </div>

          { /* 2. Main Walkthrough Video (Under 30 MB) */ }
          <div className="field">
            <div className="field-label">
              <label>2. Main Walkthrough Video</label>
              <span className="hint mono">Under 30 MB &middot; MP4 / WebM / MOV</span>
            </div>

            <div className="dropzone" data-slot="main">
              <div className="dropzone-icon">&uarr;</div>
              <div className="dropzone-title">Drag and drop your main walkthrough video here</div>
              <div className="dropzone-placeholder">
                Size limit: 30 MB max &middot; Or select the full walkthrough video from your folder
              </div>
              <Button type="button" className="browse-btn mono">
                Select File from Folder
              </Button>
              <input className="slot-input" type="file" accept="video/*" hidden />
            </div>

            <div className="file-error">
              File exceeds the 30 MB video limit. Please choose a smaller video.
            </div>

            <div className="uploaded-file" hidden>
              <div className="uploaded-file-info">
                <span className="uploaded-badge">MAIN VIDEO</span>
                <span className="uploaded-name">lead-management-walkthrough.mp4</span>
                <span className="uploaded-size">18.4 MB</span>
              </div>
              <Button type="button" className="remove-file-btn" aria-label="Remove main video" title="Remove video">
                &#10005;
              </Button>
            </div>
          </div>

          { /* 3. Project Thumbnail */ }
          <div className="field">
            <div className="field-label">
              <label>3. Project Thumbnail</label>
              <span className="hint mono">16:9 Cover &middot; JPG / PNG / WebP</span>
            </div>

            <div className="dropzone" data-slot="thumbnail">
              <div className="dropzone-icon">&uarr;</div>
              <div className="dropzone-title">Drag and drop your project thumbnail here</div>
              <div className="dropzone-placeholder">
                Upload a 16:9 cover image for your project card and video poster (max 5 MB)
              </div>
              <Button type="button" className="browse-btn mono">
                Select Image from Folder
              </Button>
              <input className="slot-input" type="file" accept="image/*" hidden />
            </div>

            <div className="file-error">
              Please upload a valid image file (JPG, PNG, or WebP) under 5 MB.
            </div>

            <div className="uploaded-file" hidden>
              <div className="uploaded-file-info">
                <span className="uploaded-badge">THUMBNAIL</span>
                <span className="uploaded-name">lead-management-cover.jpg</span>
                <span className="uploaded-size">1.2 MB</span>
              </div>
              <Button type="button" className="remove-file-btn" aria-label="Remove thumbnail" title="Remove thumbnail">
                &#10005;
              </Button>
            </div>
          </div>

          <div className="submit-row">
            <p id="project-submit-error" role="alert" hidden />
            <span className="submit-note">
              Your submission will be reviewed before publishing to the main showcase.
            </span>
            <Button type="submit" className="submit-btn">
              Submit for Review <span>&rarr;</span>
            </Button>
          </div>
        </form>
      </div>
    </main>

    <CustomCursor interactive="a,button,input,textarea" /></>
    </>
  );
}
