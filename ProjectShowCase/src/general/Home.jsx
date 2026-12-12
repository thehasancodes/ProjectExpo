import { useEffect } from "react";
import Button from "../components/Button.jsx";
import CustomCursor from "../components/CustomCursor.jsx";
import Header from "../components/Header.jsx";
import Modal from "../components/Modal.jsx";
import { CurtainSidebar } from "../components/Sidebar.jsx";
import { getSession } from "../services/authService.js";
import { getHostedProjects, getProjectFileUrl } from "../services/projectService.js";

const CURSOR_LABELS = [
  { selector: ".video-card", text: "View" },
  { selector: ".carousel-viewport", text: "Drag" },
];

const css = String.raw`@import url("https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,300;12..96,400;12..96,600;12..96,800&family=IBM+Plex+Mono:wght@400;500&display=swap");

      :root .projects-heading h1 {
        letter-spacing: -0.045em;
      }
      .projects-heading:after,
      .video-frame:before,
      .logo:after {
        display: none !important;
      }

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
      .cur-ring span {
        font-family: var(--mono);
        font-size: 0.625rem;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--ground);
        opacity: 0;
        transition: opacity 0.2s;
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
      .cur-ring.is-label {
        width: 76px;
        height: 76px;
        margin: -38px 0 0 -38px;
        border-color: var(--accent);
        background-color: var(--accent);
      }
      .cur-ring.is-label span {
        opacity: 1;
      }
      .cur-ring.is-down {
        width: 28px;
        height: 28px;
        margin: -14px 0 0 -14px;
      }
      .cur-ring.is-label.is-down {
        width: 64px;
        height: 64px;
        margin: -32px 0 0 -32px;
      }
      html.cur-hide-native,
      html.cur-hide-native * {
        cursor: none !important;
      }

      .projects-heading-row {
        display: flex;
        align-items: baseline;
        gap: clamp(12px, 2.4vw, 36px);
      }
      .project-countdown {
        flex: none;
        transform: translateY(-0.04em);
      }
      .countdown-stack {
        position: relative;
        width: clamp(76px, 9vw, 108px);
        height: clamp(98px, 11vw, 132px);
        perspective: 1200px;
        transform: rotate(-4deg);
        transform-origin: 14px -1px;
      }
      .countdown-sheet {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 5px;
        overflow: hidden;
        border: 1px solid rgba(255, 255, 255, 0.62);
        background: rgba(255, 255, 255, 0.85);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.16);
        color: #24251f;
        transform-origin: top center;
      }
      .countdown-sheet--back {
        inset: 5px -5px -5px 5px;
        background: rgba(255, 255, 255, 0.38);
        box-shadow: 0 7px 22px rgba(0, 0, 0, 0.12);
      }
      .countdown-sheet--under {
        inset: 2px -2px -2px 2px;
        background: rgba(255, 255, 255, 0.58);
      }
      .countdown-sheet--current {
        z-index: 1;
      }
      .countdown-sheet--departing {
        z-index: 2;
        backface-visibility: hidden;
        transform-style: preserve-3d;
        will-change: transform, opacity;
        animation: page-flip-down 1.4s linear both;
      }
      .countdown-curl-strips {
        position: absolute;
        z-index: 1;
        inset: 0;
        pointer-events: none;
        overflow: visible;
        transform-style: preserve-3d;
      }
      .countdown-curl-strip {
        position: absolute;
        left: 0;
        top: var(--strip-top);
        width: 100%;
        height: var(--strip-height);
        background: linear-gradient(
          180deg,
          rgba(255, 255, 255, 0.32),
          rgba(255, 255, 255, 0.02) 40%,
          rgba(28, 29, 25, var(--strip-shade))
        );
        opacity: 0;
        transform-origin: top center;
        backface-visibility: hidden;
        will-change: transform, opacity, filter;
        animation: curl-strip 1.4s linear var(--strip-delay) both;
      }
      .countdown-sheet--departing > .countdown-number,
      .countdown-sheet--departing > .countdown-label {
        position: relative;
        z-index: 2;
      }
      .countdown-stack.is-settled .countdown-sheet--current {
        background: #f1f0e9;
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
        border-color: rgba(255, 255, 255, 0.9);
        box-shadow: 0 14px 32px rgba(0, 0, 0, 0.24);
      }
      .countdown-holder {
        position: absolute;
        z-index: 5;
        top: -7px;
        left: 8px;
        width: 12px;
        height: 12px;
        border: 2px solid rgba(255, 255, 255, 0.82);
        border-radius: 50%;
        background: var(--accent);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
      }
      .countdown-number {
        font-family: var(--display);
        font-size: clamp(2.125rem, 4.2vw, 3.125rem);
        font-weight: 800;
        line-height: 1;
        font-variant-numeric: tabular-nums;
        letter-spacing: -0.07em;
      }
      .countdown-label {
        font-family: var(--mono);
        font-size: 0.5rem;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: #77776f;
      }
      @keyframes page-flip-down {
        0% {
          opacity: 1;
          transform: perspective(1200px) rotateX(0) translate3d(0, 0, 0) rotateZ(0);
        }
        35% {
          transform: perspective(1200px) rotateX(42deg)
            translate3d(var(--flip-drift), 12px, 0) rotateZ(1deg);
        }
        70% {
          opacity: 0.8;
          transform: perspective(1200px) rotateX(125deg)
            translate3d(var(--flip-drift), 58px, 0) rotateZ(0);
        }
        100% {
          opacity: 0;
          transform: perspective(1200px) rotateX(180deg)
            translate3d(var(--flip-drift), 120px, 0) rotateZ(-1deg);
        }
      }
      @keyframes curl-strip {
        0% {
          opacity: 0;
          transform: rotateX(0) skewX(0);
          filter: brightness(1);
        }
        32% {
          opacity: 0.85;
          transform: rotateX(var(--strip-bend)) skewX(0.6deg);
          filter: brightness(0.72);
        }
        68% {
          opacity: 0.58;
          transform: rotateX(var(--strip-bend-end)) skewX(-0.6deg);
          filter: brightness(0.9);
        }
        100% {
          opacity: 0;
          transform: rotateX(var(--strip-bend-end)) skewX(0);
          filter: brightness(1.08);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .countdown-sheet--departing,
        .countdown-curl-strip {
          animation-duration: 1ms;
          animation-delay: 0ms;
        }
      }

      .github-link {
        grid-column: 1/-1;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        width: max-content;
        color: var(--muted);
        font-size: 0.6875rem;
        transition:
          color 0.2s,
          transform 0.2s;
      }
      .github-link svg {
        width: 15px;
        height: 15px;
        fill: currentColor;
      }
      .github-link:hover {
        color: var(--ink);
        transform: translateX(3px);
      }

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
        line-height: 1.45;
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

      header {
        position: fixed;
        inset: 0 0 auto;
        z-index: 20;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 24px clamp(20px, 5vw, 72px);
      }
      header::before {
        content: "";
        position: absolute;
        inset: 0 0 auto;
        height: 132px;
        z-index: -1;
        pointer-events: none;
        background: linear-gradient(
          180deg,
          rgba(17, 18, 14, calc(var(--page-scroll, 0) * 0.92)) 0%,
          rgba(17, 18, 14, calc(var(--page-scroll, 0) * 0.56)) 52%,
          rgba(17, 18, 14, 0) 100%
        );
        backdrop-filter: blur(calc(var(--page-scroll, 0) * 18px));
        -webkit-backdrop-filter: blur(calc(var(--page-scroll, 0) * 18px));
        -webkit-mask-image: linear-gradient(to bottom, #000 45%, transparent 100%);
        mask-image: linear-gradient(to bottom, #000 45%, transparent 100%);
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
      .header-actions {
        display: flex;
        align-items: center;
        gap: 18px;
        margin-right: 56px;
      }
      .header-note {
        color: var(--muted);
      }
      .header-auth-btn {
        padding: 8px 14px;
        border: 1px solid var(--line);
        background: rgba(26, 27, 22, 0.72);
        color: var(--ink);
        transition:
          border-color 0.2s,
          color 0.2s,
          background-color 0.2s;
      }
      .header-auth-btn:hover {
        border-color: var(--accent);
        color: var(--accent);
      }

      /* Top-Right Pull Ribbon & Curtain Sidebar */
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
        gap: 4px;
        clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 10px), 0 100%);
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.38);
        transition:
          height 0.42s cubic-bezier(0.34, 1.56, 0.64, 1),
          background-color 0.25s ease,
          transform 0.25s ease;
      }
      .pull-ribbon::before {
        content: "";
        position: absolute;
        top: 0;
        left: 50%;
        width: 1px;
        height: 18px;
        transform: translateX(-50%);
        background: rgba(17, 18, 14, 0.28);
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
        font-weight: 500;
        line-height: 1;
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
        -webkit-backdrop-filter: blur(4px);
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
        transform-origin: top center;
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
        transition:
          border-color 0.2s,
          background-color 0.2s,
          transform 0.2s;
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
        font-size: 1.625rem;
        font-weight: 500;
        letter-spacing: -0.04em;
      }
      .curtain-footer {
        padding-top: 16px;
        border-top: 1px solid var(--line);
        display: flex;
        align-items: center;
        justify-content: space-between;
        color: var(--muted);
      }
      main {
        min-height: 100vh;
      }
      .projects-page {
        min-height: 100vh;
        padding: clamp(105px, 122px, 140px) 0 36px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        overflow: hidden;
      }
      .projects-heading {
        padding: 0 clamp(20px, 5vw, 72px);
        position: relative;
        z-index: 2;
      }
      .projects-heading .mono {
        color: var(--accent);
      }
      .projects-heading h1 {
        font-size: clamp(3.75rem, 12vw, 11.25rem);
        line-height: 0.82;
        letter-spacing: -0.09em;
        font-weight: 600;
        margin: 20px 0 18px;
      }
      .projects-heading h1 span {
        color: var(--accent);
      }
      .projects-heading p {
        font-size: clamp(1.0625rem, 1.6vw, 1.4375rem);
        color: var(--muted);
        letter-spacing: -0.03em;
      }
      .carousel-viewport {
        width: 100%;
        overflow: hidden;
        margin: clamp(42px, 61px, 68px) 0 24px;
      }
      .video-track {
        --card-width: min(61vw, 650px);
        display: flex;
        align-items: flex-start;
        gap: 18px;
        transition: transform 0.8s cubic-bezier(0.22, 0.61, 0.36, 1);
        transform: translateX(
          calc(
            50% - (var(--position) * (var(--card-width) + 18px)) - var(--card-width) /
              2
          )
        );
        padding-left: 18px;
      }
      .video-track.is-empty {
        min-height: 280px;
        justify-content: center;
        align-items: center;
        padding: 28px;
        transform: none;
      }
      .showcase-empty {
        width: min(520px, 100%);
        padding: 42px;
        border: 1px solid var(--line);
        background: var(--ground-2);
        text-align: center;
      }
      .showcase-empty .mono {
        color: var(--accent);
      }
      .showcase-empty h2 {
        margin: 14px 0 8px;
        font-size: clamp(1.5rem, 4vw, 2.375rem);
        letter-spacing: -0.05em;
      }
      .showcase-empty p {
        color: var(--muted);
      }
      .carousel-controls.is-empty {
        display: none;
      }
      .video-card {
        flex: 0 0 var(--card-width);
        text-align: left;
        opacity: 0.34;
        transform: scale(0.82);
        transform-origin: center top;
        transition:
          opacity 0.6s,
          transform 0.6s;
      }
      .video-card.active {
        opacity: 1;
        transform: scale(1);
      }
      .video-frame {
        position: relative;
        aspect-ratio: 16/9;
        background: linear-gradient(135deg, #25261f, var(--accent));
        overflow: hidden;
        box-shadow: 0 16px 70px rgba(0, 0, 0, 0.28);
      }
      .video-frame:after {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(
          135deg,
          rgba(255, 255, 255, 0.08),
          transparent 50%,
          rgba(0, 0, 0, 0.35)
        );
        pointer-events: none;
      }
      .video-frame video,
      .video-frame img.video-poster {
        width: 100%;
        height: 100%;
        display: block;
        object-fit: cover;
        filter: saturate(0.72) contrast(1.05);
        transition:
          filter 0.45s,
          transform 0.7s;
      }
      .video-card:hover .video-frame video,
      .video-card.active .video-frame video,
      .video-card:hover .video-frame img.video-poster,
      .video-card.active .video-frame img.video-poster {
        filter: saturate(0.95) contrast(1.08);
        transform: scale(1.025);
      }
      .play-mark {
        position: absolute;
        right: 20px;
        bottom: 18px;
        width: 48px;
        height: 48px;
        display: grid;
        place-items: center;
        border: 1px solid rgba(255, 255, 255, 0.55);
        border-radius: 50%;
        font-size: 1.375rem;
        z-index: 1;
        transition: 0.25s;
      }
      .video-card:hover .play-mark {
        background: var(--ink);
        color: var(--ground);
        transform: rotate(45deg);
      }
      .video-meta {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        padding-top: 15px;
      }
      .video-meta .mono:last-of-type {
        text-align: right;
        color: var(--accent);
      }
      .video-meta h2 {
        grid-column: 1/-1;
        font-size: clamp(1.75rem, 3.5vw, 3.25rem);
        font-weight: 500;
        letter-spacing: -0.06em;
        line-height: 0.95;
      }
      .carousel-controls {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 clamp(20px, 5vw, 72px);
        color: var(--muted);
      }
      .dots {
        display: flex;
        gap: 7px;
        align-items: center;
      }
      .dots button {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--line);
        transition: 0.25s;
      }
      .dots button.selected {
        width: 28px;
        border-radius: 10px;
        background: var(--accent);
      }

      body.modal-open {
        overflow: hidden;
      }
      body.modal-open header,
      body.modal-open main > .projects-page > *:not(.video-modal) {
        filter: blur(10px) brightness(0.72);
        transform: scale(0.99);
        transition:
          filter 0.4s ease,
          transform 0.4s ease;
      }
      .video-modal {
        position: fixed;
        inset: 0;
        z-index: 50;
        overflow-y: auto;
        overflow-x: hidden;
        padding: clamp(16px, 30px, 32px) clamp(18px, 5vw, 72px) 84px;
        background: rgba(17, 18, 14, calc(0.14 + var(--modal-scroll, 0) * 0.86));
        backdrop-filter: blur(calc(8px + var(--modal-scroll, 0) * 14px));
        -webkit-backdrop-filter: blur(calc(8px + var(--modal-scroll, 0) * 14px));
      }
      .video-modal[hidden] {
        display: none !important;
      }
      .modal-stage {
        min-height: calc(1024px - clamp(32px, 61px, 64px));
        display: grid;
        place-items: start center;
        padding-top: clamp(8px, 20px, 20px);
      }
      .modal-video-shell {
        position: relative;
        z-index: 1;
        width: min(940px, 100%);
        display: grid;
        gap: 14px;
        animation: modal-pop-up 0.36s cubic-bezier(0.22, 0.61, 0.36, 1) both;
      }
      @keyframes modal-pop-up {
        from {
          opacity: 0;
          transform: translateY(24px) scale(0.95);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }
      .modal-video-shell > img.modal-poster,
      .modal-video-shell > video.modal-poster {
        width: 100%;
        max-height: 614px;
        aspect-ratio: 16/9;
        object-fit: cover;
        background: #080906;
        border: 1px solid rgba(236, 235, 228, 0.16);
        box-shadow: 0 36px 100px rgba(0, 0, 0, 0.7);
      }
      .modal-close {
        justify-self: end;
        color: var(--ink);
        padding: 8px 0;
      }
      .modal-close:hover {
        color: var(--accent);
      }
      .modal-caption-row {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 18px;
        flex-wrap: wrap;
      }
      .modal-caption {
        display: flex;
        align-items: baseline;
        gap: 18px;
        flex-wrap: wrap;
      }
      .modal-caption .mono {
        color: var(--accent);
      }
      .modal-caption h2 {
        font-size: clamp(1.75rem, 4vw, 3.375rem);
        font-weight: 500;
        letter-spacing: -0.06em;
      }
      .modal-caption h2:after {
        content: " / now playing";
        font-family: var(--mono);
        font-size: 0.6875rem;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--muted);
        vertical-align: middle;
        margin-left: 14px;
      }
      .modal-scroll-cue {
        color: var(--muted);
      }
      .modal-details {
        width: min(980px, 100%);
        margin: 48px auto 0;
        padding-top: 48px;
        border-top: 1px solid rgba(44, 45, 38, calc(0.25 + var(--modal-scroll, 0) * 0.75));
        opacity: calc(0.15 + var(--modal-scroll, 0) * 0.85);
        transform: translateY(calc((1 - var(--modal-scroll, 0)) * 28px));
        display: grid;
        gap: 48px;
      }
      .modal-overview-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.55fr) minmax(260px, 1fr);
        gap: clamp(24px, 4vw, 52px);
        align-items: start;
      }
      .modal-desc-block h3 {
        font-size: clamp(1.375rem, 2.5vw, 2rem);
        font-weight: 500;
        letter-spacing: -0.04em;
        line-height: 1.15;
        margin: 10px 0 16px;
      }
      .modal-desc-copy {
        color: var(--muted);
        font-size: 1rem;
        line-height: 1.65;
        display: grid;
        gap: 12px;
      }
      .modal-stack {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 18px;
      }
      .modal-pill {
        padding: 5px 11px;
        border: 1px solid var(--line);
        background: var(--ground-2);
        font-family: var(--mono);
        font-size: 0.6875rem;
      }
      .modal-links-panel {
        background: var(--ground-2);
        border: 1px solid var(--line);
        padding: 20px;
        display: grid;
        gap: 14px;
      }
      .modal-link-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 12px 14px;
        border: 1px solid var(--line);
        background: var(--ground);
        transition: border-color 0.2s, transform 0.2s;
      }
      .modal-link-card:hover {
        border-color: var(--accent);
        transform: translateX(3px);
      }
      .modal-link-title {
        display: block;
        font-size: 0.875rem;
        font-weight: 500;
      }
      .modal-link-sub {
        display: block;
        font-family: var(--mono);
        font-size: 0.625rem;
        color: var(--muted);
      }
      .modal-team-section {
        border-top: 1px solid var(--line);
        padding-top: 40px;
        display: grid;
        gap: 20px;
      }
      .modal-lead-card {
        background: var(--ground-2);
        border: 1px solid var(--line);
        padding: 20px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 18px;
        flex-wrap: wrap;
      }
      .modal-lead-left {
        display: flex;
        align-items: center;
        gap: 16px;
      }
      .modal-avatar {
        width: 46px;
        height: 46px;
        display: grid;
        place-items: center;
        font-family: var(--mono);
        font-size: 0.875rem;
        background: var(--accent);
        color: var(--ground);
        flex: none;
      }
      .modal-avatar.sm {
        width: 36px;
        height: 36px;
        font-size: 0.75rem;
        background: var(--line);
        color: var(--ink);
      }
      .modal-lead-pill {
        padding: 2px 7px;
        border: 1px solid var(--accent);
        color: var(--accent);
        font-family: var(--mono);
        font-size: 0.625rem;
        text-transform: uppercase;
        margin-left: 8px;
      }
      .modal-members-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 16px;
      }
      .modal-member-card {
        background: var(--ground-2);
        border: 1px solid var(--line);
        padding: 18px;
        display: grid;
        gap: 12px;
        align-content: space-between;
      }
      .modal-member-card p {
        color: var(--muted);
        font-size: 0.875rem;
        line-height: 1.5;
      }
      @media (max-width: 820px) {
        .modal-overview-grid,
        .modal-members-grid {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 700px) {
        header {
          padding-top: 20px;
        }
        .header-note {
          display: none;
        }
        .projects-page {
          padding-top: 105px;
          justify-content: flex-start;
        }
        .projects-heading h1 {
          font-size: 19vw;
          margin-top: 18px;
          margin-bottom: 14px;
        }
        .projects-heading-row {
          gap: 10px;
        }
        .countdown-stack {
          width: 68px;
          height: 88px;
        }
        .countdown-number {
          font-size: 2.125rem;
        }
        .carousel-viewport {
          margin-top: 52px;
          touch-action: pan-y;
        }
        .video-track {
          --card-width: 82vw;
          gap: 12px;
        }
        .video-card:not(.active) {
          opacity: 0.2;
        }
        .carousel-controls {
          gap: 18px;
          align-items: flex-start;
        }
        .carousel-controls > .mono:first-child {
          max-width: 135px;
          line-height: 1.3;
        }
        .carousel-controls > .mono:last-child {
          display: none;
        }
        .modal-caption {
          flex-direction: column;
          gap: 4px;
        }
        .modal-caption h2:after {
          display: block;
          margin: 6px 0 0;
        }
        .modal-video-shell > img.modal-poster,
        .modal-video-shell > video.modal-poster {
          max-height: 634px;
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

      const exampleVideos = [
        {
          slug: "lead-management",
          title: "Lead Management",
          category: "Product walkthrough",
          poster: "https://lh3.googleusercontent.com/aida/ALJJyrDDVtB5mFLsRdPPH22uMq4pc-W_0v9rKSGHhni18Oo8DD03EqWUhIeT7cpYUvP-Aw-ykyCP7rX9FI6C6vm8-WYXmqmWxg0oJEID8dsUSzXDGUZYCn9otjjXFT9ZL0inUgnzobE6JYC3MaeBVzbMECr46Oh1GPux7wfXtKxa3zGQXJb92d2k5c7JIoNUQ_nBGHkXHG_pKAHuB0e2xiHxUm_kV7Wat324oe8y1y_ZAZeOA1cxTjGThlHEQdFKUDLafw",
          github: "https://github.com/practice-school/lead-management",
          githubLabel: "practice-school/lead-management",
          liveUrl: "https://leadflow.practiceschool.dev",
          liveLabel: "leadflow.practiceschool.dev",
          accent: "#ff4d2e",
          headline: "A fast, keyboard-first CRM pipeline built for high-velocity sales teams.",
          description: [
            "Lead Management replaces bloated spreadsheet trackers with an instant kanban and table workspace designed around daily follow-ups. Teams can qualify inbound leads, assign owners, and log touchpoints without leaving the pipeline view.",
            "Built with optimistic UI updates, automated stage-aging alerts, and a clean audit log so nothing slips through the cracks between discovery and close.",
          ],
          stack: ["React", "TypeScript", "Node.js", "PostgreSQL", "Tailwind CSS"],
          lead: {
            name: "Aarav Mehta",
            initials: "AM",
            role: "Team Lead · System Architecture & Pipeline Engine",
            github: "https://github.com/aaravmehta",
            handle: "@aaravmehta",
          },
          members: [
            { name: "Riya Nair", initials: "RN", role: "Frontend & Motion", detail: "Built the drag-and-drop kanban board, keyboard shortcuts, and optimistic state sync.", handle: "@riyanair", github: "https://github.com/riyanair" },
            { name: "Kabir Verma", initials: "KV", role: "Backend & API", detail: "Designed the PostgreSQL schema, webhook ingestion, and role-based access control.", handle: "@kabirverma", github: "https://github.com/kabirverma" },
            { name: "Sneha Iyer", initials: "SI", role: "Analytics & QA", detail: "Implemented conversion funnel charts, CSV import/export, and end-to-end test suites.", handle: "@snehaiyer", github: "https://github.com/snehaiyer" },
          ],
        },
        {
          slug: "skill-tracker",
          title: "Skill Tracker",
          category: "Product walkthrough",
          poster: "https://lh3.googleusercontent.com/aida/ALJJyrDb5fVKiA6Ql_RlryuhQdcBACoq7KYrNcZ3mrdoG-lBenxwuuc4k0g_xDu3fgi_Foii-iztf77L0woyU1ozG5eo-M9OZ6bLml0uDN8j9XJ9Y_ieRh2VlxQ6Qy1n79ODT0adddERcjb0mBhBIOBcTRqRM9PgWcPudrL9wq6HxJZGfh8NUt69kf_MDANYcuZp4lTzG0WOESeguda-RhmLAyAY0rk_mx7AhQEhYy_XTgy5wlBB994eah63KrUPzw",
          github: "https://github.com/practice-school/skill-tracker",
          githubLabel: "practice-school/skill-tracker",
          liveUrl: "https://skills.practiceschool.dev",
          liveLabel: "skills.practiceschool.dev",
          accent: "#dfbb7e",
          headline: "Visualizing team competencies, learning arcs, and mentorship readiness.",
          description: [
            "Skill Tracker gives engineering and design cohorts a shared map of capabilities across frontend, systems, and craft. Mentors can spot skill gaps early and pair learners with targeted practice modules.",
            "Features interactive radar matrices, milestone verification, and weekly reflection logs tied directly to project deliverables.",
          ],
          stack: ["Next.js", "TypeScript", "Prisma", "D3.js", "PostgreSQL"],
          lead: {
            name: "Diya Kulkarni",
            initials: "DK",
            role: "Team Lead · Product Design & Competency Graph",
            github: "https://github.com/diyakulkarni",
            handle: "@diyakulkarni",
          },
          members: [
            { name: "Rohan Das", initials: "RD", role: "Data Visualization", detail: "Crafted the custom D3 radar charts and cohort progression heatmaps.", handle: "@rohandas", github: "https://github.com/rohandas" },
            { name: "Ananya Sen", initials: "AS", role: "Full-Stack", detail: "Built mentor endorsement workflows, notifications, and Prisma data models.", handle: "@ananyasen", github: "https://github.com/ananyasen" },
            { name: "Vikram Joshi", initials: "VJ", role: "Auth & Infra", detail: "Set up SSO authentication, role permissions, and CI/CD preview deployments.", handle: "@vikramjoshi", github: "https://github.com/vikramjoshi" },
          ],
        },
        {
          slug: "skill-tracker-mobile-app",
          title: "Skill Tracker Mobile App",
          category: "Product walkthrough",
          poster: "https://lh3.googleusercontent.com/aida/ALJJyrAHUAfeD6UPNyhJG2v8adXLqphSVXD9rQYbxgmYSXjEouyPLemVFsXrh8w7MNxt8GYLVtFV4Ahfk7Zu3AUC4resQecYuQ4klvkvyqc3vgibdy10cZfVzA_NbwxzRceCHgAchc7ACdhe_btQn9zV3xzA3tOb1_w8DT2ZSW5AvJhyt7_WfyQP85La-mjfWopNDiLu4ru7YGSG9i5TmI_ebrgaKwoRSoVSYKudLw6xwogUU1FmC2ckQedauwtsE68AlfJyD-67",
          github: "https://github.com/practice-school/skill-tracker-mobile",
          githubLabel: "practice-school/skill-tracker-mobile",
          liveUrl: "https://expo.dev/@practice-school/skill-tracker",
          liveLabel: "expo.dev/@practice-school/skill-tracker",
          accent: "#91a7bb",
          headline: "Daily practice streaks and quick skill check-ins in your pocket.",
          description: [
            "The companion mobile app brings Skill Tracker’s habit loop to iOS and Android. Learners log 60-second daily reflections, track practice streaks, and receive mentor feedback on the go.",
            "Designed for offline-first reliability with background sync and tactile gesture interactions.",
          ],
          stack: ["React Native", "Expo", "TypeScript", "SQLite", "REST API"],
          lead: {
            name: "Nikhil Rao",
            initials: "NR",
            role: "Team Lead · Mobile Architecture & Offline Sync",
            github: "https://github.com/nikhilrao",
            handle: "@nikhilrao",
          },
          members: [
            { name: "Tara Pillai", initials: "TP", role: "Mobile UI & Gestures", detail: "Implemented animated streak rings, haptic feedback, and bottom-sheet check-ins.", handle: "@tarapillai", github: "https://github.com/tarapillai" },
            { name: "Devansh Gupta", initials: "DG", role: "Local Storage", detail: "Built SQLite offline queue and conflict-free background synchronization.", handle: "@devanshgupta", github: "https://github.com/devanshgupta" },
            { name: "Meera Krishnan", initials: "MK", role: "Notifications & QA", detail: "Configured Expo push notifications and cross-device regression testing.", handle: "@meerakrishnan", github: "https://github.com/meerakrishnan" },
          ],
        },
        {
          slug: "timegen",
          title: "Timegen",
          category: "Product walkthrough",
          poster: "https://lh3.googleusercontent.com/aida/ALJJyrDf4KZbsacOlsqP11pi3d81OC1RbVpFSVs2V-M50hgl3Z3cenv6MQYxnAzL7Bwi8LncFfd98Ud_vpj5vjwGjh9G0DgLd8ZZiCZCBd-U6jHAs3ecA9qRosdxlrDmgiLTtPC12k05G1eOjadhmCeK8bk9cxbqp_KTpXj3v3pqwE68De05LYRWN_64GbNeIkg-eiIOQsDXZCs8GUdz9SDV6XPJhBb6DpCurSc1yeYBq3TW0nqNr6WDEA",
          github: "https://github.com/practice-school/timegen",
          githubLabel: "practice-school/timegen",
          liveUrl: "https://timegen.practiceschool.dev",
          liveLabel: "timegen.practiceschool.dev",
          accent: "#a5b8a0",
          headline: "Calm, constraint-aware schedule generation for deep work blocks.",
          description: [
            "Timegen turns a messy task backlog and calendar constraints into a realistic, balanced daily schedule. Instead of packing every hour, it protects focus blocks and automatically buffers transitions.",
            "Includes one-click re-planning when meetings shift and a monospace timeline view built for clarity.",
          ],
          stack: ["React", "TypeScript", "Python", "FastAPI", "OR-Tools"],
          lead: {
            name: "Siddharth Menon",
            initials: "SM",
            role: "Team Lead · Scheduling Solver & FastAPI Backend",
            github: "https://github.com/siddharthmenon",
            handle: "@siddharthmenon",
          },
          members: [
            { name: "Ishita Roy", initials: "IR", role: "Timeline UI", detail: "Designed and built the interactive drag-to-resize time-blocking canvas.", handle: "@ishitaroy", github: "https://github.com/ishitaroy" },
            { name: "Arjun Kapoor", initials: "AK", role: "Calendar Sync", detail: "Integrated two-way Google Calendar OAuth sync and conflict detection.", handle: "@arjunkapoor", github: "https://github.com/arjunkapoor" },
            { name: "Neha Bhat", initials: "NB", role: "Constraint Engine", detail: "Tuned priority weighting and energy-level heuristics in the Python solver.", handle: "@nehabhat", github: "https://github.com/nehabhat" },
          ],
        },
        {
          slug: "ai-counsellor",
          title: "AI Counsellor",
          category: "Product walkthrough",
          poster: "https://lh3.googleusercontent.com/aida/ALJJyrBJYuDhCqfhMxLMal0rB_Nfs7LK7Z9NH0EGUX4MCKd3GpqPnWfPCv8VLUXCd0b64XTh_HpUINdnet-vu7pKna9uWEKYj6BFK8Y9HLBfU2ug_nIQ5Ij9r5h6jKSuIQ7JJAvJFrJeV-Gt1ZO0_9UQUZsws8TCI1ORWxELtiV3WtRUvv1lphtXaD7D2DIjFhZ532oh6yYZiuOTsFUDHPBOVOU7mSUGGO8UI3KSY6nXsXA1XDElqCytzw8Vts-KTy4",
          github: "https://github.com/practice-school/ai-counsellor",
          githubLabel: "practice-school/ai-counsellor",
          liveUrl: "https://counsellor.practiceschool.dev",
          liveLabel: "counsellor.practiceschool.dev",
          accent: "#b7a6d9",
          headline: "Structured career and academic guidance backed by real curriculum data.",
          description: [
            "AI Counsellor helps students navigate course selections, project tracks, and career pathways through grounded, conversational sessions. Rather than generic chat, it outputs structured roadmaps and actionable next steps.",
            "Powered by retrieval over verified institutional handbooks, prerequisite graphs, and alumni outcome data.",
          ],
          stack: ["Next.js", "TypeScript", "Python", "pgvector", "Tailwind CSS"],
          lead: {
            name: "Karan Malhotra",
            initials: "KM",
            role: "Team Lead · RAG Pipeline & Evaluation",
            github: "https://github.com/karanmalhotra",
            handle: "@karanmalhotra",
          },
          members: [
            { name: "Pooja Sharma", initials: "PS", role: "Conversational UI", detail: "Built streaming response cards, citation drawers, and pathway previews.", handle: "@poojasharma", github: "https://github.com/poojasharma" },
            { name: "Aditya Jain", initials: "AJ", role: "Vector Indexing", detail: "Implemented pgvector embeddings, chunking, and prerequisite graph queries.", handle: "@adityajain", github: "https://github.com/adityajain" },
            { name: "Zoya Khan", initials: "ZK", role: "Safety & Guardrails", detail: "Added citation verification, hallucination checks, and feedback telemetry.", handle: "@zoyakhan", github: "https://github.com/zoyakhan" },
          ],
        },
      ];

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
      const emptyPoster = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'%3E%3Crect width='16' height='9' fill='%231a1b16'/%3E%3C/svg%3E";
      const videos = getHostedProjects().map((project) => {
        const members = Array.isArray(project.members) ? project.members : [];
        const lead = members[0] || { name: project.lead || project.submittedByName || "Student Team", email: "" };
        const initials = (name) => String(name || "PS").split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
        return {
          slug: escapeHtml(project.slug),
          title: escapeHtml(project.title),
          category: escapeHtml(project.category || "Student Project"),
          poster: escapeHtml(project.poster || emptyPoster),
          thumbnailKey: escapeHtml(project.thumbnailKey),
          walkthroughKey: escapeHtml(project.walkthroughKey),
          github: safeWebUrl(project.github),
          githubLabel: escapeHtml((project.github || "Repository not provided").replace(/^https?:\/\//, "")),
          liveUrl: safeWebUrl(project.liveUrl),
          liveLabel: escapeHtml(project.liveUrl ? project.liveUrl.replace(/^https?:\/\//, "") : "Not provided"),
          accent: "#ff4d2e",
          headline: escapeHtml(project.headline || project.description),
          description: [escapeHtml(project.description)],
          stack: String(project.stack || "").split(",").map((item) => escapeHtml(item.trim())).filter(Boolean),
          lead: {
            name: escapeHtml(lead.name),
            initials: initials(lead.name),
            role: "Project Contributor",
            github: "#",
            handle: escapeHtml(lead.email || ""),
          },
          members: members.slice(1).map((member) => ({
            name: escapeHtml(member.name),
            initials: initials(member.name),
            role: "Contributor",
            detail: escapeHtml(member.email),
            handle: escapeHtml(member.email),
            github: "#",
          })),
        };
      });
      const currentSession = getSession();
      const headerAuthButton = document.getElementById("header-auth-btn");
      if (currentSession) {
        headerAuthButton.textContent = "My Profile";
        headerAuthButton.href = "/profile";
        document.querySelector('[data-nav="auth"]')?.remove();
      }

      const curlStripBends = [-12, -6, 9, 18, 9, -6, -12];

      // ProjectCountdown
      (function initCountdown() {
        const container = document.getElementById("project-countdown");
        const stack = document.getElementById("countdown-stack");
        const underNum = document.getElementById("countdown-under-number");
        const currentNum = document.getElementById("countdown-current-number");
        const departingLayer = document.getElementById("countdown-departing-layer");
        const targetNumber = videos.length;
        container.setAttribute("aria-label", `${targetNumber} published project${targetNumber === 1 ? "" : "s"}`);
        let count = targetNumber ? 25 : 0;
        let started = false;

        function renderNumbers() {
          underNum.textContent = String(Math.max(targetNumber, count - 1)).padStart(2, "0");
          currentNum.textContent = String(count).padStart(2, "0");
          if (started && count <= targetNumber) {
            stack.classList.add("is-settled");
          }
        }

        function spawnDepartingPage(value) {
          const page = document.createElement("div");
          page.className = "countdown-sheet countdown-sheet--departing";

          const strips = document.createElement("div");
          strips.className = "countdown-curl-strips";
          strips.setAttribute("aria-hidden", "true");
          curlStripBends.forEach((bend, index) => {
            const strip = document.createElement("span");
            strip.className = "countdown-curl-strip";
            strip.style.setProperty("--strip-top", `${(index * 100) / curlStripBends.length}%`);
            strip.style.setProperty("--strip-height", `${100 / curlStripBends.length}%`);
            strip.style.setProperty("--strip-delay", `${index * 18}ms`);
            strip.style.setProperty("--strip-bend", `${bend}deg`);
            strip.style.setProperty("--strip-bend-end", `${-bend * 0.65}deg`);
            strip.style.setProperty("--strip-shade", `${0.08 + Math.abs(bend) * 0.012}`);
            strips.appendChild(strip);
          });

          const numSpan = document.createElement("span");
          numSpan.className = "countdown-number";
          numSpan.textContent = String(value).padStart(2, "0");

          const labelSpan = document.createElement("span");
          labelSpan.className = "countdown-label";
          labelSpan.textContent = "Projects";

          page.appendChild(strips);
          page.appendChild(numSpan);
          page.appendChild(labelSpan);
          page.addEventListener("animationend", (event) => {
            if (event.target === page) page.remove();
          });
          departingLayer.appendChild(page);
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
      (function initProjects() {
        const track = document.getElementById("video-track");
        const viewport = document.getElementById("carousel-viewport");
        const dotsContainer = document.getElementById("carousel-dots");
        const modal = document.getElementById("video-modal");
        const modalClose = document.getElementById("modal-close");
        const modalPoster = document.getElementById("modal-poster");
        const modalVideo = document.getElementById("modal-video");
        const modalCategory = document.getElementById("modal-category");
        const modalTitle = document.getElementById("modal-title");

        let active = 0;
        let openIndex = null;
        let timer = null;
        let swipeStart = null;
        let isDragging = false;
        let suppressClickUntil = 0;
        let modalVideoUrl = "";

        if (videos.length === 0) {
          track.classList.add("is-empty");
          track.innerHTML = `
            <div class="showcase-empty">
              <span class="mono">Showcase · 00</span>
              <h2>No published projects yet</h2>
              <p>Approved student projects will appear here.</p>
            </div>`;
          document.querySelector(".carousel-controls").classList.add("is-empty");
          return;
        }

        const loopedVideos = [...videos, ...videos, ...videos];
        const cardElements = [];
        const dotElements = [];

        loopedVideos.forEach((video, index) => {
          const logicalIndex = index % videos.length;
          const card = document.createElement("div");
          card.className = "video-card";
          card.setAttribute("role", "button");
          card.setAttribute("tabindex", "0");
          card.setAttribute("aria-label", `Play ${video.title}`);
          card.style.setProperty("--accent", video.accent);

          card.innerHTML = `
            <div class="video-frame">
              <img class="video-poster" data-thumb-key="${video.thumbnailKey}" src="${video.poster}" alt="${video.title}" />
              <span class="play-mark">↗</span>
            </div>
            <div class="video-meta">
              <span class="mono">0${logicalIndex + 1} / ${String(videos.length).padStart(2, "0")}</span>
              <span class="mono">${video.category}</span>
              <h2>${video.title}</h2>
              <a
                class="github-link"
                href="${video.github}"
                target="_blank"
                rel="noreferrer"
                aria-label="Open GitHub for ${video.title}"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 .7a11.3 11.3 0 0 0-3.57 22.02c.57.1.78-.25.78-.55v-2.16c-3.18.69-3.85-1.34-3.85-1.34-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.68 1.25 3.33.96.1-.74.4-1.25.73-1.54-2.54-.29-5.21-1.27-5.21-5.66 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.45.11-3.03 0 0 .96-.31 3.12 1.17a10.8 10.8 0 0 1 5.68 0c2.16-1.48 3.12-1.17 3.12-1.17.62 1.58.23 2.74.11 3.03.73.8 1.18 1.82 1.18 3.07 0 4.4-2.67 5.36-5.22 5.65.41.36.78 1.07.78 2.16v3.2c0 .3.2.66.79.55A11.3 11.3 0 0 0 12 .7Z" />
                </svg>
                <span class="mono">GitHub</span>
              </a>
            </div>
          `;

          card.addEventListener("click", () => openModal(logicalIndex));
          card.addEventListener("keydown", (e) => {
            if (e.key === "Enter") openModal(logicalIndex);
          });
          const gh = card.querySelector(".github-link");
          gh.addEventListener("click", (e) => e.stopPropagation());

          track.appendChild(card);
          cardElements.push({ card, logicalIndex, index });
          if (video.thumbnailKey) {
            const image = card.querySelector(".video-poster");
            getProjectFileUrl(video.thumbnailKey).then((url) => {
              if (url) image.src = url;
            }).catch((error) => console.error("Unable to load project thumbnail.", error));
          }
        });

        videos.forEach((video, index) => {
          const dot = document.createElement("button");
          dot.setAttribute("aria-label", `Go to project ${index + 1}`);
          dot.addEventListener("click", () => select(index));
          dotsContainer.appendChild(dot);
          dotElements.push(dot);
        });

        function renderActive() {
          track.style.setProperty("--position", String(active + videos.length));
          cardElements.forEach(({ card, logicalIndex, index }) => {
            const isActive =
              logicalIndex === active && index === active + videos.length;
            card.classList.toggle("active", isActive);
          });
          dotElements.forEach((dot, idx) => {
            dot.classList.toggle("selected", idx === active);
          });
        }

        function resetTimer() {
          clearInterval(timer);
          timer = setInterval(() => {
            active = (active + 1) % videos.length;
            renderActive();
          }, 5000);
        }

        function select(index) {
          active = index;
          renderActive();
          resetTimer();
        }

        const modalDetails = document.getElementById("modal-details");

        function updateModalScroll() {
          const progress = Math.max(0, Math.min(1, modal.scrollTop / 360));
          modal.style.setProperty("--modal-scroll", progress.toFixed(3));
        }

        function openModal(index) {
          openIndex = index;
          const video = videos[index];
          modalVideo.pause();
          modalVideo.removeAttribute("src");
          modalVideo.hidden = true;
          modalPoster.hidden = false;
          if (modalVideoUrl) URL.revokeObjectURL(modalVideoUrl);
          modalVideoUrl = "";
          modal.setAttribute("aria-label", video.title);
          modal.style.setProperty("--accent", video.accent);
          modal.style.setProperty("--modal-scroll", "0");
          modalPoster.src = video.poster;
          modalPoster.alt = video.title;
          modalCategory.textContent = video.category;
          modalTitle.textContent = video.title;
          if (video.walkthroughKey) {
            getProjectFileUrl(video.walkthroughKey).then((url) => {
              if (!url) return;
              if (openIndex !== index) {
                URL.revokeObjectURL(url);
                return;
              }
              modalVideoUrl = url;
              modalVideo.src = url;
              modalVideo.poster = video.poster;
              modalVideo.hidden = false;
              modalPoster.hidden = true;
            }).catch((error) => console.error("Unable to load project walkthrough.", error));
          }

          modalDetails.innerHTML = `
            <div class="modal-overview-grid">
              <div class="modal-desc-block">
                <span class="mono" style="color: var(--accent)">Project Description</span>
                <h3>${video.headline}</h3>
                <div class="modal-desc-copy">
                  ${video.description.map((p) => `<p>${p}</p>`).join("")}
                </div>
                <div class="modal-stack">
                  ${video.stack.map((t) => `<span class="modal-pill">${t}</span>`).join("")}
                </div>
              </div>
              <aside class="modal-links-panel">
                <span class="mono" style="color: var(--muted)">Repository &amp; Deployment</span>
                <a class="modal-link-card" href="${video.github}" target="_blank" rel="noreferrer">
                  <div>
                    <span class="modal-link-title">GitHub Repository</span>
                    <span class="modal-link-sub">${video.githubLabel}</span>
                  </div>
                  <span class="mono">↗</span>
                </a>
                <a class="modal-link-card" href="${video.liveUrl}" target="_blank" rel="noreferrer">
                  <div>
                    <span class="modal-link-title">Hosted Website</span>
                    <span class="modal-link-sub">${video.liveLabel}</span>
                  </div>
                  <span class="mono" style="color: #a5b8a0">Live ↗</span>
                </a>
              </aside>
            </div>
            <div class="modal-team-section">
              <span class="mono" style="color: var(--accent)">Team &amp; Contributors</span>
              <div class="modal-lead-card">
                <div class="modal-lead-left">
                  <div class="modal-avatar">${video.lead.initials}</div>
                  <div>
                    <div>
                      <strong>${video.lead.name}</strong>
                      <span class="modal-lead-pill">Team Lead</span>
                    </div>
                    <div style="color: var(--muted); font-size: 0.875rem;">${video.lead.role}</div>
                  </div>
                </div>
                <a class="mono" href="${video.lead.github}" target="_blank" rel="noreferrer" style="color: var(--muted)">${video.lead.handle} ↗</a>
              </div>
              <div class="modal-members-grid">
                ${video.members
                  .map(
                    (m) => `
                  <article class="modal-member-card">
                    <div style="display: grid; gap: 10px;">
                      <div style="display: flex; align-items: center; gap: 10px;">
                        <div class="modal-avatar sm">${m.initials}</div>
                        <div>
                          <div style="font-size: 1rem; font-weight: 500;">${m.name}</div>
                          <div class="mono" style="color: var(--accent); font-size: 0.625rem;">${m.role}</div>
                        </div>
                      </div>
                      <p>${m.detail}</p>
                    </div>
                    <a class="mono" href="${m.github}" target="_blank" rel="noreferrer" style="color: var(--muted); font-size: 0.625rem;">${m.handle} ↗</a>
                  </article>
                `,
                  )
                  .join("")}
              </div>
            </div>
          `;

          modal.hidden = false;
          modal.scrollTop = 0;
          document.body.classList.add("modal-open");
        }

        function closeModal() {
          openIndex = null;
          modalVideo.pause();
          modalVideo.removeAttribute("src");
          modalVideo.hidden = true;
          modalPoster.hidden = false;
          if (modalVideoUrl) URL.revokeObjectURL(modalVideoUrl);
          modalVideoUrl = "";
          modal.hidden = true;
          document.body.classList.remove("modal-open");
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

        // Wheel navigation
        let accumulatedDelta = 0;
        let gestureHandled = false;
        let idleTimer;
        viewport.addEventListener(
          "wheel",
          (event) => {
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
            select((active + direction + videos.length) % videos.length);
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
          select((active + (deltaX < 0 ? 1 : -1) + videos.length) % videos.length);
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

        renderActive();
        resetTimer();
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
          ribbon.classList.toggle("is-pulled", isOpen);
          ribbon.setAttribute("aria-expanded", String(isOpen));
          sidebar.classList.toggle("is-open", isOpen);
          sidebar.setAttribute("aria-hidden", String(!isOpen));
          backdrop.classList.toggle("is-open", isOpen);
        }

        ribbon.addEventListener("click", () => setOpen(!isOpen));
        backdrop.addEventListener("click", () => setOpen(false));
        window.addEventListener("keydown", (e) => {
          if (e.key === "Escape" && isOpen) setOpen(false);
        });

        items.forEach((btn) => {
          btn.addEventListener("click", () => {
            items.forEach((el) => el.classList.remove("active"));
            btn.classList.add("active");
            const nav = btn.dataset.nav;
            if (nav === "uploads") {
              window.__go("/uploads");
              return;
            }
            if (nav === "profile") {
              window.__go(currentSession ? "/profile" : "/signup");
              return;
            }
            if (nav === "auth") {
              window.__go(currentSession ? "/profile" : "/signup");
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
    
}

export default function Home() {
  useEffect(() => runScript(initPage), []);
  return (
    <>
      <style>{css}</style>
<><Header logoHref="#hero">
      <div className="header-actions">
        <span className="header-note mono">Student Showcase · Cohort ’26</span>
        <a href="/signup" id="header-auth-btn" className="header-auth-btn mono">
          Log in / Sign up
        </a>
      </div>
    </Header>

    <Button id="pull-ribbon" className="pull-ribbon" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="curtain-sidebar">
      <span className="pull-ribbon-icon">&darr;</span>
    </Button>

    <div id="curtain-backdrop" className="curtain-backdrop" aria-hidden="true" />

    <CurtainSidebar active="dashboard" asButtons withAuth ariaLabel="Workspace navigation">
        <span>Cohort ’26</span>
        <span>Pull ribbon to close</span>
      </CurtainSidebar>

    <main>
      <section id="hero" className="projects-page">
        <div className="projects-heading">
          <span className="mono"> Practice School</span>
          <div className="projects-heading-row">
            <h1>Dashboard<span>.</span></h1>
            <div id="project-countdown" className="project-countdown" style={{ "--flip-drift": 8 }} aria-label="5 projects">
              <div id="countdown-stack" className="countdown-stack" aria-hidden="true">
                <div className="countdown-sheet countdown-sheet--back" />
                <div className="countdown-sheet countdown-sheet--under">
                  <span id="countdown-under-number" className="countdown-number">24</span>
                </div>
                <div className="countdown-sheet countdown-sheet--current">
                  <span id="countdown-current-number" className="countdown-number">25</span>
                  <span className="countdown-label">Projects</span>
                </div>
                <div id="countdown-departing-layer" />
                <span className="countdown-holder" />
              </div>
            </div>
          </div>
          <p>Explore approved student projects and their walkthroughs.</p>
        </div>

        <div id="carousel-viewport" className="carousel-viewport">
          <div id="video-track" className="video-track" style={{ "--position": "5" }} />
        </div>

        <div className="carousel-controls">
          <span className="mono">Drag to explore / click to watch</span>
          <div id="carousel-dots" className="dots" />
          <span className="mono">Auto / 05 sec</span>
        </div>

        <Modal id="video-modal" className="video-modal" aria-label="Project preview" hidden>
          <div className="modal-stage">
            <div className="modal-video-shell">
              <Button id="modal-close" className="modal-close mono">Close &#10005;</Button>
              <img id="modal-poster" className="modal-poster" src="" alt="" />
              <video id="modal-video" className="modal-poster" controls playsInline hidden />
              <div className="modal-caption-row">
                <div className="modal-caption">
                  <span id="modal-category" className="mono" />
                  <h2 id="modal-title" />
                </div>
                <span className="modal-scroll-cue mono">Scroll down for details &darr;</span>
              </div>
            </div>
          </div>
          <div id="modal-details" className="modal-details" />
        </Modal>
      </section>
    </main>

    <CustomCursor labels={CURSOR_LABELS} /></>
    </>
  );
}
