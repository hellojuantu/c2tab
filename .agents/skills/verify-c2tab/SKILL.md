---
name: verify-c2tab
description: Verify C2Tab's Vue start page, bookmark editor, native WebMCP tools and sync flows in Playwright. Use for bug reproduction, focused regression checks and proof of saved changes.
---

# Verify C2Tab

## Launch

From the repository root on Node.js 22.18 or newer 22.x, install once and rebuild after source or configuration changes.

```sh
npm ci
npx playwright install --only-shell chromium webkit
npm run build
check=.agents/skills/verify-c2tab/check.mjs
"$check" doctor
```

## Doctor

Run `"$check" doctor` first and after failures. A fresh Chromium profile must show the built-in bookmarks and read the catalog through WebMCP. Compare the printed build hash with the proof's `build.json`. Rebuild if stale.

## Drive

Choose a [feature](features/README.md). Give concurrent runs different ports and concurrent builds separate checkouts because Vite replaces `dist/`.

```sh
C2TAB_TEST_PORT=42719 "$check" run webmcp
C2TAB_TEST_PORT=42720 "$check" run launcher bookmarks
"$check" proof
```

For the cross-feature proof, follow **Ask ChatGPT** → `/add https://example.org/c2tab-proof` → **Save** → WebMCP rename → reload → **Quick saves** → **Export JSON**. Compare the downloaded catalog with the tool reply.

## Evidence

Record the command, action, observed result and printed directory under `.cache/verify/`. Include skipped and simulated steps. Capture the user action and the state after reload or export. Never seed the result directly. Mock only external services and documented failures.

## Cleanup

The helper closes its own server and browser. Keep the evidence. Leave unrelated tabs and servers alone.

## Helpers

Use `"$check" map` to list suites and `npx playwright show-trace PATH_TO_TRACE` to inspect a saved trace. See [contributor checks](../../../CONTRIBUTING.md#check-a-change) for the full suite.
