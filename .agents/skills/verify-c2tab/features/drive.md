# Drive sync and recovery

## Sub-features

Connect, synchronize a second device, pause, resume, retry failures and disconnect.

## How to get to it (user POV)

Use the cloud icon on Home or **Connect** in **Settings** under **Sync and backups**.

## Driving it with Playwright

Run `.agents/skills/verify-c2tab/check.mjs run drive`.

Connect a fresh test profile, edit a bookmark and inspect the simulated app-data file. Open another profile and check the same link. Pause from the cloud menu and reload. Add a bookmark while paused and confirm the simulated file stays unchanged. Resume and confirm the bookmark uploads once. Cancel disconnect, then confirm it.

Suites — `google-drive.spec.mjs`, `backup-layout.spec.mjs`.

## Gotchas

The suites build temporary sites for online and offline authorization. They simulate Google consent, Drive and network faults. They do not verify a live Google account. Never use personal credentials.
