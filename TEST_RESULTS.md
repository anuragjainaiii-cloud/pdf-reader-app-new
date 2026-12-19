# PDF Voice V3.0.1 deployment verification

- The user-reported V3.0 Vercel build compiled and passed TypeScript checks before failing while prerendering /. The short production stack did not identify the React element.
- Local production build of V3.0.1 with CI=1 and VERCEL=1 passed, producing the static out/index.html and all bundled assets. The app page renders a simple fallback on the server and loads the browser-only listening studio after hydration.
- TypeScript and all five document validation and segmentation unit tests passed.
- Served the generated static export with the bundled local preview script, without a Next.js server. Chromium smoke test passed: animated grid toggle, invalid file guardrail, actual two-page PDF extraction, simulated play/pause/resume/complete/stop, page navigation, and responsive widths of 360, 768 and 1440 pixels. No page errors.
- Browser speech was simulated during testing; real OS voices and physical-device audio remain untested.

Vercel's actual deployment environment and the remote GitHub repository were not available for direct verification. V3.0.1 is a locally verified mitigation, not a guarantee about the remote deployment. The prebuilt static package provides an alternative that requires neither dependency installation nor a Next.js build on Vercel.
