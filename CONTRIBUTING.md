# Contribute to C2Tab

Start a branch from `main`. Use Node.js 22.18 or a newer 22.x release. Run `npm ci` and follow the [development guide](README.md#development).

## Check a change

1. Reproduce a bug with a failing test. Use synthetic bookmarks and a disposable browser profile.
2. Run `npm test` for lint, rule tests, type checks, architecture, the production build, Pages Functions and the static server.
3. Run `npm run check:browser` and `npm run check:browser -- --browser=webkit` after building. Native WebMCP runs in Chromium. WebKit covers the editor without the API.
4. For a visual change, check both languages, both themes and a phone viewport. Run `npm run check:screenshots` with Docker for the README images.
5. Describe the user action, expected result and checks in the pull request. Include screenshots for visible changes.

Use [verify-c2tab](.cursor/skills/verify-c2tab/SKILL.md) for focused checks and evidence. Add new browser specs to the [feature map](.cursor/skills/verify-c2tab/features/README.md).

## Readability

C2Tab adapts [InkTack's rules](https://github.com/hellojuantu/InkTack/tree/662d8e5/lint) for TypeScript, Vue and Pages Functions. [ESLint](eslint.config.mjs) checks scripts in Vue components. Vue templates keep their existing two-space layout.

Run `npm run lint:fix` for mechanical fixes. Review the diff. Run `npm run check:lint` after changing rules. The checks enforce the following conventions.

- Use four spaces in scripts, single quotes, braces for control flow and no semicolons at statement ends. Separate multiline blocks. Keep a ternary simple and on one line, up to 90 characters.
- Give required unused parameters a leading underscore. Preserve the cause when wrapping a caught error.
- Group packages before relative and `@/` imports. Preserve side effect and stylesheet order. Declare variables separately except for short coordinate pairs.
- Keep arguments together or put each on its own line. A final multiline callback or options object may follow inline arguments. Name a calculation with four operations, or two with three each.
- Name positional flags in calls with three or more arguments or multiple boolean literals.
- Use Vue bindings for rendered content. Follow the [ownership rules](AGENTS.md) for storage, dialogs and test servers.

[Object contract checks](lint/contracts.mjs) use TypeScript to find undeclared fields on known objects, repeated fallbacks and redundant guards in application modules and Pages Functions. Dynamic writes and unknown types limit what these checks can prove.

Run `npm run lint:review` to find local predicates whose callers always negate them. Keep positive type guards when TypeScript needs them for narrowing. The review is advisory.
