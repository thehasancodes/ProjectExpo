import { useEffect } from "react";
import Button from "../components/Button.jsx";
import CustomCursor from "../components/CustomCursor.jsx";
import Header from "../components/Header.jsx";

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
      html {
        scroll-behavior: smooth;
      }
      body {
        background: var(--ground);
        color: var(--ink);
        font-family: var(--display);
        font-size: 1.125rem;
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

      /* Header */
      header {
        position: fixed;
        inset: 0 0 auto;
        z-index: 30;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 24px clamp(20px, 5vw, 72px);
        background: linear-gradient(180deg, rgba(17, 18, 14, 0.72), transparent);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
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
      .back-link {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        color: var(--ink);
        padding: 8px 14px;
        border: 1px solid rgba(236, 235, 228, 0.2);
        background: rgba(17, 18, 14, 0.55);
        transition:
          border-color 0.2s,
          color 0.2s,
          transform 0.2s;
      }
      .back-link:hover {
        border-color: var(--accent);
        color: var(--accent);
        transform: translateX(-2px);
      }

      /* Ambient moving pages behind the centered video */
      .ambient-bg {
        position: fixed;
        inset: 0;
        z-index: 0;
        display: flex;
        align-items: center;
        overflow: hidden;
        pointer-events: none;
        filter: blur(14px) saturate(0.85) brightness(0.58);
        opacity: calc(1 - var(--scroll-progress, 0) * 0.92);
        transform: scale(1.04);
      }
      .ambient-track {
        display: flex;
        gap: 28px;
        padding-left: 28px;
        animation: ambient-drift 42s linear infinite;
      }
      .ambient-card {
        flex: 0 0 460px;
        aspect-ratio: 16 / 9;
        overflow: hidden;
        opacity: 0.65;
      }
      .ambient-card img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      @keyframes ambient-drift {
        0% {
          transform: translateX(0);
        }
        100% {
          transform: translateX(-50%);
        }
      }

      /* Video Cinema Stage (Blurred Surroundings) */
      .video-stage {
        position: relative;
        min-height: 100vh;
        padding: clamp(68px, 76px, 88px) clamp(20px, 5vw, 72px) 36px;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
        align-items: center;
        overflow: hidden;
      }
      .video-stage::after {
        content: "";
        position: fixed;
        inset: 0;
        z-index: 0;
        background: radial-gradient(
          circle at 50% 42%,
          rgba(17, 18, 14, calc(0.16 + var(--scroll-progress, 0) * 0.84)) 0%,
          rgba(17, 18, 14, calc(0.45 + var(--scroll-progress, 0) * 0.55)) 72%,
          rgba(17, 18, 14, calc(0.68 + var(--scroll-progress, 0) * 0.32)) 100%
        );
        pointer-events: none;
        transition: background 0.1s linear;
      }

      .stage-inner {
        position: relative;
        z-index: 2;
        width: min(920px, 100%);
        display: grid;
        gap: 18px;
      }

      /* Sharp Video Player */
      .player-shell {
        position: relative;
        width: 100%;
        max-height: 634px;
        aspect-ratio: 16 / 9;
        background: #080906;
        border: 1px solid rgba(236, 235, 228, 0.16);
        box-shadow: 0 36px 100px rgba(0, 0, 0, 0.72);
        overflow: hidden;
      }
      .player-shell img.player-poster {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        transition: transform 0.6s ease;
      }
      .player-shell.is-playing img.player-poster {
        transform: scale(1.015);
      }
      .player-center-btn {
        position: absolute;
        inset: 0;
        margin: auto;
        width: 76px;
        height: 76px;
        border-radius: 50%;
        background: rgba(17, 18, 14, 0.72);
        border: 1px solid rgba(236, 235, 228, 0.45);
        backdrop-filter: blur(10px);
        display: grid;
        place-items: center;
        transition:
          transform 0.25s,
          background-color 0.25s,
          border-color 0.25s,
          opacity 0.25s;
      }
      .player-center-btn:hover {
        transform: scale(1.08);
        background: var(--accent);
        border-color: var(--accent);
        color: var(--ground);
      }
      .player-shell.is-playing .player-center-btn {
        opacity: 0;
      }
      .player-shell.is-playing:hover .player-center-btn {
        opacity: 1;
      }

      .player-controls {
        position: absolute;
        inset: auto 0 0;
        padding: 28px 20px 16px;
        background: linear-gradient(180deg, transparent, rgba(8, 9, 6, 0.88));
        display: grid;
        gap: 10px;
      }
      .scrubber {
        width: 100%;
        height: 4px;
        background: rgba(236, 235, 228, 0.2);
        position: relative;
        cursor: pointer;
      }
      .scrubber-fill {
        height: 100%;
        width: 28%;
        background: var(--accent);
        position: relative;
        transition: width 0.2s linear;
      }
      .scrubber-fill::after {
        content: "";
        position: absolute;
        right: -5px;
        top: -3px;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: var(--ink);
      }
      .controls-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
      }
      .controls-left,
      .controls-right {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .ctrl-btn {
        color: var(--ink);
        display: inline-flex;
        align-items: center;
        gap: 6px;
        opacity: 0.85;
        transition:
          opacity 0.2s,
          color 0.2s;
      }
      .ctrl-btn:hover {
        opacity: 1;
        color: var(--accent);
      }
      .timecode {
        color: var(--muted);
        font-variant-numeric: tabular-nums;
      }

      /* Stage Footer / Title + Scroll Cue */
      .stage-caption {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 24px;
        flex-wrap: wrap;
      }
      .stage-title-group {
        display: grid;
        gap: 8px;
      }
      .stage-meta-line {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .stage-meta-line .accent-tag {
        color: var(--accent);
      }
      .stage-meta-line .index-tag {
        color: var(--muted);
      }
      .stage-caption h1 {
        font-size: clamp(2.125rem, 5vw, 4rem);
        font-weight: 600;
        letter-spacing: -0.055em;
        line-height: 0.94;
      }
      .scroll-cue {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        color: var(--muted);
        padding: 10px 0;
        transition: color 0.2s;
      }
      .scroll-cue:hover {
        color: var(--ink);
      }
      .scroll-cue span.arrow {
        display: inline-block;
        animation: bounce-down 1.8s infinite;
      }
      @keyframes bounce-down {
        0%,
        100% {
          transform: translateY(0);
        }
        50% {
          transform: translateY(4px);
        }
      }

      /* Below-the-fold Details Section */
      .details-section {
        position: relative;
        z-index: 2;
        background: rgba(17, 18, 14, calc(0.45 + var(--scroll-progress, 0) * 0.55));
        backdrop-filter: blur(24px);
        -webkit-backdrop-filter: blur(24px);
        border-top: 1px solid rgba(44, 45, 38, calc(0.4 + var(--scroll-progress, 0) * 0.6));
        padding: clamp(56px, 81px, 96px) clamp(20px, 5vw, 72px) 84px;
      }
      .details-container {
        width: min(1080px, 100%);
        margin: 0 auto;
        display: grid;
        gap: 64px;
      }

      /* Overview + Links Grid */
      .overview-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.65fr) minmax(280px, 1fr);
        gap: clamp(28px, 5vw, 64px);
        align-items: start;
      }
      .section-eyebrow {
        color: var(--accent);
        margin-bottom: 14px;
        display: block;
      }
      .description-block h2 {
        font-size: clamp(1.5rem, 2.8vw, 2.25rem);
        font-weight: 500;
        letter-spacing: -0.04em;
        line-height: 1.12;
        margin-bottom: 20px;
      }
      .description-copy {
        color: var(--muted);
        font-size: 1.0625rem;
        line-height: 1.65;
        display: grid;
        gap: 16px;
        max-width: 65ch;
      }
      .stack-list {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 24px;
      }
      .stack-pill {
        padding: 6px 12px;
        border: 1px solid var(--line);
        background: var(--ground-2);
        color: var(--ink);
        font-family: var(--mono);
        font-size: 0.6875rem;
        letter-spacing: 0.06em;
      }

      /* Links & Quick Facts Panel */
      .links-panel {
        background: var(--ground-2);
        border: 1px solid var(--line);
        padding: 24px;
        display: grid;
        gap: 18px;
      }
      .link-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 14px 16px;
        border: 1px solid var(--line);
        background: var(--ground);
        transition:
          border-color 0.2s,
          transform 0.2s;
      }
      .link-card:hover {
        border-color: var(--accent);
        transform: translateX(3px);
      }
      .link-card-left {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
      }
      .link-card-left svg {
        width: 18px;
        height: 18px;
        fill: currentColor;
        flex: none;
      }
      .link-card-text {
        display: grid;
        gap: 2px;
        min-width: 0;
      }
      .link-card-title {
        font-size: 0.9375rem;
        font-weight: 500;
      }
      .link-card-sub {
        color: var(--muted);
        font-family: var(--mono);
        font-size: 0.6875rem;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .live-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        color: #a5b8a0;
        font-family: var(--mono);
        font-size: 0.625rem;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }
      .live-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #a5b8a0;
      }
      .panel-meta {
        border-top: 1px solid var(--line);
        padding-top: 16px;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .panel-meta-item {
        display: grid;
        gap: 3px;
      }
      .panel-meta-item .mono {
        color: var(--muted);
        font-size: 0.625rem;
      }
      .panel-meta-item span:last-child {
        font-size: 0.875rem;
      }

      /* Team Section */
      .team-section {
        border-top: 1px solid var(--line);
        padding-top: 52px;
        display: grid;
        gap: 28px;
      }
      .team-header {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
      }
      .team-header h3 {
        font-size: clamp(1.625rem, 3vw, 2.375rem);
        font-weight: 500;
        letter-spacing: -0.04em;
      }
      .team-lead-card {
        background: var(--ground-2);
        border: 1px solid var(--line);
        padding: 24px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 24px;
        flex-wrap: wrap;
      }
      .member-identity {
        display: flex;
        align-items: center;
        gap: 18px;
      }
      .avatar-badge {
        width: 52px;
        height: 52px;
        display: grid;
        place-items: center;
        font-family: var(--mono);
        font-size: 0.9375rem;
        font-weight: 500;
        color: var(--ground);
        background: var(--accent);
        flex: none;
      }
      .member-info {
        display: grid;
        gap: 4px;
      }
      .member-name-row {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .member-name {
        font-size: 1.25rem;
        font-weight: 600;
        letter-spacing: -0.02em;
      }
      .lead-pill {
        padding: 3px 8px;
        background: rgba(255, 77, 46, 0.14);
        border: 1px solid var(--accent);
        color: var(--accent);
        font-family: var(--mono);
        font-size: 0.625rem;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }
      .member-role {
        color: var(--muted);
        font-size: 0.9375rem;
      }
      .member-links {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .member-gh {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 12px;
        border: 1px solid var(--line);
        color: var(--muted);
        transition:
          color 0.2s,
          border-color 0.2s;
      }
      .member-gh:hover {
        color: var(--ink);
        border-color: var(--ink);
      }
      .member-gh svg {
        width: 14px;
        height: 14px;
        fill: currentColor;
      }

      .members-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 18px;
      }
      .member-card {
        background: var(--ground-2);
        border: 1px solid var(--line);
        padding: 20px;
        display: grid;
        gap: 14px;
        align-content: space-between;
      }
      .member-card-top {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .avatar-badge.sm {
        width: 40px;
        height: 40px;
        font-size: 0.8125rem;
        background: var(--line);
        color: var(--ink);
      }
      .member-card h4 {
        font-size: 1.0625rem;
        font-weight: 500;
        letter-spacing: -0.02em;
      }
      .member-card .role-label {
        color: var(--accent);
        font-family: var(--mono);
        font-size: 0.625rem;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }
      .member-card p {
        color: var(--muted);
        font-size: 0.875rem;
        line-height: 1.5;
      }
      .member-card-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-top: 12px;
        border-top: 1px solid var(--line);
        color: var(--muted);
      }
      .member-card-footer a:hover {
        color: var(--ink);
      }

      /* Project Switcher Footer */
      .switcher-bar {
        border-top: 1px solid var(--line);
        padding-top: 40px;
        display: grid;
        gap: 16px;
      }
      .switcher-list {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }
      .switcher-btn {
        padding: 10px 16px;
        border: 1px solid var(--line);
        background: var(--ground-2);
        color: var(--muted);
        font-size: 0.875rem;
        transition:
          border-color 0.2s,
          color 0.2s;
      }
      .switcher-btn:hover {
        border-color: var(--ink);
        color: var(--ink);
      }
      .switcher-btn.active {
        border-color: var(--accent);
        color: var(--ink);
      }

      @media (max-width: 860px) {
        .overview-grid {
          grid-template-columns: minmax(0, 1fr);
        }
        .members-grid {
          grid-template-columns: 1fr;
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

      const projects = [
        {
          slug: "lead-management",
          title: "Lead Management",
          category: "Product walkthrough",
          poster: "https://lh3.googleusercontent.com/aida/ALJJyrDDVtB5mFLsRdPPH22uMq4pc-W_0v9rKSGHhni18Oo8DD03EqWUhIeT7cpYUvP-Aw-ykyCP7rX9FI6C6vm8-WYXmqmWxg0oJEID8dsUSzXDGUZYCn9otjjXFT9ZL0inUgnzobE6JYC3MaeBVzbMECr46Oh1GPux7wfXtKxa3zGQXJb92d2k5c7JIoNUQ_nBGHkXHG_pKAHuB0e2xiHxUm_kV7Wat324oe8y1y_ZAZeOA1cxTjGThlHEQdFKUDLafw",
          accent: "#ff4d2e",
          duration: "02:45",
          cohort: "Practice School ’26",
          headline: "A fast, keyboard-first CRM pipeline built for high-velocity sales teams.",
          description: [
            "Lead Management replaces bloated spreadsheet trackers with an instant kanban and table workspace designed around daily follow-ups. Teams can qualify inbound leads, assign owners, and log touchpoints without leaving the pipeline view.",
            "Built with optimistic UI updates, automated stage-aging alerts, and a clean audit log so nothing slips through the cracks between discovery and close.",
          ],
          stack: ["React", "TypeScript", "Node.js", "PostgreSQL", "Tailwind CSS"],
          github: "https://github.com/practice-school/lead-management",
          githubLabel: "practice-school/lead-management",
          liveUrl: "https://leadflow.practiceschool.dev",
          liveLabel: "leadflow.practiceschool.dev",
          isHosted: true,
          lead: {
            name: "Aarav Mehta",
            initials: "AM",
            role: "Team Lead · System Architecture & Pipeline Engine",
            github: "https://github.com/aaravmehta",
            handle: "@aaravmehta",
          },
          members: [
            {
              name: "Riya Nair",
              initials: "RN",
              role: "Frontend & Motion",
              detail: "Built the drag-and-drop kanban board, keyboard shortcuts, and optimistic state sync.",
              github: "https://github.com/riyanair",
              handle: "@riyanair",
            },
            {
              name: "Kabir Verma",
              initials: "KV",
              role: "Backend & API",
              detail: "Designed the PostgreSQL schema, webhook ingestion, and role-based access control.",
              github: "https://github.com/kabirverma",
              handle: "@kabirverma",
            },
            {
              name: "Sneha Iyer",
              initials: "SI",
              role: "Analytics & QA",
              detail: "Implemented conversion funnel charts, CSV import/export, and end-to-end test suites.",
              github: "https://github.com/snehaiyer",
              handle: "@snehaiyer",
            },
          ],
        },
        {
          slug: "skill-tracker",
          title: "Skill Tracker",
          category: "Product walkthrough",
          poster: "https://lh3.googleusercontent.com/aida/ALJJyrDb5fVKiA6Ql_RlryuhQdcBACoq7KYrNcZ3mrdoG-lBenxwuuc4k0g_xDu3fgi_Foii-iztf77L0woyU1ozG5eo-M9OZ6bLml0uDN8j9XJ9Y_ieRh2VlxQ6Qy1n79ODT0adddERcjb0mBhBIOBcTRqRM9PgWcPudrL9wq6HxJZGfh8NUt69kf_MDANYcuZp4lTzG0WOESeguda-RhmLAyAY0rk_mx7AhQEhYy_XTgy5wlBB994eah63KrUPzw",
          accent: "#dfbb7e",
          duration: "02:18",
          cohort: "Practice School ’26",
          headline: "Visualizing team competencies, learning arcs, and mentorship readiness.",
          description: [
            "Skill Tracker gives engineering and design cohorts a shared map of capabilities across frontend, systems, and craft. Mentors can spot skill gaps early and pair learners with targeted practice modules.",
            "Features interactive radar matrices, milestone verification, and weekly reflection logs tied directly to project deliverables.",
          ],
          stack: ["Next.js", "TypeScript", "Prisma", "D3.js", "PostgreSQL"],
          github: "https://github.com/practice-school/skill-tracker",
          githubLabel: "practice-school/skill-tracker",
          liveUrl: "https://skills.practiceschool.dev",
          liveLabel: "skills.practiceschool.dev",
          isHosted: true,
          lead: {
            name: "Diya Kulkarni",
            initials: "DK",
            role: "Team Lead · Product Design & Competency Graph",
            github: "https://github.com/diyakulkarni",
            handle: "@diyakulkarni",
          },
          members: [
            {
              name: "Rohan Das",
              initials: "RD",
              role: "Data Visualization",
              detail: "Crafted the custom D3 radar charts and cohort progression heatmaps.",
              github: "https://github.com/rohandas",
              handle: "@rohandas",
            },
            {
              name: "Ananya Sen",
              initials: "AS",
              role: "Full-Stack",
              detail: "Built mentor endorsement workflows, notifications, and Prisma data models.",
              github: "https://github.com/ananyasen",
              handle: "@ananyasen",
            },
            {
              name: "Vikram Joshi",
              initials: "VJ",
              role: "Auth & Infra",
              detail: "Set up SSO authentication, role permissions, and CI/CD preview deployments.",
              github: "https://github.com/vikramjoshi",
              handle: "@vikramjoshi",
            },
          ],
        },
        {
          slug: "skill-tracker-mobile-app",
          title: "Skill Tracker Mobile App",
          category: "Product walkthrough",
          poster: "https://lh3.googleusercontent.com/aida/ALJJyrAHUAfeD6UPNyhJG2v8adXLqphSVXD9rQYbxgmYSXjEouyPLemVFsXrh8w7MNxt8GYLVtFV4Ahfk7Zu3AUC4resQecYuQ4klvkvyqc3vgibdy10cZfVzA_NbwxzRceCHgAchc7ACdhe_btQn9zV3xzA3tOb1_w8DT2ZSW5AvJhyt7_WfyQP85La-mjfWopNDiLu4ru7YGSG9i5TmI_ebrgaKwoRSoVSYKudLw6xwogUU1FmC2ckQedauwtsE68AlfJyD-67",
          accent: "#91a7bb",
          duration: "01:54",
          cohort: "Practice School ’26",
          headline: "Daily practice streaks and quick skill check-ins in your pocket.",
          description: [
            "The companion mobile app brings Skill Tracker’s habit loop to iOS and Android. Learners log 60-second daily reflections, track practice streaks, and receive mentor feedback on the go.",
            "Designed for offline-first reliability with background sync and tactile gesture interactions.",
          ],
          stack: ["React Native", "Expo", "TypeScript", "SQLite", "REST API"],
          github: "https://github.com/practice-school/skill-tracker-mobile",
          githubLabel: "practice-school/skill-tracker-mobile",
          liveUrl: "https://expo.dev/@practice-school/skill-tracker",
          liveLabel: "expo.dev/@practice-school/skill-tracker",
          isHosted: true,
          lead: {
            name: "Nikhil Rao",
            initials: "NR",
            role: "Team Lead · Mobile Architecture & Offline Sync",
            github: "https://github.com/nikhilrao",
            handle: "@nikhilrao",
          },
          members: [
            {
              name: "Tara Pillai",
              initials: "TP",
              role: "Mobile UI & Gestures",
              detail: "Implemented animated streak rings, haptic feedback, and bottom-sheet check-ins.",
              github: "https://github.com/tarapillai",
              handle: "@tarapillai",
            },
            {
              name: "Devansh Gupta",
              initials: "DG",
              role: "Local Storage",
              detail: "Built SQLite offline queue and conflict-free background synchronization.",
              github: "https://github.com/devanshgupta",
              handle: "@devanshgupta",
            },
            {
              name: "Meera Krishnan",
              initials: "MK",
              role: "Notifications & QA",
              detail: "Configured Expo push notifications and cross-device regression testing.",
              github: "https://github.com/meerakrishnan",
              handle: "@meerakrishnan",
            },
          ],
        },
        {
          slug: "timegen",
          title: "Timegen",
          category: "Product walkthrough",
          poster: "https://lh3.googleusercontent.com/aida/ALJJyrDf4KZbsacOlsqP11pi3d81OC1RbVpFSVs2V-M50hgl3Z3cenv6MQYxnAzL7Bwi8LncFfd98Ud_vpj5vjwGjh9G0DgLd8ZZiCZCBd-U6jHAs3ecA9qRosdxlrDmgiLTtPC12k05G1eOjadhmCeK8bk9cxbqp_KTpXj3v3pqwE68De05LYRWN_64GbNeIkg-eiIOQsDXZCs8GUdz9SDV6XPJhBb6DpCurSc1yeYBq3TW0nqNr6WDEA",
          accent: "#a5b8a0",
          duration: "02:32",
          cohort: "Practice School ’26",
          headline: "Calm, constraint-aware schedule generation for deep work blocks.",
          description: [
            "Timegen turns a messy task backlog and calendar constraints into a realistic, balanced daily schedule. Instead of packing every hour, it protects focus blocks and automatically buffers transitions.",
            "Includes one-click re-planning when meetings shift and a monospace timeline view built for clarity.",
          ],
          stack: ["React", "TypeScript", "Python", "FastAPI", "OR-Tools"],
          github: "https://github.com/practice-school/timegen",
          githubLabel: "practice-school/timegen",
          liveUrl: "https://timegen.practiceschool.dev",
          liveLabel: "timegen.practiceschool.dev",
          isHosted: true,
          lead: {
            name: "Siddharth Menon",
            initials: "SM",
            role: "Team Lead · Scheduling Solver & FastAPI Backend",
            github: "https://github.com/siddharthmenon",
            handle: "@siddharthmenon",
          },
          members: [
            {
              name: "Ishita Roy",
              initials: "IR",
              role: "Timeline UI",
              detail: "Designed and built the interactive drag-to-resize time-blocking canvas.",
              github: "https://github.com/ishitaroy",
              handle: "@ishitaroy",
            },
            {
              name: "Arjun Kapoor",
              initials: "AK",
              role: "Calendar Sync",
              detail: "Integrated two-way Google Calendar OAuth sync and conflict detection.",
              github: "https://github.com/arjunkapoor",
              handle: "@arjunkapoor",
            },
            {
              name: "Neha Bhat",
              initials: "NB",
              role: "Constraint Engine",
              detail: "Tuned priority weighting and energy-level heuristics in the Python solver.",
              github: "https://github.com/nehabhat",
              handle: "@nehabhat",
            },
          ],
        },
        {
          slug: "ai-counsellor",
          title: "AI Counsellor",
          category: "Product walkthrough",
          poster: "https://lh3.googleusercontent.com/aida/ALJJyrBJYuDhCqfhMxLMal0rB_Nfs7LK7Z9NH0EGUX4MCKd3GpqPnWfPCv8VLUXCd0b64XTh_HpUINdnet-vu7pKna9uWEKYj6BFK8Y9HLBfU2ug_nIQ5Ij9r5h6jKSuIQ7JJAvJFrJeV-Gt1ZO0_9UQUZsws8TCI1ORWxELtiV3WtRUvv1lphtXaD7D2DIjFhZ532oh6yYZiuOTsFUDHPBOVOU7mSUGGO8UI3KSY6nXsXA1XDElqCytzw8Vts-KTy4",
          accent: "#b7a6d9",
          duration: "03:04",
          cohort: "Practice School ’26",
          headline: "Structured career and academic guidance backed by real curriculum data.",
          description: [
            "AI Counsellor helps students navigate course selections, project tracks, and career pathways through grounded, conversational sessions. Rather than generic chat, it outputs structured roadmaps and actionable next steps.",
            "Powered by retrieval over verified institutional handbooks, prerequisite graphs, and alumni outcome data.",
          ],
          stack: ["Next.js", "TypeScript", "Python", "pgvector", "Tailwind CSS"],
          github: "https://github.com/practice-school/ai-counsellor",
          githubLabel: "practice-school/ai-counsellor",
          liveUrl: "https://counsellor.practiceschool.dev",
          liveLabel: "counsellor.practiceschool.dev",
          isHosted: true,
          lead: {
            name: "Karan Malhotra",
            initials: "KM",
            role: "Team Lead · RAG Pipeline & Evaluation",
            github: "https://github.com/karanmalhotra",
            handle: "@karanmalhotra",
          },
          members: [
            {
              name: "Pooja Sharma",
              initials: "PS",
              role: "Conversational UI",
              detail: "Built streaming response cards, citation drawers, and pathway previews.",
              github: "https://github.com/poojasharma",
              handle: "@poojasharma",
            },
            {
              name: "Aditya Jain",
              initials: "AJ",
              role: "Vector Indexing",
              detail: "Implemented pgvector embeddings, chunking, and prerequisite graph queries.",
              github: "https://github.com/adityajain",
              handle: "@adityajain",
            },
            {
              name: "Zoya Khan",
              initials: "ZK",
              role: "Safety & Guardrails",
              detail: "Added citation verification, hallucination checks, and feedback telemetry.",
              github: "https://github.com/zoyakhan",
              handle: "@zoyakhan",
            },
          ],
        },
      ];

      const ghSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .7a11.3 11.3 0 0 0-3.57 22.02c.57.1.78-.25.78-.55v-2.16c-3.18.69-3.85-1.34-3.85-1.34-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.68 1.25 3.33.96.1-.74.4-1.25.73-1.54-2.54-.29-5.21-1.27-5.21-5.66 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.45.11-3.03 0 0 .96-.31 3.12 1.17a10.8 10.8 0 0 1 5.68 0c2.16-1.48 3.12-1.17 3.12-1.17.62 1.58.23 2.74.11 3.03.73.8 1.18 1.82 1.18 3.07 0 4.4-2.67 5.36-5.22 5.65.41.36.78 1.07.78 2.16v3.2c0 .3.2.66.79.55A11.3 11.3 0 0 0 12 .7Z"/></svg>`;

      let activeIndex = 0;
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
        activeIndex = index;
        const p = projects[index];
        document.documentElement.style.setProperty("--accent", p.accent);

        const stage = document.getElementById("video-stage");
        stage.style.setProperty("--backdrop", `url(${p.poster})`);

        const poster = document.getElementById("player-poster");
        poster.src = p.poster;
        poster.alt = `${p.title} walkthrough`;

        document.getElementById("project-index").textContent =
          `${String(index + 1).padStart(2, "0")} / ${String(projects.length).padStart(2, "0")}`;
        document.getElementById("project-category").textContent = p.category;
        document.getElementById("project-title").textContent = p.title;
        document.getElementById("project-headline").textContent = p.headline;

        const descEl = document.getElementById("project-description");
        descEl.innerHTML = p.description.map((para) => `<p>${para}</p>`).join("");

        const stackEl = document.getElementById("project-stack");
        stackEl.innerHTML = p.stack
          .map((tech) => `<span class="stack-pill">${tech}</span>`)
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
          <div class="member-identity">
            <div class="avatar-badge">${p.lead.initials}</div>
            <div class="member-info">
              <div class="member-name-row">
                <span class="member-name">${p.lead.name}</span>
                <span class="lead-pill">Team Lead</span>
              </div>
              <span class="member-role">${p.lead.role}</span>
            </div>
          </div>
          <div class="member-links">
            <a class="member-gh mono" href="${p.lead.github}" target="_blank" rel="noreferrer">
              ${ghSvg}
              <span>${p.lead.handle}</span>
            </a>
          </div>
        `;

        // Team Members
        document.getElementById("members-grid").innerHTML = p.members
          .map(
            (m) => `
          <article class="member-card">
            <div style="display: grid; gap: 12px;">
              <div class="member-card-top">
                <div class="avatar-badge sm">${m.initials}</div>
                <div>
                  <h4>${m.name}</h4>
                  <span class="role-label">${m.role}</span>
                </div>
              </div>
              <p>${m.detail}</p>
            </div>
            <div class="member-card-footer mono">
              <a href="${m.github}" target="_blank" rel="noreferrer">${m.handle} ↗</a>
            </div>
          </article>
        `,
          )
          .join("");

        // Switcher
        document.getElementById("switcher-list").innerHTML = projects
          .map(
            (item, idx) => `
          <button class="switcher-btn ${idx === index ? "active" : ""}" data-idx="${idx}">
            0${idx + 1} · ${item.title}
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
      const playerShell = document.getElementById("player-shell");
      const centerBtn = document.getElementById("player-center-btn");
      const playToggle = document.getElementById("play-toggle");
      const playIconPath = document.getElementById("play-icon-path");
      const scrubber = document.getElementById("scrubber");
      const scrubberFill = document.getElementById("scrubber-fill");
      const muteToggle = document.getElementById("mute-toggle");

      function setPlaying(next) {
        isPlaying = next;
        playerShell.classList.toggle("is-playing", isPlaying);
        playToggle.textContent = isPlaying ? "Pause" : "Play";
        playIconPath.setAttribute(
          "d",
          isPlaying ? "M6 5h4v14H6zm8 0h4v14h-4z" : "M8 5v14l11-7z",
        );
        clearInterval(playInterval);
        if (isPlaying) {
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
        muteToggle.textContent = isMuted ? "Sound Off" : "Sound On";
      });
      scrubber.addEventListener("click", (e) => {
        const rect = scrubber.getBoundingClientRect();
        progressPct = Math.max(
          0,
          Math.min(100, ((e.clientX - rect.left) / rect.width) * 100),
        );
        scrubberFill.style.width = `${progressPct}%`;
      });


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
      if (ambientTrack) {
        [...projects, ...projects].forEach((item) => {
          const card = document.createElement("div");
          card.className = "ambient-card";
          card.innerHTML = `<img src="${item.poster}" alt="" />`;
          ambientTrack.appendChild(card);
        });
      }

      const slug = getInitialSlug();
      const foundIdx = projects.findIndex((p) => p.slug === slug);
      renderProject(foundIdx >= 0 ? foundIdx : 0);
    
}

export default function ProjectDetail() {
  useEffect(() => runScript(initPage), []);
  return (
    <>
      <style>{css}</style>
<><Header logoHref="/projects">
      <a href="/projects" className="back-link mono">
        &larr; Back to Projects
      </a>
    </Header>

    <main>
      <div className="ambient-bg" aria-hidden="true">
        <div id="ambient-track" className="ambient-track" />
      </div>
      <section id="video-stage" className="video-stage">
        <div className="stage-inner">
          <div id="player-shell" className="player-shell">
            <img id="player-poster" className="player-poster" src="https://lh3.googleusercontent.com/aida/ALJJyrDDVtB5mFLsRdPPH22uMq4pc-W_0v9rKSGHhni18Oo8DD03EqWUhIeT7cpYUvP-Aw-ykyCP7rX9FI6C6vm8-WYXmqmWxg0oJEID8dsUSzXDGUZYCn9otjjXFT9ZL0inUgnzobE6JYC3MaeBVzbMECr46Oh1GPux7wfXtKxa3zGQXJb92d2k5c7JIoNUQ_nBGHkXHG_pKAHuB0e2xiHxUm_kV7Wat324oe8y1y_ZAZeOA1cxTjGThlHEQdFKUDLafw" alt="Lead Management walkthrough" />
            <Button id="player-center-btn" className="player-center-btn" aria-label="Play or pause walkthrough">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path id="play-icon-path" d="M8 5v14l11-7z" />
              </svg>
            </Button>
            <div className="player-controls">
              <div id="scrubber" className="scrubber" role="slider" aria-label="Video progress">
                <div id="scrubber-fill" className="scrubber-fill" />
              </div>
              <div className="controls-row">
                <div className="controls-left">
                  <Button id="play-toggle" className="ctrl-btn mono">Play</Button>
                  <span id="timecode" className="timecode mono">00:48 / 02:45</span>
                </div>
                <div className="controls-right">
                  <Button id="mute-toggle" className="ctrl-btn mono">Sound Off</Button>
                </div>
              </div>
            </div>
          </div>

          <div className="stage-caption">
            <div className="stage-title-group">
              <div className="stage-meta-line">
                <span id="project-index" className="mono index-tag">01 / 05</span>
                <span id="project-category" className="mono accent-tag">Product walkthrough</span>
              </div>
              <h1 id="project-title">Lead Management</h1>
            </div>
            <a href="#project-details" className="scroll-cue mono">
              Scroll for project details <span className="arrow">&darr;</span>
            </a>
          </div>
        </div>
      </section>

      <section id="project-details" className="details-section">
        <div className="details-container">
          <div className="overview-grid">
            <div className="description-block">
              <span className="section-eyebrow mono">Project Description</span>
              <h2 id="project-headline" />
              <div id="project-description" className="description-copy" />
              <div id="project-stack" className="stack-list" />
            </div>

            <aside className="links-panel">
              <span className="mono" style={{ color: "var(--muted)" }}>Repository &amp; Deployment</span>

              <a id="github-repo-link" className="link-card" href="#" target="_blank" rel="noreferrer">
                <div className="link-card-left">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 .7a11.3 11.3 0 0 0-3.57 22.02c.57.1.78-.25.78-.55v-2.16c-3.18.69-3.85-1.34-3.85-1.34-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.68 1.25 3.33.96.1-.74.4-1.25.73-1.54-2.54-.29-5.21-1.27-5.21-5.66 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.45.11-3.03 0 0 .96-.31 3.12 1.17a10.8 10.8 0 0 1 5.68 0c2.16-1.48 3.12-1.17 3.12-1.17.62 1.58.23 2.74.11 3.03.73.8 1.18 1.82 1.18 3.07 0 4.4-2.67 5.36-5.22 5.65.41.36.78 1.07.78 2.16v3.2c0 .3.2.66.79.55A11.3 11.3 0 0 0 12 .7Z" />
                  </svg>
                  <div className="link-card-text">
                    <span className="link-card-title">GitHub Repository</span>
                    <span id="github-repo-text" className="link-card-sub" />
                  </div>
                </div>
                <span className="mono">&nearrow;</span>
              </a>

              <a id="live-site-link" className="link-card" href="#" target="_blank" rel="noreferrer">
                <div className="link-card-left">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8ZM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96ZM4.26 14a8.26 8.26 0 0 1 0-4h3.38a16.52 16.52 0 0 0-.14 2 16.52 16.52 0 0 0 .14 2Zm.82 2h2.95a15.65 15.65 0 0 0 1.38 3.56A8.03 8.03 0 0 1 5.08 16Zm2.95-8H5.08a8.03 8.03 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.03 8ZM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96ZM14.34 14H9.66a14.7 14.7 0 0 1-.16-2 14.7 14.7 0 0 1 .16-2h4.68a14.7 14.7 0 0 1 .16 2 14.7 14.7 0 0 1-.16 2Zm.25 5.56A15.65 15.65 0 0 0 15.97 16h2.95a8.03 8.03 0 0 1-4.33 3.56ZM16.36 14c.09-.66.14-1.33.14-2s-.05-1.34-.14-2h3.38a8.26 8.26 0 0 1 0 4Z" />
                  </svg>
                  <div className="link-card-text">
                    <span className="link-card-title">Hosted Website</span>
                    <span id="live-site-text" className="link-card-sub" />
                  </div>
                </div>
                <span id="live-badge" className="live-badge">
                  <span className="live-dot" />
                  Live
                </span>
              </a>

              <div className="panel-meta">
                <div className="panel-meta-item">
                  <span className="mono">Cohort</span>
                  <span id="meta-cohort">Practice School &rsquo;26</span>
                </div>
                <div className="panel-meta-item">
                  <span className="mono">Duration</span>
                  <span id="meta-duration">02:45</span>
                </div>
              </div>
            </aside>
          </div>

          <div className="team-section">
            <div className="team-header">
              <div>
                <span className="section-eyebrow mono">Team &amp; Contributors</span>
                <h3>Built by</h3>
              </div>
              <span id="team-size-label" className="mono" style={{ color: "var(--muted)" }}>4 Members</span>
            </div>

            <div id="team-lead-card" className="team-lead-card" />
            <div id="members-grid" className="members-grid" />
          </div>

          <div className="switcher-bar">
            <span className="mono" style={{ color: "var(--muted)" }}>Switch Project Walkthrough</span>
            <div id="switcher-list" className="switcher-list" />
          </div>
        </div>
      </section>
    </main>

    <CustomCursor interactive={'a,button,[role="button"],[role="slider"]'} /></>
    </>
  );
}
