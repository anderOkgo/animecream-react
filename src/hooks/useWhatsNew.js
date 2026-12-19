import { useState, useEffect, useCallback, useRef } from 'react';
import { NEWS_PATH, isNewsPath, readLastSeen, writeLastSeen, fetchSummary } from '../Components/WhatsNew/newsData';

const NO_IDS = [];
const hasNews = (summary) => summary.new_series > 0 || summary.top10_changes > 0;

/**
 * What's new (SPEC §8): the notice on entry, the ids with the "New" tag, and whether the page is open.
 * The page is an entry of the app's own history, so the device's back button closes it; arriving at
 * /novedades opens it over the first entry.
 */
export const useWhatsNew = (navigation) => {
  const [landed, setLanded] = useState(() => isNewsPath());
  const [notice, setNotice] = useState(null);
  const [newIds, setNewIds] = useState(NO_IDS);
  const latestIdRef = useRef(null);

  const view = navigation?.currentState?.type ?? 'initial';
  const isOpen = view === 'news' || (view === 'initial' && landed);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  /** The notice was opened or closed: it does not come back until there is another change. */
  const dismissNotice = useCallback(() => {
    setNotice(null);
    if (latestIdRef.current !== null) writeLastSeen(latestIdRef.current);
  }, []);

  // One small request when the app opens. If it fails, the app opens with no notice and no error.
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const lastSeen = readLastSeen();
      const summary = await fetchSummary(lastSeen);
      if (cancelled || !summary) return;
      setNewIds(summary.new_ids);
      latestIdRef.current = summary.latest_id;
      if (lastSeen !== null && hasNews(summary) && !isOpenRef.current) setNotice(summary);
      else writeLastSeen(summary.latest_id);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // The address follows the page; leaving it keeps the history entry and clears the address
  useEffect(() => {
    if (isOpen === isNewsPath()) return;
    window.history.replaceState(window.history.state, '', isOpen ? NEWS_PATH : '/');
  }, [isOpen]);

  const open = () => {
    dismissNotice();
    navigation.pushHistory('news');
  };

  const close = () => {
    if (view === 'news') navigation.goBack();
    else setLanded(false);
  };

  // The catalog stays mounted behind the page, and its pager writes to the history by itself when the
  // data changes: that entry would close the page. The function keeps its identity (effects depend on it).
  const pushHistory = navigation?.pushHistory;
  const pushFromCatalog = useCallback(
    (type, data) => {
      if (!isOpenRef.current) pushHistory(type, data);
    },
    [pushHistory]
  );
  const catalogNavigation = navigation && { ...navigation, pushHistory: pushFromCatalog };

  return { isOpen, open, close, notice, dismissNotice, newIds, catalogNavigation };
};
