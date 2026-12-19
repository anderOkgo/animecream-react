import { vi } from 'vitest';
import { render, screen, waitFor, within, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
vi.mock('react-helmet-async', () => ({ Helmet: ({ children }) => <div data-testid="helmet">{children}</div> }));
vi.mock('../../../helpers/helpHttp', () => ({ default: { get: vi.fn(), put: vi.fn() } }));
vi.mock('../../../helpers/catalogStorage', () => ({ isAppOffline: vi.fn() }));
import helpHttp from '../../../helpers/helpHttp';
import { isAppOffline } from '../../../helpers/catalogStorage';
import WhatsNew from '../WhatsNew';

const change = (id, extra = {}) => ({
  ids: [id],
  type: 'entered',
  series: { id: id * 10, name: `Series ${id}`, year: 2020, image: `img/${id}.jpg` },
  rank_before: null,
  rank_after: 20,
  replaced: null,
  in_catalog: true,
  ...extra,
});
const page = (days, next = null) => ({ success: true, data: { days, next } });
const day = (date, ...changes) => ({ date, changes });

const props = () => ({
  t: (k) => k,
  language: 'en',
  role: null,
  onBack: vi.fn(),
  onOpenSeries: vi.fn(),
  setGlobalMessage: vi.fn(),
});
const renderPage = (extra = {}) => {
  const p = { ...props(), ...extra };
  return { p, user: userEvent.setup(), ...render(<WhatsNew {...p} />) };
};
const row = (name) => screen.getByText(name).closest('li');

beforeEach(() => {
  vi.clearAllMocks();
  isAppOffline.mockReturnValue(false);
});

describe('WhatsNew', () => {
  it('lists the changes by day, links what is in the catalog, and goes back', async () => {
    const gone = change(2, { type: 'left', rank_before: 40, in_catalog: false, series: { id: 20, name: 'Series 2', image: null } });
    helpHttp.get.mockResolvedValue(page([day('2000-12-18', change(1), gone)]));
    const { p, user, container } = renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('loading');
    expect(await screen.findByRole('heading', { level: 2 })).toHaveTextContent('Monday, December 18, 2000');
    expect(container.querySelector('li img')).toHaveAttribute('src', 'img/1.jpg');
    expect(within(row('Series 2')).getByText('S2')).toBeInTheDocument();
    expect(within(row('Series 2')).queryByRole('button')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Series 1' }));
    expect(p.onOpenSeries).toHaveBeenCalledWith(10);
    await user.click(screen.getByRole('button', { name: 'newsBack' }));
    expect(p.onBack).toHaveBeenCalled();
    expect(screen.queryByText('newsHide')).not.toBeInTheDocument();
    expect(screen.queryByText('newsSeeMore')).not.toBeInTheDocument();
    expect(screen.getByTestId('helmet').querySelector('link[rel=canonical]').href).toBe('https://animecream.com/novedades');
  });

  it('loads older days, and keeps the button when that fails', async () => {
    helpHttp.get.mockResolvedValueOnce(page([day('2026-12-18', change(1))], '2026-12-18'));
    const { user } = renderPage();
    const more = await screen.findByText('newsSeeMore');
    helpHttp.get.mockResolvedValueOnce({ err: { message: 'x' } });
    await user.click(more);
    expect(await screen.findByText('errorLoadingData')).toBeInTheDocument();
    expect(screen.getByText('Series 1')).toBeInTheDocument();
    helpHttp.get.mockResolvedValueOnce(page([day('2026-11-30', change(3))]));
    await user.click(screen.getByText('newsSeeMore'));
    expect(await screen.findByText('Series 3')).toBeInTheDocument();
    expect(helpHttp.get.mock.calls.at(-1)[0]).toMatch(/before=2026-12-18$/);
    expect(screen.getByText('Series 1')).toBeInTheDocument();
    expect(screen.queryByText('newsSeeMore')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('says when there are no changes, and when there is no connection', async () => {
    helpHttp.get.mockResolvedValue(page([]));
    renderPage().unmount();
    renderPage();
    expect(await screen.findByText('newsNoChanges')).toBeInTheDocument();
    helpHttp.get.mockResolvedValue({ err: { message: 'Offline' } });
    isAppOffline.mockReturnValue(true);
    renderPage();
    expect(await screen.findByText('newsNeedConnection')).toBeInTheDocument();
  });

  it('lets the admin hide and show a line, and says when that fails', async () => {
    helpHttp.get.mockResolvedValue(
      page([day('2026-12-18', { ...change(1), hidden: false }, { ...change(2), hidden: true })])
    );
    const { p, user } = renderPage({ role: 'admin' });
    await waitFor(() => expect(row('Series 2')).toHaveClass('news-item-hidden'));
    expect(helpHttp.get.mock.calls[0][0]).toMatch(/changes\/all$/);

    helpHttp.put.mockResolvedValueOnce({ err: { message: 'Nope' } });
    await user.click(screen.getByText('newsHide'));
    expect(p.setGlobalMessage).toHaveBeenCalledWith({ type: 'error', error: 'Nope', fallbackKey: 'errorUnknown' });
    expect(row('Series 1')).not.toHaveClass('news-item-hidden');

    helpHttp.put.mockResolvedValue({ success: true });
    await user.click(screen.getByText('newsHide'));
    expect(helpHttp.put.mock.calls.at(-1)[1].body).toEqual({ ids: [1], hidden: true });
    await waitFor(() => expect(row('Series 1')).toHaveClass('news-item-hidden'));
    await user.click(within(row('Series 2')).getByText('newsShow'));
    await waitFor(() => expect(row('Series 2')).not.toHaveClass('news-item-hidden'));
  });

  it('asks again when the session turns out to be the admin, and ignores the first answer', async () => {
    let first;
    helpHttp.get.mockReturnValueOnce(new Promise((resolve) => (first = resolve)));
    const { p, rerender } = renderPage();
    helpHttp.get.mockResolvedValueOnce(page([day('2026-12-18', change(2))]));
    rerender(<WhatsNew {...p} role="admin" />);
    expect(await screen.findByText('Series 2')).toBeInTheDocument();
    await act(async () => first(page([day('2026-12-18', change(1))])));
    expect(screen.queryByText('Series 1')).not.toBeInTheDocument();
  });
});
