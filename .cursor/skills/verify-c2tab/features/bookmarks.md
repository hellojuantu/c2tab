# Edit and import bookmarks

## Sub-features

Quick Add, edit, drag, import HTML and review duplicates.

## How to get to it (user POV)

Type `/add https://example.org/notes` on Home and press Enter. For existing links, choose **Settings** then **Edit bookmarks**. Choose **Import & organize** for a file.

## Driving it with Playwright

Run `.cursor/skills/verify-c2tab/check.mjs run bookmarks` from the repository root.

Cancel the first add. Repeat it, fill **Name**, choose **Save**, reload and select **Quick saves**. Check the link address. Edit its title and select **Apply**. Import synthetic HTML at `/setting/bookmarks/import`. Confirm storage changes only after **Apply changes**.

The command runs `quick-bookmark.spec.mjs`, `editor-session.spec.mjs`, `editor-theme.spec.mjs`, `catalog-identity.spec.mjs`, `bookmark-idempotence.spec.mjs`, `bookmark-toolkit.spec.mjs`.

## Gotchas

Historical records can share IDs. Verify the selected entry, its neighbors and the saved order after reload. A preview alone does not prove an import.
