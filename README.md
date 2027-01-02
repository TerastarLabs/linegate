# Linegate

Keep agent docs on a budget. Linegate checks line limits on pull requests. Require its **Line budget** status so over-budget files need trimming before they merge.

By default, each `AGENTS.md` gets 50 lines. Each `CLAUDE.md` gets one line so it contains just `@AGENTS.md`, keeping instructions in one place. Set your own budgets for instructions, specs, and diagrams.

[Install on GitHub](https://github.com/apps/terastarlabs-linegate/installations/new) · [Setup guide](#deploy-and-install) · [Privacy](https://terastar.net/linegate/privacy)

## Configuration

Without `.github/linegate.yaml`, each `CLAUDE.md` has a one-line limit and each `AGENTS.md` has a 50-line limit, at any depth. Missing files are allowed. A config replaces these defaults entirely:

Based on Hermes Converse’s shared spec budget, this example allows 2,500 lines of prose and requires 250–500 lines of Mermaid diagrams across all specs:

```yaml
# .github/linegate.yaml
groups:
  - name: Specifications
    paths: ["specs/**/*.md"]
    lines: 2500
    mermaid: {min: 250, max: 500}
```

Each group's paths are repository-relative, case-sensitive globs: `*` matches within one path component, `**` matches across components, and `?` matches one character. Other glob syntax, including character classes, brace expansion, and backslash escapes, is not supported; those characters match literally. Matching files are counted together unless `perFile` is true. Groups may overlap and are evaluated independently. By default an empty group fails; set `optional` to true to allow it.

Budgets accept a number (a maximum) or an inclusive range such as `lines: {min: 500, max: 1000}`. Either bound can be omitted: `{min: 500}` has no maximum, and `{max: 1000}` has a minimum of zero. Bounds must be nonnegative integers, with `min <= max`. Ranges apply to the group's combined count, or to each matched file when `perFile` is true. Optional groups with no matching files are skipped even when a minimum is configured.

`lines` counts all lines unless `mermaid` is present. With `mermaid`, fenced Mermaid blocks, including their fences, are counted separately against that limit. Set `mermaid` to `null` for an unlimited Mermaid budget. Blank lines count, and a final newline does not add a line. When Mermaid is counted separately, unclosed fenced blocks fail the check. Files must be UTF-8 regular files and at most 1 MB each. The check fails if GitHub returns an incomplete repository tree.

Config and files are read from the PR head commit. Consequently, a PR can propose a budget change alongside its content; review config changes accordingly. The status is associated with the commit, and the same result applies if multiple PRs share that commit.

## Deploy and install

The TerastarLabs Worker is deployed at **https://linegate.terastar.net/**, with webhook **https://linegate.terastar.net/webhook**. Install [TerastarLabs Linegate](https://github.com/apps/terastarlabs-linegate/installations/new) on the repositories you want to check, then require **Line budget** from that app in your ruleset. Open or update a PR to trigger its first status.

1. Register a GitHub App with **Contents: read**, **Commit statuses: read and write**, and the **Pull request** event. Set its webhook to `https://YOUR-WORKER/webhook` and create a random webhook secret. Install it on the repositories to check.
2. Convert the app's private key to PKCS#8 (`openssl pkcs8 -topk8 -nocrypt -in downloaded.pem -out app.pkcs8.pem`). Keep the key and secret outside the repository.
3. The checked-in `wrangler.jsonc` targets the TerastarLabs account and `linegate.terastar.net`. For a separate instance, replace the account ID and route before deploying. Deploy with `npm run deploy`, then set `APP_ID`, `PRIVATE_KEY` and `WEBHOOK_SECRET` with `npx wrangler secret put`.
4. Open or update a pull request and verify the **Line budget** status. Require that status from the Linegate app in a ruleset if it should block merges.

A failing commit status shows the number of errors and the first error, limited to 140 characters. The complete per-group report is available in the webhook delivery response in the app’s Advanced settings. Redelivering an event re-evaluates the same commit and posts another status.

A failed webhook delivery is visible in the app's Advanced settings and can be redelivered. The Worker checks synchronously; large repositories may exceed Cloudflare's request limits because it fetches each matched file separately. Keep an existing check in place until Linegate is deployed, installed, and verified on the target repository.

## Development

Requires Node.js 24 or later. Run `npm ci`, then `npm test`. The homepage is a Hono JSX component in `src/homepage.tsx`. Tests use fake GitHub responses and do not replace an end-to-end check with an installed app.
