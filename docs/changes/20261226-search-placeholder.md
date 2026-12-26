# The catalog search says it accepts "," and "+"

**Date:** 2026-12-26 · **Branch:** `fix/20261226-search-placeholder`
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
| 2026-12-26 | Created. Not deployed yet |
