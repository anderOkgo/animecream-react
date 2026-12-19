# What's new: notice on entry, history page and the question on a replacement

**Date:** 2026-12-19 · **Branch:** `feature/20261219-animecream-whats-new` · **Released in:** https://animecream.com, 2026-12-19, from the branch (PR #18, `sw.js` 3.3.39)
**Implements:** `module-docs/apps/animecream/SPEC.md` v0.9 — §8.3, §8.6; `design/News.dc.html`,
`design/Replace.dc.html`, and the notice and tag in `design/Main.dc.html`
**Change ID:** `20261219-animecream-whats-new` (the same in `module-data` and `module-api`)

## Summary
- A strip above the catalog tells who comes back what changed since their last visit.
- `/novedades` keeps the history by day, also from a toolbar button. The admin can hide and show each line there.
- Series that entered in the last 14 days carry a "New" tag.
- When an edit changes the name of a series, saving asks whether it is another series or a corrected name.

## Critical constraints discovered
- **The catalog stays mounted behind the page** (hidden), to keep its filters. Its pager writes to the app's history
  by itself when the data changes, and that entry closed the page. The catalog gets a `pushHistory` that does nothing
  while the page is open.
- **The cached catalog can have the replaced series under the same id**, and on a genre address it is not even
  refreshed. A series opened from the page is asked to the API (`loadFresh`), unless offline.
- Going back to the app's first entry restores the initial catalog, so opening a series from the page pushes its own
  entry (`series`) instead of going back.
- An edit opens in JSON mode in the real app, because the panel is already mounted.

## Decisions
- **The page is an entry of `useNavigationHistory`** (`news`), so the device's back button closes it. Arriving at
  `/novedades` opens it over the first entry. `useWhatsNew` keeps the address in step.
- **The notice depends on `localStorage.whats_new_last_id`.** It is written on the first visit, when there is nothing
  to tell, and when the notice or the page is opened or closed.
- **`newsData.js`, not `whatsNew.js`:** on Windows it is the same name as `WhatsNew.jsx` for the resolver, which
  loaded the helper in place of the component.
- An error other than being offline shows the existing "error loading data" text: the spec names only the offline one.

## Bugs found during development
- **Two older Tab suites made the real summary request** once Tab asked for it on mounting. Locally they passed; in
  the CI the answer sometimes came after the file had ended, and Vitest failed the run with every test green. They now
  mock `helpHttp`, as a suite that renders `Tab` must. Tests only: the released bundle does not change.

## Files
- New: `src/Components/WhatsNew/` (`newsData.js` texts, address and requests; `NewsNotice.jsx`; `WhatsNew.jsx`),
  `src/hooks/useWhatsNew.js`, `src/Components/Admin/ReplaceDialog.jsx`, `test/e2e/whats-new.spec.js`.
- Modified: `Tab.jsx`, `Home.jsx`, `Card.jsx`, `CardRow.jsx`, `AdminPanel.jsx`, `seriesData.js` (`isRenamed`),
  `useLanguage.js`, `sitemap.xml`, `sw.js`, `docs/SPECIFICATION.md`, and `playwright.config.js` (one worker: the
  specs share one database and saw each other's series).

## Verification
- `npm run lint` and `npm run build` pass. `npm run test:cov`: 54 files, 597 tests, **100%** on the four metrics.
- Playwright against the local API and database: the five existing tests pass, and the new one (the whole story, at
  390 × 844, in Spanish: first visit, notice, page, card, back, direct address, offline, cancel, replace, hide, show).
- Screens compared with the prototype.

## Release and rollback
Last of the three: after the table and the API. With the old API the summary fails and the app opens as today, but a
replacement would be saved as a plain edit. `sw.js` is already at 3.3.39, so release with
`npm run seed && npm run build && npm run up`. Rollback: revert the PR and deploy.

## Post-deploy checklist
- `/novedades` opens directly ("No changes yet" until the first change) and from the toolbar button.
- After the next real edit of the ranking: the line on the page, and the notice on a device that had entered before.

## Version history
| Date | Change |
|---|---|
| 2026-12-19 | PR #18 merged. The owner tested it in production with real edits |
| 2026-12-19 | Deployed (`version.json` 9316703). `npm run smoke` 7/7. In a browser: `/novedades` opens directly and says there are no changes yet, goes back to the catalog, and opens from the toolbar. Still to see with the first real edit: a line and the notice |
| 2026-12-19 | Built and verified locally |
