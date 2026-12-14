---
name: verify-c2tab
description: Verify C2Tab's Vue start page, bookmark editor, native WebMCP tools and sync flows in Playwright. Use for bug reproduction, focused regression checks and proof of saved changes.
---

# Verify C2Tab

## Launch

Use Node.js 22.18 or a later 22.x release. Run these commands from the repository root. Install dependencies and browsers once per checkout. Rebuild after changing the source or production configuration.

```sh
npm ci
npx playwright install --only-shell chromium webkit
npm run build
check=.cursor/skills/verify-c2tab/check.mjs
"$check" doctor
```

The doctor and proof each start the local build on an unused loopback port. Each uses a new English Chromium profile with experimental WebMCP enabled. They block requests outside the local site. The first visit opens the browser database and shows the built-in bookmarks. No Google account or existing profile is required.

## Doctor

Run `"$check" doctor` before a journey or after a failure. The command compares the served HTML with `dist/index.html`, waits for the ChatGPT bookmark and the registered tools, and reads the catalog. It prints the origin, Chromium version and SHA-256 of the built entry page. It makes no catalog edits. Compare the fingerprint with the proof. Rebuild if the entry page is stale.

## Drive

Choose a group in the [feature map](features/README.md). Each group runs the existing Playwright specs. Use a free port for each concurrent run. A busy port fails without reusing an existing server. Use separate checkouts for parallel builds because Vite replaces `dist/`.

```sh
"$check" map
C2TAB_TEST_PORT=42719 "$check" run webmcp
C2TAB_TEST_PORT=42720 "$check" run launcher bookmarks
"$check" proof
```

The proof types `/add https://example.org/c2tab-proof` into **Ask ChatGPT**. It saves **Draft notes**, finds the link with `search_bookmarks`, and renames it through `edit_catalog` with an `update` change. It reloads, opens **Quick saves**, checks the **Published notes** link, and compares the complete catalog with the **Export JSON** download. The focused groups cover cancellation and error paths separately.

For the full suite, run `npm test`, then `npm run check:browser` and `npm run check:browser -- --browser=webkit`. The Drive tests simulate Google services. Run `node --test tests/functions/drive.test.mjs` for the Pages Function. The pinned README screenshot check requires Docker.

## Evidence

Keep the printed directory under `.cache/verify/`. A proof records the build identity, screenshots and accessibility trees before saving and after reloading, WebMCP input and output, the actual backup, and a Playwright trace. A focused run keeps `run.log` and test traces in `results/`. Use `npx playwright show-trace PATH_TO_TRACE` with a saved trace.

Report the command, action, observed result, evidence directory, and any skipped or simulated step. Use synthetic data. Verify the saved result after reload or in the downloaded file. Do not substitute a storage write for the user action. Keep mocks at external boundaries or use them to reproduce documented failures.

## Cleanup

The helper closes its own browser and server on success or failure. Playwright stops the preview it launched. The proof directory survives teardown. Leave unrelated tabs, servers and prior evidence alone.

## Helpers

`check.mjs map` validates the feature index against every browser spec. `doctor` checks a fresh session. `run` accepts one or more group names and runs each selected spec once. `proof` checks the cross-feature journey.
