import { useEffect } from "react";
import Button from "../components/Button.jsx";
import CustomCursor from "../components/CustomCursor.jsx";
import Header from "../components/Header.jsx";
import { CurtainSidebar } from "../components/Sidebar.jsx";
import { getSession } from "../services/authService.js";
import { getHostedProjects, getPendingProjects } from "../services/projectService.js";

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

      /* Profile Layout */
      main {
        min-height: 100vh;
        padding: clamp(104px, 122px, 136px) clamp(20px, 5vw, 72px) 84px;
      }
      .profile-shell {
        width: min(1040px, 100%);
        margin: 0 auto;
        display: grid;
        gap: 44px;
      }

      /* Role / Member Preview Switcher */
      .view-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        padding-bottom: 16px;
        border-bottom: 1px solid var(--line);
      }
      .view-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .view-pill {
        padding: 7px 13px;
        border: 1px solid var(--line);
        background: var(--ground-2);
        color: var(--muted);
        font-family: var(--mono);
        font-size: 0.625rem;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        transition: border-color 0.2s, color 0.2s;
      }
      .view-pill:hover {
        border-color: var(--ink);
        color: var(--ink);
      }
      .view-pill.active {
        border-color: var(--accent);
        color: var(--ink);
      }

      /* User Identity Card */
      .profile-card {
        background: var(--ground-2);
        border: 1px solid var(--line);
        padding: clamp(24px, 4vw, 36px);
        display: grid;
        gap: 28px;
      }
      .profile-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 24px;
        flex-wrap: wrap;
      }
      .profile-identity {
        display: flex;
        align-items: center;
        gap: 20px;
        flex-wrap: wrap;
      }
      .profile-avatar {
        width: 72px;
        height: 72px;
        display: grid;
        place-items: center;
        font-family: var(--mono);
        font-size: 1.375rem;
        font-weight: 500;
        background: var(--accent);
        color: var(--ground);
        flex: none;
      }
      .profile-name-block {
        display: grid;
        gap: 4px;
      }
      .profile-name-block h1 {
        font-size: clamp(1.875rem, 4vw, 2.875rem);
        font-weight: 600;
        letter-spacing: -0.05em;
        line-height: 0.96;
      }
      .profile-email {
        color: var(--muted);
        font-family: var(--mono);
        font-size: 0.75rem;
      }

      .lock-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 14px;
        border: 1px solid var(--line);
        background: var(--ground);
        color: var(--muted);
      }
      .lock-badge.is-admin {
        border-color: var(--accent);
        color: var(--accent);
      }
      .admin-edit-btn {
        padding: 8px 14px;
        background: var(--accent);
        color: var(--ground);
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .admin-edit-btn[hidden] {
        display: none !important;
      }

      .profile-meta-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 16px;
        padding-top: 22px;
        border-top: 1px solid var(--line);
      }
      .meta-cell {
        display: grid;
        gap: 4px;
      }
      .meta-cell .mono {
        color: var(--muted);
        font-size: 0.625rem;
      }
      .meta-cell span:last-child {
        font-size: 0.9375rem;
      }
      .lock-notice {
        color: var(--muted);
        font-size: 0.8125rem;
        padding-top: 14px;
        border-top: 1px solid var(--line);
        display: flex;
        align-items: center;
        gap: 8px;
      }

      /* Submitted & Shared Projects List */
      .projects-section {
        display: grid;
        gap: 20px;
      }
      .section-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
      }
      .section-head .eyebrow {
        color: var(--accent);
        display: block;
        margin-bottom: 6px;
      }
      .section-head h2 {
        font-size: clamp(1.5rem, 3vw, 2.125rem);
        font-weight: 500;
        letter-spacing: -0.04em;
      }
      .project-list {
        display: grid;
        gap: 18px;
      }
      .project-row-card {
        display: grid;
        grid-template-columns: 280px minmax(0, 1fr);
        background: var(--ground-2);
        border: 1px solid var(--line);
        overflow: hidden;
        transition:
          border-color 0.2s,
          transform 0.2s;
      }
      .project-row-card:hover {
        border-color: var(--accent);
        transform: translateY(-2px);
      }
      .project-thumb {
        position: relative;
        width: 100%;
        height: 100%;
        min-height: 210px;
        background: #080906;
        overflow: hidden;
      }
      .project-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        transition: transform 0.5s ease;
      }
      .project-row-card:hover .project-thumb img {
        transform: scale(1.03);
      }
      .project-row-body {
        padding: 22px 24px;
        display: grid;
        gap: 14px;
        align-content: space-between;
      }
      .project-row-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }
      .relation-tag {
        color: var(--accent);
      }
      .status-pill {
        padding: 3px 9px;
        border: 1px solid var(--line);
        color: #a5b8a0;
        font-family: var(--mono);
        font-size: 0.625rem;
      }
      .project-row-body h3 {
        font-size: clamp(1.375rem, 2.5vw, 1.75rem);
        font-weight: 500;
        letter-spacing: -0.04em;
        line-height: 1.05;
      }
      .project-row-desc {
        color: var(--muted);
        font-size: 0.9375rem;
        line-height: 1.5;
      }
      .gmail-list {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .gmail-chip {
        padding: 4px 9px;
        border: 1px solid var(--line);
        background: var(--ground);
        color: var(--muted);
        font-family: var(--mono);
        font-size: 0.625rem;
      }
      .gmail-chip.is-self {
        border-color: var(--accent);
        color: var(--ink);
      }
      .project-row-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-top: 12px;
        border-top: 1px solid var(--line);
        color: var(--muted);
      }
      .view-project-cta {
        color: var(--ink);
        transition: color 0.2s;
      }
      .project-row-card:hover .view-project-cta {
        color: var(--accent);
      }

      .profile-submission {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 20px;
        padding: 22px 24px;
        border: 1px solid var(--line);
        background: var(--ground-2);
      }
      .profile-submission h3 {
        margin-bottom: 6px;
        font-size: 1.25rem;
      }
      .profile-submission p,
      .profile-empty {
        color: var(--muted);
      }
      .profile-empty {
        padding: 24px;
        border: 1px dashed var(--line);
      }

      @media (max-width: 820px) {
        .profile-meta-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .project-row-card {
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
  const session = getSession();
  if (!session) {
    window.__go("/signup");
    return;
  }

  document.getElementById("profile-avatar").textContent = session.name
    .split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
  document.getElementById("profile-name").textContent = session.name;
  document.getElementById("profile-email").textContent = session.email;
  document.getElementById("meta-cohort").textContent = session.cohort || "Not specified";
  document.getElementById("meta-track").textContent = session.track || "Not specified";

  const submissions = [...getPendingProjects(), ...getHostedProjects()]
    .filter((project) => project.submittedBy === session.email);
  document.getElementById("meta-count").textContent =
    `${submissions.length} Project${submissions.length === 1 ? "" : "s"}`;

  const list = document.getElementById("project-list");
  if (submissions.length === 0) {
    const empty = document.createElement("div");
    empty.className = "profile-empty";
    empty.textContent = "You have not submitted any projects yet.";
    list.appendChild(empty);
  } else {
    submissions.forEach((project) => {
      const card = document.createElement("article");
      card.className = "profile-submission";
      const details = document.createElement("div");
      const title = document.createElement("h3");
      title.textContent = project.title;
      const description = document.createElement("p");
      description.textContent = project.description;
      const status = document.createElement("span");
      status.className = "status-pill";
      status.textContent = project.status || "Pending Review";
      details.append(title, description);
      card.append(details, status);
      list.appendChild(card);
    });
  }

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

export default function Profile() {
  useEffect(() => runScript(initPage), []);
  return (
    <>
      <style>{css}</style>
      <Header logoHref="/projects">
      <span className="header-note mono">Student Account</span>
    </Header>
      <Button id="pull-ribbon" className="pull-ribbon" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="curtain-sidebar">
        <span className="pull-ribbon-icon">&darr;</span>
      </Button>
      <div id="curtain-backdrop" className="curtain-backdrop" aria-hidden="true" />
      <CurtainSidebar active="profile">
        <a href="/logout">Sign Out ↗</a>
      </CurtainSidebar>
      <main>
        <div className="profile-shell">
          <section className="profile-card">
            <div className="profile-top">
              <div className="profile-identity">
                <div id="profile-avatar" className="profile-avatar">PS</div>
                <div className="profile-name-block">
                  <span className="mono" style={{ color: "var(--accent)" }}>Signed-in Student</span>
                  <h1 id="profile-name">Student</h1>
                  <span id="profile-email" className="profile-email" />
                </div>
              </div>
              <a href="/logout" className="admin-edit-btn mono">Sign Out</a>
            </div>
            <div className="profile-meta-grid">
              <div className="meta-cell"><span className="mono">Cohort</span><span id="meta-cohort" /></div>
              <div className="meta-cell"><span className="mono">Track</span><span id="meta-track" /></div>
              <div className="meta-cell"><span className="mono">Account Type</span><span>Student</span></div>
              <div className="meta-cell"><span className="mono">Submissions</span><span id="meta-count">0 Projects</span></div>
            </div>
          </section>
          <section className="projects-section">
            <div className="section-head">
              <div><span className="eyebrow mono">Your Account</span><h2>My submissions</h2></div>
              <a href="/uploads" className="mono" style={{ color: "var(--accent)" }}>Upload a project &nearrow;</a>
            </div>
            <div id="project-list" className="project-list" />
          </section>
        </div>
      </main>
      <CustomCursor />
    </>
  );
}
