import { vi } from 'vitest';
vi.mock('../../../helpers/helpHttp', () => ({ default: { get: vi.fn(), put: vi.fn() } }));
vi.mock('../../../services/auth.service', () => ({ default: { getCurrentUser: () => ({ token: 'abc' }) } }));
import helpHttp from '../../../helpers/helpHttp';
import * as news from '../newsData';

const TEXTS = {
  newsNotice: 'Since: {what}',
  newsFirstNotice: '14 days: {what}, in {button}',
  whatsNew: 'News',
  newsAnd: 'and',
  newsSeriesOne: '{n} serie',
  newsSeriesMany: '{n} series',
  newsTop10One: '{n} change',
  newsTop10Many: '{n} changes',
  newsEnters: 'enters {after}',
  newsReplaces: 'enters {after} for {name}',
  newsRises: 'rises {before} {after}',
  newsDrops: 'drops {before} {after}',
  newsLeaves: 'left {before}',
};
const t = (key) => TEXTS[key];

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe('the address', () => {
  it.each([['/novedades', true], ['/Novedades/', true], ['/', false], ['/novedades-2', false], ['/list/1', false]])(
    '%s → %s',
    (path, expected) => expect(news.isNewsPath(path)).toBe(expected)
  );
});

describe('the last change seen', () => {
  it('is null on the first visit, and for a stored text that is not an id', () => {
    expect(news.readLastSeen()).toBeNull();
    localStorage.setItem(news.LAST_SEEN_KEY, 'null');
    expect(news.readLastSeen()).toBeNull();
  });
  it('is read back, also 0', () => {
    news.writeLastSeen(0);
    expect(news.readLastSeen()).toBe(0);
  });
});

describe('the requests', () => {
  it('asks for the summary, with the last change seen when there is one', async () => {
    const data = { latest_id: 5, new_series: 0, top10_changes: 0, new_ids: [] };
    helpHttp.get.mockResolvedValue({ success: true, data });
    expect(await news.fetchSummary(null)).toBe(data);
    expect(await news.fetchSummary(0)).toBe(data);
    const urls = helpHttp.get.mock.calls.map(([url]) => url);
    expect(urls[0]).toMatch(/api\/series\/changes\/summary$/);
    expect(urls[1]).toMatch(/\/changes\/summary\?after=0$/);
  });

  it.each([[undefined], [{ err: { message: 'x' } }], [{ data: {} }]])('gives null for %j', async (answer) => {
    helpHttp.get.mockResolvedValue(answer);
    expect(await news.fetchSummary(1)).toBeNull();
    expect(await news.fetchDays(null, false)).toBeNull();
  });

  it('asks for the days: the visitor without a token, the admin for all of them with it', async () => {
    const data = { days: [], next: null };
    helpHttp.get.mockResolvedValue({ data });
    expect(await news.fetchDays(null, false)).toBe(data);
    await news.fetchDays('2026-12-01', true);
    expect(helpHttp.get.mock.calls[0]).toEqual([expect.stringMatching(/series\/changes$/)]);
    expect(helpHttp.get.mock.calls[1]).toEqual([
      expect.stringMatching(/series\/changes\/all\?before=2026-12-01$/),
      { token: 'Bearer abc' },
    ]);
  });

  it('sends the visibility of a line', () => {
    news.sendVisibility([1, 2], true);
    expect(helpHttp.put).toHaveBeenCalledWith(expect.stringMatching(/changes\/visibility$/), {
      body: { ids: [1, 2], hidden: true },
      token: 'Bearer abc',
    });
  });
});

describe('the texts', () => {
  it.each([
    [2, 1, 'Since: 2 series and 1 change'],
    [1, 0, 'Since: 1 serie'],
    [0, 3, 'Since: 3 changes'],
  ])('the notice of %i and %i', (new_series, top10_changes, text) => {
    expect(news.noticeText(t, { new_series, top10_changes })).toBe(text);
  });

  it('the notice of a first visit, with where to find them', () => {
    expect(news.noticeText(t, { first: true, new_series: 2, top10_changes: 0 })).toBe('14 days: 2 series, in News');
  });

  it.each([
    [{ type: 'entered', rank_after: 20 }, 'enters 20'],
    [{ type: 'replaced', rank_after: 20, replaced: 'Y $& {n}' }, 'enters 20 for Y $& {n}'],
    [{ type: 'moved', rank_before: 8, rank_after: 5 }, 'rises 8 5'],
    [{ type: 'moved', rank_before: 5, rank_after: 8 }, 'drops 5 8'],
    [{ type: 'left', rank_before: 40 }, 'left 40'],
  ])('the line of %j', (change, text) => expect(news.lineText(t, change)).toBe(text));

  it('the day, with its year only when it is another one', () => {
    const now = new Date(2026, 11, 19);
    expect(news.dayText('2026-12-18', 'es', now)).toBe('Viernes, 18 de diciembre');
    expect(news.dayText('2026-12-18', 'en', now)).toBe('Friday, December 18');
    expect(news.dayText('2025-12-18', 'en', now)).toBe('Thursday, December 18, 2025');
    expect(news.dayText('2000-01-01', 'en')).toContain('2000');
  });

  it('the initials', () => expect(news.initials(' silent  orchard three')).toBe('SO'));
});
