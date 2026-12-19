# A notice on the first visit, and the What's new button pointed out

**Date:** 2026-12-19 · **Branch:** `feature/20261219-animecream-first-visit-notice` · **Released in:** 2026-12-19 (`sw.js` 3.3.40)
**Implements:** `module-docs/apps/animecream/SPEC.md` v0.9.2 — §8.3, D13, N10, N10b, N10c; `design/Main.dc.html`
(tweak *Visit*)
**Change ID:** `20261219-animecream-first-visit-notice` (this repo only; the API does not change)

## Summary
- On a first visit the strip tells the series that entered in the last 14 days and where to find them later. It also
  reaches those who visited before the history existed. With no new series there is no notice.
- The toolbar button *What's new* is marked while there is a notice, and after it, until it is used or the app is
  reloaded. It looks selected and, on a phone, stays in view: it used to be out of sight after Top 250.

## Decisions
- **The count is `new_ids.length`**, which the summary already sends on a first visit; its own counts are 0 there.
- **`position: sticky; right: 0`** keeps the marked button in view without scrolling the toolbar, so the first buttons
  do not go out of sight. It covers part of Top 250 until the toolbar is scrolled or the mark goes.
- The mark lives in memory, not in `localStorage`: the notice is told once, and so is the place of the button.

## Files
- New: `src/Components/WhatsNew/NewsButton.jsx` and its test.
- Modified: `useWhatsNew.js`, `newsData.js`, `WhatsNew.css`, `Home.jsx`, `Tab.jsx`, `useLanguage.js`, `sw.js`
  (3.3.40), and the tests `newsData.test.js`, `Tab.news.test.jsx`, `test/e2e/whats-new.spec.js`.

## Verification
- `npm run lint` and `npm run build` pass. `npm run test:cov`: 55 files, 600 tests, **100%** on the four metrics.
- Playwright against the local API: the five existing tests and the one of What's new, which now includes another
  person's first visit (notice, button in view before and after the page, unmarked once used, no notice again).

## Release and rollback
This repo only: `npm run seed && npm run build && npm run up`. Rollback: revert the PR and deploy.

## Version history
| Date | Change |
|---|---|
| 2026-12-19 | Built and verified locally |
| 2026-12-19 | PR [animecream-react#19](https://github.com/anderOkgo/animecream-react/pull/19) open, CI green. Deployed: `version.json` served e55fc3b, `sw.js` 3.3.40 |
| 2026-12-19 | Production browser check and `npm run smoke` **not passed yet**: right after the deploy the host began to reset every connection from the home IP (all subdomains, HTTP and HTTPS), while the site answered 200 from nine other countries. Cause not confirmed; it began during the smoke run and two more browsers opened at the same time. Pending: repeat both, one at a time |
| 2026-12-19 | Checked in production from another network, one browser at a time: notice, marked button, page and unmarked button OK (the new series were simulated in the browser; the live answer has none today); `npm run smoke` 7/7 |
| 2026-12-19 | Merged by the owner's instruction: PR animecream-react#19 (6f38875). Nothing to redeploy: only this document changed after e55fc3b |
