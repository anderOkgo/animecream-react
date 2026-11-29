# Complexity cap of 10 with a per-file ratchet

**Date:** 2026-11-29 · **Branch:** `chore/complexity-cap`
**Implements:** `module-docs/DEVELOPMENT-PROCESS-HISTORY.md`, proposal `20261129-playbook-v2.13-ub-mode` item 3 (not from an app SPEC: nothing a user sees changes)
**Change ID:** `20261129-complexity-cap`

## Summary
ESLint now fails any function in `src/` with cyclomatic complexity above 10. Eight files already had
functions above 10; each gets a ceiling at its own 2026-11-29 maximum, so existing debt cannot grow.
Lint configuration only: no source file changed.

## Context
The playbook proposal v2.13 item 3 takes the "no function above CRAP 10" rule. At 100 % coverage CRAP
equals cyclomatic complexity, so the built-in ESLint `complexity` rule measures it with no new tool.
This repo has the most debt of the three fronts: 18 functions above 10 (`AdminPanel.jsx` 51,
`ListManager.jsx` 35, `Home.jsx` 34).

## Decision
- Cap 10 for every file under `src/` (`complexity: ['error', 10]`, `.eslintrc.cjs`).
- Per-file ceilings at each file's 2026-11-29 maximum: `Components/Admin/AdminPanel.jsx` 51,
  `Components/MyLists/ListManager.jsx` 35, `Components/Home/Home.jsx` 34, `helpers/catalogStorage.js` 24,
  `Components/CardRow/CardRow.jsx` 22, `Components/Tab/Tab.jsx` 19, `App.jsx` 13, `helpers/helpHttp.js` 13.
- Lower a ceiling when a refactor lowers the file's maximum; remove the entry when it reaches 10.

## Discarded alternatives
- Refactor all functions above 10 now: too costly for working code, and a refactor is its own change.
- Plain file exemption: lets those files grow unchecked.

## Verification
- `npm run lint` exits 0 (re-run before commit).
- Negative control, synthetic code piped through `npx eslint --stdin --stdin-filename <path>`:
  `src/new-file.js` at complexity 11 fails; `AdminPanel.jsx` at 51 passes and at 52 fails;
  `App.jsx` at 14 fails.

## Files modified
| File | Change |
|---|---|
| `.eslintrc.cjs` | New `overrides`: cap 10 for `src/**`, eight per-file ceilings |

## Pending / out of scope
- Code: none.
- A dedicated refactor of the debt (starting with `AdminPanel.jsx`, `ListManager.jsx`, `Home.jsx`) is a
  candidate for a future change; not done here.
- The playbook v2.13 text lives in `module-docs`.

## Version history
| Date | State | Proof |
|---|---|---|
| 2026-11-29 | Built on `chore/complexity-cap` (`2dfc64e`): `npm run lint` exit 0, `npm test` 50 files, 547/547 | commands above |
| 2026-11-29 | CI `Lint, test, and build` green on `2dfc64e`; PR #14 merged with a merge commit (`0264619`), authorized by the owner naming the PR. Lint config only: nothing to deploy | `gh pr view 14` shows `MERGED` |
