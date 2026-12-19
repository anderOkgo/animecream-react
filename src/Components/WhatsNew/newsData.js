// What's new (SPEC §8): the texts, the address and the requests of the ranking's history.
import helpHttp from '../../helpers/helpHttp';
import { seriesUrl, bearerToken } from '../Admin/seriesSubmit';

export const NEWS_PATH = '/novedades';
export const LAST_SEEN_KEY = 'whats_new_last_id';

export const isNewsPath = (pathname = window.location.pathname) => /^\/novedades\/?$/i.test(pathname);

/** The last change this device saw, or null on the first visit. */
export const readLastSeen = () => {
  const stored = localStorage.getItem(LAST_SEEN_KEY);
  return /^\d+$/.test(stored) ? Number(stored) : null; // /^\d+$/ rejects null too
};

export const writeLastSeen = (id) => localStorage.setItem(LAST_SEEN_KEY, String(id));

// Requests. An answer without the expected data counts as a failure: null.

/** C11: what changed after the last change seen, and the series that are new. */
export const fetchSummary = async (after) => {
  const answer = await helpHttp.get(seriesUrl(`changes/summary${after === null ? '' : `?after=${after}`}`));
  return Array.isArray(answer?.data?.new_ids) ? answer.data : null;
};

/** C10, or C12 for the admin: the days before a date (the latest ones without it). */
export const fetchDays = async (before, isAdmin) => {
  const url = seriesUrl(`changes${isAdmin ? '/all' : ''}${before ? `?before=${before}` : ''}`);
  const answer = await (isAdmin ? helpHttp.get(url, { token: bearerToken() }) : helpHttp.get(url));
  return Array.isArray(answer?.data?.days) ? answer.data : null;
};

/** C13: hides or shows the records behind one line. */
export const sendVisibility = (ids, hidden) =>
  helpHttp.put(seriesUrl('changes/visibility'), { body: { ids, hidden }, token: bearerToken() });

// Texts

/** Replaces each {name} of a translated text. */
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, name) => values[name]);

const counted = (t, n, one, many) => (n > 0 ? [fill(t(n === 1 ? one : many), { n })] : []);

/** `first`: the notice of a first visit, which also tells where to find them later. */
export const noticeText = (t, { new_series, top10_changes, first }) =>
  fill(t(first ? 'newsFirstNotice' : 'newsNotice'), {
    button: t('whatsNew'),
    what: [
      ...counted(t, new_series, 'newsSeriesOne', 'newsSeriesMany'),
      ...counted(t, top10_changes, 'newsTop10One', 'newsTop10Many'),
    ].join(` ${t('newsAnd')} `),
  });

const LINE_KEYS = { entered: 'newsEnters', replaced: 'newsReplaces', left: 'newsLeaves' };
const moveKey = (change) => (change.rank_after < change.rank_before ? 'newsRises' : 'newsDrops');

export const lineText = (t, change) =>
  fill(t(LINE_KEYS[change.type] ?? moveKey(change)), {
    before: change.rank_before,
    after: change.rank_after,
    name: change.replaced,
  });

/** "Viernes, 18 de diciembre"; with the year when it is not this one. The day comes already in Colombian time. */
export const dayText = (date, language, now = new Date()) => {
  const otherYear = date.slice(0, 4) !== String(now.getFullYear());
  const text = new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(otherYear && { year: 'numeric' }),
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
