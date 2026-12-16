# Home and launcher

## Sub-features

Ask a question, search Google, look up a bookmark with `@`, and open the daily pick.

## How to get to it (user POV)

Open `/`. Use **Destination** beside **Ask ChatGPT**. Type `@` to list bookmarks.

## Driving it with Playwright

Run `.agents/skills/verify-c2tab/check.mjs run launcher`.

Select Google and type a query. Check the plain-text suggestions. Search for `@GitHub` and press Enter. Verify the selected URL opens in the same tab. Check the banner again after local midnight.

Suites — `smart-launcher.spec.mjs`, `bookmark-picker.spec.mjs`, `google-autocomplete.spec.mjs`, `daily-bookmark.spec.mjs`, `favicon-privacy.spec.mjs`.

## Gotchas

Provider navigation and autocomplete use intercepted responses. Do not send real queries. Use the touch and keyboard paths separately.
