# Project conventions

- **Documentation and code comments must always be written in
  English**, regardless of the language used in conversation. This
  applies to README files, `docs/*.md`, inline code comments, and
  commit messages. Conversational replies to the user can stay in
  whatever language they use.

# Development process

This repo is part of the Animecream workspace (`D:\Proyectos`). Follow
`../module-docs/DEVELOPMENT-PROCESS.md` — Part E for the multi-repo rules,
Part D.1 for the workspace annex (environments, release, known traps).

- Application specs live in `../module-docs/apps/<app>/SPEC.md`. This repo
  implements them; it never redefines the contract or the data model on its
  own. Only spec sections marked `AGREED` are implemented.
- Every non-trivial change has one doc: `docs/changes/<CHANGE-ID>.md`, where
  the change ID is `YYYYMMDD-short-name`. A change that comes from a spec
  reuses the ID from the spec's change log and states `Implements: SPEC vX.Y`.
- Before creating a change doc, search this repo's `docs/changes/` and the
  spec's change log; update an existing doc instead of creating a new one.
- Quality gates (CI: lint, `test:cov`, build): coverage thresholds are 100% (`vite.config.js`) and
  every function in `src` is capped at cyclomatic complexity 10, with a per-file ratchet for the
  files above 10 on 2026-11-29 (`.eslintrc.cjs`, playbook §4 rule 9). A ceiling is only lowered,
  never raised.
- **PR or `main`** (playbook E.12): a change that touches only Markdown
  (`*.md`) is committed straight to `main`. Anything else (code, scripts,
  config), even mixed with docs, goes through a branch and a PR that the
  owner merges. The docs of an open change go in its PR, before the merge.
  Check with `git diff --cached --name-only`.
