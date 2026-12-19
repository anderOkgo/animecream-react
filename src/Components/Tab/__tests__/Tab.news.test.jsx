import { vi } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Tab from '../Tab';
import { useNavigationHistory } from '../../../hooks/useNavigationHistory';

// What's new inside the app: the notice, the address, the history of the device and the catalog behind
vi.mock('../../Home/Home', () => ({
  default: ({ newsNotice, onShowNews, isNewsMarked, newIds, loadByIds, loadFresh, onSetOptReady, navigation }) => {
    onSetOptReady(vi.fn());
    return (
      <div data-testid="home" data-ids={newIds.join()} data-load={JSON.stringify(loadByIds)} data-fresh={String(loadFresh)}>
        {newsNotice}
        <button onClick={onShowNews} aria-pressed={isNewsMarked}>
          toolbar-news
        </button>
        <button onClick={() => navigation.pushHistory('pagination', { page: 2 })}>pager</button>
      </div>
    );
  },
}));
vi.mock('../../WhatsNew/WhatsNew', () => ({
  default: ({ onBack, onOpenSeries }) => (
    <div data-testid="news">
      <button onClick={onBack}>back</button>
      <button onClick={() => onOpenSeries(7)}>series-7</button>
    </div>
  ),
}));
vi.mock('../../Admin/AdminPanel', () => ({ default: () => null }));
vi.mock('../../MyLists/ListManager', () => ({ default: () => null }));
vi.mock('../../../helpers/helpHttp', () => ({ default: { get: vi.fn() } }));
import helpHttp from '../../../helpers/helpHttp';

const KEY = 'whats_new_last_id';
const summary = (latest_id, new_series = 0, top10_changes = 0, new_ids = []) => ({
  data: { latest_id, new_series, top10_changes, new_ids },
});
const App = () => {
  const navigation = useNavigationHistory();
  return (
    <Tab
      t={(k) => k}
      toggleLanguage={vi.fn()}
      saveLanguageAsDefault={vi.fn()}
      restoreLanguageDefault={vi.fn()}
      language="en"
      setProc={vi.fn()}
      role={null}
      navigation={navigation}
      setGlobalMessage={vi.fn()}
    />
  );
};
const start = async (path = '/') => {
  window.history.pushState(null, '', path);
  const result = render(<App />);
  await act(async () => {});
  return result;
};
const isMarked = () => screen.getByText('toolbar-news').getAttribute('aria-pressed') === 'true';
const isNews = () => screen.queryByTestId('news') !== null;
// pushHistory ignores a second push within 100 ms, and a back within 150 ms
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 200)));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});
afterEach(() => window.history.pushState(null, '', '/'));

describe('Tab, what is new', () => {
  it('says nothing on a first visit with no new series, and remembers the last change', async () => {
    helpHttp.get.mockResolvedValue(summary(9));
    await start();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(isMarked()).toBe(false);
    expect(localStorage.getItem(KEY)).toBe('9');
  });

  it('tells a first visit the new series, and marks the button until it is used', async () => {
    helpHttp.get.mockResolvedValue(summary(9, 0, 0, [3, 4]));
    await start();
    expect(screen.getByTestId('home')).toHaveAttribute('data-ids', '3,4');
    expect(screen.getByRole('status')).toHaveTextContent('newsFirstNotice');
    expect(isMarked()).toBe(true);
    expect(localStorage.getItem(KEY)).toBeNull();
    await userEvent.click(screen.getByText('newsSee'));
    expect(localStorage.getItem(KEY)).toBe('9');
    await settle();
    await userEvent.click(screen.getByText('back'));
    await waitFor(() => expect(isNews()).toBe(false));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(isMarked()).toBe(true);
    await settle();
    await userEvent.click(screen.getByText('toolbar-news'));
    expect(isNews()).toBe(true);
    expect(isMarked()).toBe(false);
  });

  it('says nothing, and moves on, when nothing to tell changed', async () => {
    localStorage.setItem(KEY, '5');
    helpHttp.get.mockResolvedValue(summary(9));
    await start();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(localStorage.getItem(KEY)).toBe('9');
  });

  it.each([[2, 0], [0, 1]])('shows the notice until it is closed (%i new, %i in the top 10)', async (series, top) => {
    localStorage.setItem(KEY, '5');
    helpHttp.get.mockResolvedValue(summary(9, series, top));
    await start();
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(localStorage.getItem(KEY)).toBe('5');
    await userEvent.click(screen.getByRole('button', { name: 'close' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(localStorage.getItem(KEY)).toBe('9');
  });

  it('opens the page from the notice, and gives the catalog back', async () => {
    localStorage.setItem(KEY, '5');
    helpHttp.get.mockResolvedValue(summary(9, 1));
    await start('/shounen');
    await userEvent.click(screen.getByText('newsSee'));
    expect(isNews()).toBe(true);
    expect(window.location.pathname).toBe('/novedades');
    expect(localStorage.getItem(KEY)).toBe('9');
    expect(screen.getByTestId('home')).not.toBeVisible();
    await settle();
    await userEvent.click(screen.getByText('back'));
    await waitFor(() => expect(isNews()).toBe(false));
    expect(window.location.pathname).toBe('/shounen');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('opens a series in the catalog, fresh from the API; going back returns to the page', async () => {
    helpHttp.get.mockResolvedValue({ err: { message: 'x' } });
    await start();
    await userEvent.click(screen.getByText('toolbar-news'));
    expect(localStorage.getItem(KEY)).toBeNull();
    await settle();
    await userEvent.click(screen.getByText('series-7'));
    expect(isNews()).toBe(false);
    expect(window.location.pathname).toBe('/');
    expect(screen.getByTestId('home')).toHaveAttribute('data-load', '[7]');
    expect(screen.getByTestId('home')).toHaveAttribute('data-fresh', 'true');
    await settle();
    act(() => window.history.back());
    await waitFor(() => expect(isNews()).toBe(true));
    expect(window.location.pathname).toBe('/novedades');
  });

  it('opens at /novedades without a notice, and closes to the catalog', async () => {
    localStorage.setItem(KEY, '5');
    helpHttp.get.mockResolvedValue(summary(9, 1));
    await start('/novedades');
    expect(isNews()).toBe(true);
    expect(localStorage.getItem(KEY)).toBe('9');
    await userEvent.click(screen.getByText('back'));
    expect(isNews()).toBe(false);
    expect(window.location.pathname).toBe('/');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('is not closed by the pager of the catalog behind it, which works again afterwards', async () => {
    helpHttp.get.mockResolvedValue(summary(9));
    await start('/novedades');
    const entries = window.history.length;
    act(() => screen.getByText('pager').click());
    expect(isNews()).toBe(true);
    expect(window.history.length).toBe(entries);
    await userEvent.click(screen.getByText('back'));
    act(() => screen.getByText('pager').click());
    expect(window.history.state).toMatchObject({ type: 'pagination' });
  });

  it('ignores an answer that comes after leaving', async () => {
    let answer;
    helpHttp.get.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { unmount } = await start();
    unmount();
    await act(async () => answer(summary(9)));
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});
