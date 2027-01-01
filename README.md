# animecream-react

React (Vite) frontend for [animecream.com](https://animecream.com). Pure HTTP client of `module-api`'s `series` module — no server-side logic, no database.

## Development

```bash
npm install
npm run dev      # local dev server (vite)
npm run build    # production build -> dist/
npm run preview  # preview a production build locally
```

## Quality gates

```bash
npm run lint      # eslint src --ext js,jsx --max-warnings 0 (includes the complexity cap, see .eslintrc.cjs)
npm run test      # vitest run
npm run test:cov  # vitest run --coverage (100% thresholds, see vite.config.js)
npm run test:e2e  # Playwright, against a real local module-api -- see below
npm run smoke     # post-deploy check of the live site, read-only (scripts/smoke-check.mjs)
npm run parity    # offline catalog filter vs the API, local module-api only (scripts/offline-parity.mjs)
```

`lint`, `test:cov`, and `build` run in CI on every push/PR to `main` — see `.github/workflows/ci.yml`. `test:e2e` does **not** run in CI (no backend available there); it's local/manual only.

### Running the E2E suite

`test/e2e/` drives the real app in a real browser against a real running `module-api` instance — no mocking, same philosophy as `module-api`'s own E2E suite. Requires:

1. Docker Desktop running, with the `animecream-mariadb` container up (`docker ps` should show it).
2. `module-api` built and running locally: `cd ../module-api && npm run build && node dist/index.js` (listens on `http://localhost:3001`).
3. `npm run test:e2e` — this automatically starts the Vite dev server on port 5180 with `VITE_API_BASE_URL=http://localhost:3001/` (see `src/helpers/apiConfig.js`), overriding `set.json`'s production default.

The admin-login specs (`auth.spec.js`, `admin.spec.js`, `whats-new.spec.js`) need real credentials: copy `.env.e2e.local.example` to `.env.e2e.local` (gitignored) and fill in a real account. Without it, those specs are skipped automatically — the public catalog tests still run.

## Deploy

`npm run bup` refreshes the SEO seed (`npm run seed`, `scripts/sync-initial-data.mjs`), bumps the service-worker version (`scripts/bump-sw-version.cjs`), builds, and syncs the built assets to production over FTP (`com/db-sync-FTP-both.bat`, requires local FTP credentials). `npm run up` only does the FTP sync of the current build, with no version bump.

## Docs

- `docs/SPECIFICATION.md` — the generative design rules (how new code should be shaped to belong here).
- `docs/EXPERIENCE.md` — lessons learned in this repo.
- `docs/specification-roadmap.md` — the dated history of the effort to make the test suite an executable specification (all phases done; it mirrors the sibling `finan-react` and `module-api` roadmaps). It is history, not the current state: for that read `package.json`, `vite.config.js` and the CI workflow.
- `docs/changes/` — one doc per change.

## Working in this repo (people and AI agents)

This repo is part of the AnimeCream workspace (`D:\Proyectos`). Follow
`../module-docs/DEVELOPMENT-PROCESS.md` — Part E for the multi-repo rules,
Part D.1 for the workspace annex (environments, release, known traps).
What the project is, its commands and the E2E set-up are in the sections above (Development, Quality gates, Deploy).

### Conventions

- **Documentation and code comments must always be written in
  English**, regardless of the language used in conversation. This
  applies to README files, `docs/*.md`, inline code comments, and
  commit messages. Conversational replies to the user can stay in
  whatever language they use.
- Quality gates (CI: lint, `test:cov`, build): coverage thresholds are 100% (`vite.config.js`) and
  every function in `src` is capped at cyclomatic complexity 10, with a per-file ratchet for the
  files above 10 on 2026-11-29 (`.eslintrc.cjs`, playbook §4 rule 9). A ceiling is only lowered,
  never raised.

### Workflow

- Application specs live in `../module-docs/apps/<app>/SPEC.md`. This repo
  implements them; it never redefines the contract or the data model on its
  own. Only spec sections marked `AGREED` are implemented.
- Every non-trivial change has one doc: `docs/changes/<CHANGE-ID>.md`, where
  the change ID is `YYYYMMDD-short-name`. A change that comes from a spec
  reuses the ID from the spec's change log and states `Implements: SPEC vX.Y`.
- Before creating a change doc, search this repo's `docs/changes/` and the
  spec's change log; update an existing doc instead of creating a new one.
- **PR or `main`** (playbook E.12): a change that touches only Markdown
  (`*.md`) is committed straight to `main`. Anything else (code, scripts,
  config), even mixed with docs, goes through a branch and a PR that the
  owner merges. The docs of an open change go in its PR, before the merge.
  Check with `git diff --cached --name-only`.
