# C2Tab verification map

Start with the [doctor](../SKILL.md#doctor). Use synthetic data and a clean profile for each independent journey. Keep the profile when checking persistence. Capture the entry point, action and resulting state. Report any skipped entry point separately.

| Group | User actions |
| --- | --- |
| `launcher` | [Home and launcher](launcher.md) |
| `bookmarks` | [Edit and import bookmarks](bookmarks.md) |
| `webmcp` | [AI assistant and WebMCP](webmcp.md) |
| `preferences` | [Preferences, local backups and navigation](preferences.md) |
| `drive` | [Drive sync and recovery](drive.md) |

Each guide lists its Playwright suites. Run `.cursor/skills/verify-c2tab/check.mjs map` after adding or removing a spec. The command compares the guides with the files in `tests/browser`. Combine groups with `run launcher bookmarks`. A shared spec runs once.
