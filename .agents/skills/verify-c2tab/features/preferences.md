# Preferences, local backups and navigation

## Sub-features

Change appearance, export or restore JSON, recover from a storage failure and follow both language links.

## How to get to it (user POV)

Choose **Settings** on Home or enter `/settings` in the launcher. Open **Preferences** at `/setting`. Choose **About** at `/setting/about` for **Privacy policy** and **Terms of service**. Switch each page to Simplified Chinese and back to English.

## Driving it with Playwright

Run `.agents/skills/verify-c2tab/check.mjs run preferences`.

Change **Theme palette**, reload and check the selection. Choose **Export JSON** and inspect version 2 and the saved settings. Try **Import JSON** with a synthetic file, cancel once and confirm once. Verify restored links and preferences after reload. Exercise both choices in **Restore defaults**.

Suites — `navigation.spec.mjs`, `routes.spec.mjs`, `restore-defaults.spec.mjs`, `settings-concurrency.spec.mjs`, `settings-loading.spec.mjs`, `settings-select-width.spec.mjs`, `storage-startup.spec.mjs`, `legal-pages.spec.mjs`.

## Gotchas

A missing catalog shows defaults. A saved empty array must stay empty. Check both cases. Touch injection and forced colors need Chromium.
