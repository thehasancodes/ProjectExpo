---
name: two-stage-landing-video
description: Auto-detects raw screen recordings regardless of filename, sizes them to match existing landing page containers, and builds a fast two-stage video experience (15s silent preview loop + on-click full walkthrough modal).
---

# Two-Stage Landing Page Video Skill

## Objective
Automatically detect any raw video file in the workspace—regardless of its filename or format—and transform it into a fast-loading two-stage landing page video experience without bloating initial page load.

## Step 1: Auto-Detect the Raw Video File
Do not assume a fixed filename like `raw.mp4`. Scan the workspace to locate candidate raw videos automatically:
1. Search common directories (`./`, `public/`, `src/assets/`, `assets/`, `videos/`, `media/`, `recordings/`) for video files matching `*.mp4`, `*.mov`, `*.webm`, `*.mkv`, or `*.avi` (case-insensitive).
2. Exclude already-generated output files ending in `-preview.*`, `-full.*`, or inside `public/videos/optimized/`.
3. **Selection logic:**
   - **1 file found:** Automatically use it as `INPUT_VIDEO` without asking.
   - **Multiple files found:** Briefly list the detected filenames with their file sizes and modification dates, and ask the user which one to process (or whether to batch-process all of them).
   - **0 files found:** Prompt the user to drop their screen recording anywhere in the project root or paste its file path.

## Step 2: Inspect Existing Container Dimensions
Before encoding, scan the target landing page component or CSS/Tailwind classes to determine the rendered video frame size:
1. Check explicit pixel widths/heights, aspect-ratio utilities (e.g., `aspect-video`, `max-w-4xl`), or parent container widths.
2. Calculate `TARGET_WIDTH` at **1.5x–2x retina density**, capped at `1280px` for the preview loop and `1920px` for the full walkthrough. Ensure width and height are divisible by 2 (`scale=TARGET_WIDTH:-2`).

## Step 3: Generate Three Assets from `INPUT_VIDEO`
Derive a clean base slug from `INPUT_VIDEO` (e.g., `Screen Recording 2026.mov` -> `demo`) and run `ffmpeg` to output three web-ready assets into `public/videos/`:

1. **Poster Frame (`<slug>-poster.webp`)**
   - Extract a crisp frame at `00:00:01` scaled to `TARGET_WIDTH` and compressed as WebP (`-q:v 80`) for zero-CLS initial paint.
2. **15-Second Silent Preview Loop (`<slug>-preview.mp4`)**
   - Trim to 15 seconds (`-t 15`), strip audio (`-an`), cap at `30fps` (`-r 30`), scale to `TARGET_WIDTH`, and compress with H.264 (`-crf 28 -preset slow -movflags +faststart`) targeting **< 1.5 MB**.
3. **Full Walkthrough Video (`<slug>-full.mp4`)**
   - Keep full duration and audio (`-c:a aac -b:a 128k`), scale up to `1920:-2`, and compress with `-crf 24 -movflags +faststart`.

### Reference FFmpeg Commands
```bash
# Replace "\(INPUT_VIDEO" and "\)SLUG" dynamically
ffmpeg -i "\$INPUT_VIDEO" -ss 00:00:01 -vframes 1 -vf "scale=\({TARGET_WIDTH}:-2" -q:v 80 "public/videos/\){SLUG}-poster.webp"

ffmpeg -i "\(INPUT_VIDEO" -t 15 -an -r 30 -vf "scale=\){TARGET_WIDTH}:-2" -c:v libx264 -crf 28 -preset slow -movflags +faststart "public/videos/\${SLUG}-preview.mp4"

ffmpeg -i "\$INPUT_VIDEO" -vf "scale=1920:-2" -c:v libx264 -crf 24 -preset medium -c:a aac -b:a 128k -movflags +faststart "public/videos/\${SLUG}-full.mp4"
```

## Step 4: Implement the Two-Stage UI Component
Build or update the landing page component using these strict loading rules:
1. **Stage 1 (Inline Preview):**
   - Render `<video autoplay muted loop playsinline preload="metadata" poster="/videos/<slug>-poster.webp">`.
   - Include a clear click affordance (e.g., a subtle "Watch full walkthrough" badge) and `cursor-pointer`.
   - Use `IntersectionObserver` to pause the preview loop when scrolled offscreen.
2. **Stage 2 (On-Click Modal):**
   - **Never** mount or fetch `<slug>-full.mp4` on initial page load.
   - Only render the modal `<video controls autoplay preload="auto">` after the user clicks the preview.
   - Pause the inline preview while the modal is open, and close cleanly on `Escape` or backdrop click.

## Verification Checklist
- [ ] Preview video is under 2 MB and has no audio track.
- [ ] `<slug>-full.mp4` is absent from the Network tab until clicked.
- [ ] Poster, preview, and container share the exact same aspect ratio (CLS = 0).