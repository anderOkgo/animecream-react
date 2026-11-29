# AdminPanel below complexity 10

**Date:** 2026-11-29 · **Branch:** `refactor/20261129-adminpanel-complexity`
**Implements:** no app SPEC change (a refactor: nothing a user sees changes). Playbook §4 rule 9
(complexity cap with a ratchet), first file brought under 10 after `20261129-complexity-cap`.
**Change ID:** `20261129-adminpanel-complexity`

## Summary
`src/Components/Admin/AdminPanel.jsx` had the highest function complexity of the three fronts: 51
for the component's render, 35 for `handleSubmit`, 27 and 23 for the two readers of a series. Its
code is split into three files beside it, unchanged in behavior; the highest function in the Admin
folder is now 9, and `AdminPanel.jsx` leaves the ESLint ceiling list (it was capped at 51).

## Context
The render was 51 because of about 30 `t('key') || 'Fallback'` and the nested ternaries of the
submit button. `handleSubmit` repeated, after each of its seven requests, the same "moved on to
another series?", "failed?", "reset loading, proc and the submitting flag" block. The two readers
(`createJsonFromSeriesData`, `loadFormFromSeriesData`) chained `||` over the API's alternative field
names.

## Decisions
- **D1 — The tests pin the behavior, and none was changed.** The three AdminPanel test files drive
  the panel through the DOM and mock HTTP: every request of an update and a create, each failure,
  the "moved on meanwhile" check after every request, the timers, and the built-in labels. They
  passed before and after without an edit (playbook §3, refactoring: pin, change, prove).
- **D2 — Three files, by kind of code:**
  - `seriesData.js`: pure functions. Reading a series in the API's shapes (`seriesToJsonText`,
    `seriesToForm`), the empty form, what a submit sends, and the comparisons that decide whether
    genres and titles changed. `firstTruthy(...)` returns what `a || b || c` returned.
  - `seriesSubmit.js`: the requests of a submit, in their order. Each goes through one `step` the
    panel gives, which owns the "moved on / failed" handling, so it is written once.
  - `SeriesFields.jsx`: the form's parts (mode toggle, form fields, JSON field, image field). The
    markup and the ids, names and attributes the tests and Playwright use are unchanged.
- **D3 — `label(key, fallback)`** in the panel replaces each `t(key) || fallback`; the places that
  used `t(key)` with no fallback (button titles, `imageRequiredToCreate`) still do.
- **D4 — One `await` over the ternary** that picks update or create. With an `await` in each arm,
  V8's coverage counted the `if` after it with a negative "else" count (`[14, -5]`) although the
  line after it ran 13 times, and branch coverage fell to 99.94%. The rewrite is equivalent.

## Discarded alternatives
- **A custom hook (`useSeriesSubmit`)** for the submit: it would move the refs and setters out of
  the panel too, a larger change than the complexity needed.
- **Raising the ceiling or disabling the rule for this file:** the point of the ratchet is that a
  ceiling only goes down.

## Bugs found during development
- **B1 — Demographic id 0 (caught in review of the first draft, not shipped).** The first
  `demographyIdOf` returned a matched demographic's id as is; the old code turned a falsy id into 1.
  Fixed to `named?.id || 1` before any test run.

## Verification
- Baseline before the change: `npx vitest run src/Components/Admin src/Components/Tab` → 8 files,
  109/109.
- After: the same run → 109/109; `npm run test:cov` → 50 files, 547/547, coverage 100% on every
  metric (the thresholds in `vite.config.js` pass, exit 0).
- `npm run lint` exit 0 with `AdminPanel.jsx` removed from the ceiling list. Complexity of every
  function in `src/Components/Admin` (ESLint `complexity` at 1, read from JSON): highest 9
  (`fetchAndShowSeries`), the component 6.
- Negative control: synthetic code piped through `npx eslint --stdin --stdin-filename
  src/Components/Admin/AdminPanel.jsx` at complexity 10 passes, at 11 fails.
- `npm run build` exit 0.
- Fresh-context review (a separate agent, reading old against new function by function, the DOM
  included): no behavior difference for any input a user or the API can produce. One harmless
  difference on inputs that already throw: for a series the form reader cannot read (a title whose
  `name` is a number, or a numeric `demographic_name`), the old code had set the original genres
  (and maybe titles) before throwing; the new one computes first and sets none. Both then retry on
  the card's data, throw again and end the load the same way; the next load overwrites the originals.
- Playwright, on this branch against the local stack: `animecream-mariadb` container, `module-api`
  rebuilt (`npm run build`) and started with `EMAILHOST=invalid.example.invalid node dist/index.js`
  (`/health` UP, uptime 23 s, the new process on port 3001). `npm run test:e2e` → 5/5 in 23.5 s,
  `admin.spec.js` included (logs in, opens the Admin tab, creates a series through the form; its
  `afterEach` deletes it through the API). The API was stopped afterwards.

## Files created / modified
- `src/Components/Admin/AdminPanel.jsx` — state, effects, the submit's flow and the layout.
- `src/Components/Admin/seriesData.js` (new), `seriesSubmit.js` (new), `SeriesFields.jsx` (new).
- `.eslintrc.cjs` — `AdminPanel.jsx` removed from the per-file ceilings.

## Pending / out of scope
- The other files on the ceiling list (`ListManager.jsx` 35, `Home.jsx` 34, …), each in its own
  change.

## Version history
| Date | State | Proof |
|---|---|---|
| 2026-11-29 | Built on the branch (`9c37410`): unit 547/547 at 100 %, lint, build, Playwright 5/5 local; CI green on `9c37410`; PR #15 open | commands above |
| 2026-11-29 | Deployed to production from the branch at the owner's request, for the owner's test before the merge (`npm run bup`: seed 512 series, 0 stale; `sw.js` 3.3.36 → 3.3.37; "No error found"). Before: `/version.json` commit `3b6ac09`, branch `feature/20261120-cyfer-v2`, `sw.js` 3.3.36 | `/version.json` commit `9c37410`, branch `refactor/20261129-adminpanel-complexity`, `dirty: true` (the `sw.js` bump, committed right after); the page loads `index-16f9d235.js`, the bundle just built; `sw.js` 3.3.37. Rollback: `npm run bup` from `main` |
| 2026-11-29 | The owner tested the Admin panel in production: works as before ("quedó perfecto"). CI green on `94c5795`; PR #15 merged with a merge commit (`ca50c7d`), authorized by the owner naming the PR. `main` has no change under `src` or `public` against the deployed `94c5795`, so production already matches `main`: no redeploy | `gh pr view 15` shows `MERGED`; `git diff --stat 94c5795 ca50c7d -- src public` is empty |
