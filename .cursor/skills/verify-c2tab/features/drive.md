# Drive sync and recovery

## Sub-features

Connect, synchronize a second device, pause, resume, retry failures and disconnect.

## How to get to it (user POV)

Use the cloud icon on Home or **Connect** in **Settings** under **Sync and backups**.

## Driving it with Playwright

Run `.cursor/skills/verify-c2tab/check.mjs run drive` from the repository root.

Connect a fresh test profile, edit a bookmark and inspect the simulated app-data file. Open another profile and check the same link. Pause from the cloud menu and reload. Resume and confirm pending changes upload once. Cancel disconnect, then confirm it.

The command runs `google-drive.spec.mjs`, `backup-layout.spec.mjs`.

## Gotchas

The suites build temporary sites for online and offline authorization. They simulate Google consent, Drive and network faults. They do not verify a live Google account. Never use personal credentials.
