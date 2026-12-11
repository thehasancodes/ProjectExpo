# Northfold React/Vite

This is a static React + Vite conversion of the supplied landing page, now presented as Practice School. It intentionally has no backend, API, routing layer, or database. The site is a single project screen with an auto-sliding video carousel and a full-screen video viewer.

## Setup

```bash
npm install
npm run dev
```

For a production build:

```bash
npm run build
npm run preview
```

## Project structure

- `index.html` — Vite entry document and page metadata.
- `vite.config.js` — Vite React plugin configuration.
- `src/main.jsx` — React entry point, video data, components, state, and interactions.
- `src/styles.css` — original dark palette, typography, responsive layout, animations, and component styling.

## Components in `src/main.jsx`

- `Header` — fixed Practice School wordmark and descriptor.
- `Projects` — the single page/section, title treatment, autoplay timer, carousel position, and controls.
- `ProjectCountdown` — a configurable, viewport-triggered countdown displayed as translucent paper pages flipping downward beside the title.
- `VideoCard` — individual looping preview card with category, numbering, and play affordance.
- `VideoModal` — full-screen video viewer with blurred video backdrop, controls, and Escape/outside-click close behavior.
- `App` — page composition.

## Editing content

Video records are in the `videos` array. Replace a `src` there with a local file under `public/videos/` if you want to self-host the videos. Replace each `github` value with the matching repository URL; they currently point to GitHub's homepage as safe placeholders. The current sample sources are public video files so the static project works without a backend.

## Interaction notes

- The carousel advances automatically every five seconds.
- Use the dots or click any card to select a project.
- Click a card to open its video; the modal uses the active video as a blurred background layer.
- Escape or clicking outside the video closes the viewer.
