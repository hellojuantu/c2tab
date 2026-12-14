# Organize C2Tab bookmarks

The browser tools use the bookmark catalog in the C2Tab tab the user shares. The user can copy the link to this guide in **Settings → Preferences → Copy prompt**. Follow the user's language when reporting changes.

## Use WebMCP in Chrome

Ask the user to share their existing C2Tab tab in their usual browser. Use the tools exposed by that page. If the tools are missing in Chrome and the user wants to enable them, have the user follow these steps.

1. Open `chrome://flags/#enable-webmcp-testing` in Chrome's address bar.
2. Set **WebMCP for testing** to **Enabled**, then select **Relaunch**.
3. Return to C2Tab and share that tab again. Check for `list_bookmarks` before proceeding.

[Chrome WebMCP documentation](https://developer.chrome.com/docs/ai/webmcp#local-webmcp)

Use only the bookmark sources, frequently visited sites, or site list the user authorizes. Exclude passwords, cookies, tokens, and unrelated files.

## Organize the catalog

1. Call `list_bookmarks` in the shared tab. If the user only asks to see the catalog, report the result and stop.
2. Match sites by URL and keep existing bookmarks. Group sites by purpose. Use `add_bookmark` for missing links and `organize_bookmarks` to move existing entries. Before any deletion, show the selected folders and every affected bookmark title and URL. Get explicit confirmation for that selection. If the revision changes, show the new selection and confirm again.
3. Use the latest revision for each write. After a write, use its returned revision. If a write conflicts, read the catalog and positions again before deciding which changes still apply.
4. Report which sites you added or moved and where the user can find each group. After the user reviews and accepts the changes, ask whether they want recurring updates and how often. Schedule updates only with explicit consent and only if the client can access the same catalog and authorized sources at the scheduled time.

## Use Codex's built-in browser instead

Ask the user before switching browsers. The built-in browser has its own C2Tab catalog. Check its tab for WebMCP tools. If those tools are unavailable, use the page controls. Use one of these paths to get the changes back to the user's usual browser.

- **Google Drive sync.** With the user's consent, connect C2Tab in both browsers to the same Google account under **Settings → Preferences → Sync and backups**. Wait for both to finish syncing before editing. After editing, verify the changes in the user's usual C2Tab tab. Sync includes bookmarks and preferences.
- **One-time transfer.** If the catalog is only in the usual browser, have the user export it with **Settings → Preferences → Export JSON** and provide the file. Use **Import JSON** in the built-in browser to load that catalog before editing. To bring the organized catalog back, export JSON from the built-in browser and have the user import it in the usual browser. JSON import replaces the destination catalog and restores preferences. Ask the user to confirm the replacement. They can export a fresh backup of the destination first. If the user wants to keep the destination preferences and only import links, offer the HTML option below.

[Browser profiles in the Codex desktop app](https://learn.chatgpt.com/docs/browser?surface=app#use-the-desktop-browser)

## Import bookmark HTML

If the client cannot access an authorized bookmark source, help the user export it once as bookmark HTML. If only file exchange is available, prepare a standard Netscape bookmark HTML file from the authorized data. Escape titles and URLs and leave out scripts. In the usual browser, open **Settings → Edit bookmarks → Import & organize** to preview and apply the import. HTML import can add links and folders to the current catalog. Use Drive sync or a confirmed JSON restore to carry the complete reorganized catalog back.

## Tool contract

| Tool | Input | Result |
| --- | --- | --- |
| `list_bookmarks` | `{}` | Complete `catalog` and opaque `revision`. Returns the built-in bookmarks until a catalog is saved. |
| `search_bookmarks` | `query` | Matching bookmarks, their zero-based `position`, and the current `revision`. Searches titles, URLs, tags, categories and group names. |
| `add_bookmark` | `title`, `url`, `categoryName`, `groupName`, `revision` | Updated catalog and revision. Creates missing categories and groups. |
| `organize_bookmarks` | `positions`, `categoryName`, `groupName`, `revision` | Updated catalog and revision. Appends the selected bookmarks to the destination in the order given. |
| `delete_bookmarks` | `positions`, `revision` | Updated catalog and revision. Removes the selected bookmarks and keeps their folders. |
| `edit_catalog` | `change`, `revision` | Applies one change from the table below. It cannot delete a folder or a bookmark. |
| `delete_folder` | `target`, `revision` | Deletes one confirmed category or group and its contents. Use `{"category":1}` for the second category or `{"group":{"category":1,"group":0}}` for its first group. |

Every write returns the complete catalog and its new revision. Use zero-based indices and URLs without embedded credentials. Supply exactly one operation in `change`. Folder paths use `[]` for the root, `[category]` for a category and `[category, group]` for a group.

| Example `change` | Effect |
| --- | --- |
| `{"append":{"categoryName":"Work","groupName":"Docs","bookmarks":[{"title":"Vue","url":"https://vuejs.org/"}]}}` | Append 1 to 500 links in order. One invalid entry cancels the batch. |
| `{"update":{"position":{"category":0,"group":1,"site":2},"changes":{"title":"Vue","tags":["docs"]}}}` | Change only the supplied fields. Set `title`, `url`, `tags` or `favicon`. Clear tags with `[]` and the icon with `""`. |
| `{"create":{"parent":[0],"name":"Reading"}}` | Append a group under the first category. Use `[]` to create a category. |
| `{"rename":{"path":[0,1],"name":"Research"}}` | Rename the second group in the first category. |
| `{"move":{"position":{"category":0,"group":1},"targetCategory":2}}` | Move the group and its bookmarks to the end of the third category. |
| `{"reorder":{"parent":[0,1],"order":[2,0]}}` | Put the third and first bookmarks first. Unlisted items keep their relative order. Use a category path for groups or the root for categories. |

Reads leave the catalog unchanged. The first write saves the complete resulting catalog. A position looks like `{ "category": 0, "group": 0, "site": 0 }`. It identifies a bookmark within a revision even if two bookmarks share a numeric ID. Pass the revision returned by a catalog read or search when you write. If a write returns `conflict`, read the catalog and positions again before retrying.

Successful results have `ok: true`. Failures have `ok: false` and an `error` with a `code` and a `message`. Writes fail while the bookmark editor is saving or has unsaved changes. A storage failure leaves the saved catalog intact.

Call `list_bookmarks` and pass the returned revision to `add_bookmark` as shown below.

```json
{
  "title": "Vue documentation",
  "url": "https://vuejs.org/",
  "categoryName": "Development",
  "groupName": "Documentation",
  "revision": "the revision returned by list_bookmarks"
}
```
