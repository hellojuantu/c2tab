# AI assistant and WebMCP

## Sub-features

Copy setup instructions, inspect the catalog and edit bookmarks through the active tab.

## How to get to it (user POV)

Choose **Settings**, **Preferences**, **Copy prompt**. Use the same tab for the browser tools.

## Driving it with Playwright

Run `.cursor/skills/verify-c2tab/check.mjs run webmcp` from the repository root.

Run `proof` for a Quick Add followed by a WebMCP rename. Inspect `update.json`, reload the page, and compare the catalog with `backup.json`. The focused tests cover every registered tool, stale revisions, cancellation, failed batches and clipboard refusal.

The command runs `bookmark-prompt.spec.mjs`, `webmcp.spec.mjs`.

## Gotchas

The native suite requires the experimental Chromium API. The editor fallback is a separate path. Use synthetic data. Before a destructive call show the affected titles and URLs and obtain confirmation.
