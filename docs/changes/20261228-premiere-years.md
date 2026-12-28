# Fourteen premiere years corrected in the catalog

**Date:** 2026-12-28 · **Branch:** `fix/20261228-premiere-years`
**Implements:** nothing in the spec changes (data only)
**Change ID:** `20261228-premiere-years`

## Summary
A series' year is the year of its premiere. The 514 series were compared with AniList; 14 were wrong, mostly autumn
series saved with the year they ended. Corrected in production on 2026-12-28 with the owner's admin session
(`PUT /api/series/:id`, only `year`), at the owner's request.

| Id | Series | Was | Now |
|---|---|---|---|
| 27 | The Count of Monte Cristo | 2005 | 2004 |
| 88 | Ghost in the Shell: Stand Alone Complex | 2003 | 2002 |
| 124 | Blue seed | 1993 | 1994 |
| 185 | Magic Knight Rayearth | 1995 | 1994 |
| 247 | Full Metal Panic? Fumoffu | 2005 | 2003 |
| 250 | Skip Beat! | 2009 | 2008 |
| 256 | My little monster | 2013 | 2012 |
| 311 | Casshern Sins | 2009 | 2008 |
| 343 | School Rumble | 2005 | 2004 |
| 378 | The Seven Deadly Sins | 2015 | 2014 |
| 411 | Ninja Robots | 1986 | 1985 |
| 413 | Ronin Warriors | 1989 | 1988 |
| 456 | Gamba's Adventure | 1976 | 1975 |
| 463 | Freedom | 2007 | 2006 |

## Notes
- In this repo only `src/helpers/initialData.js` changes: it carries *Stand Alone Complex*. `npm run seed` matches by
  name and year, so without this the entry would stop being refreshed.
- Left on purpose: *Cyber Formula (Saga & Sin)* 1998 and *(11 & Zero)* 1994, entries that join two OVAs and carry the
  year of the second; *Macross Delta* 2015, the year of its preview.

## Verification
The public catalog before and after: 514 series, exactly 14 differences, all of them the year. Ranking unchanged.

## Release and rollback
The data and the seed are live (`sw.js` 3.3.42). Rollback: put the old years back from the table.

## Version history
| Date | Change |
|---|---|
| 2026-12-28 | Data corrected in production; seed updated in the branch |
| 2026-12-28 | PR [animecream-react#21](https://github.com/anderOkgo/animecream-react/pull/21), CI green. Deployed: `version.json` serves f25cdce, `sw.js` 3.3.42, `npm run smoke` 7/7. Merged by the owner's instruction (fdf7d63) |
