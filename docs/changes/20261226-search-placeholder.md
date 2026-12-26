# The catalog search says it accepts "," and "+"

**Date:** 2026-12-26 · **Branch:** `fix/20261226-search-placeholder` · **Released in:** 2026-12-26 (`sw.js` 3.3.41)
**Implements:** `module-docs/apps/animecream/SPEC.md`, catalog toolbar (copy only, no behavior change)
**Change ID:** `20261226-search-placeholder`

## Summary
The catalog search already combined terms (`,` = all of them, `+` = any of them, `helpers/searchUtils.js`), but its
placeholder only said "Search". It now says `Search by "," or "+"` / `Buscar por "," o "+"`, the same text as Finanz.

## Notes
- New key `searchPlaceholder`: `search` stays as it was because the advanced search button also uses it.
- The prototypes in `module-docs/apps/animecream/design/` have the same text. The live canvas was not republished.

## Verification
`TableSearch.test.jsx` and ESLint on the changed files. The full suite and the API were left out on purpose (owner):
only a text changes.

## Version history
| Date | Change |
|---|---|
| 2026-12-26 | Created |
| 2026-12-26 | PR [animecream-react#20](https://github.com/anderOkgo/animecream-react/pull/20) open, CI green. Deployed from the branch: `version.json` serves 5bcc9c0, `sw.js` 3.3.41, the live bundle has both texts, `npm run smoke` 7/7 |
| 2026-12-26 | Merged by the owner's instruction: PR animecream-react#20 (d971d13). Nothing to redeploy: only this document changed after 5bcc9c0 |
