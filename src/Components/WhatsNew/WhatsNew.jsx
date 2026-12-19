import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { isAppOffline } from '../../helpers/catalogStorage';
import { NEWS_PATH, fetchDays, sendVisibility, lineText, dayText, initials } from './newsData';
import './WhatsNew.css';

const URL = `https://animecream.com${NEWS_PATH}`;

const NewsHead = ({ t }) => {
  const title = `${t('whatsNew')} | AnimeCream`;
  const description = t('newsDescription');
  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={URL} />
      <link rel="alternate" hrefLang="es" href={URL} />
      <link rel="alternate" hrefLang="en" href={URL} />
      <link rel="alternate" hrefLang="x-default" href={URL} />
      <meta property="og:url" content={URL} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta name="twitter:url" content={URL} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
    </Helmet>
  );
};

const NewsItem = ({ t, change, isAdmin, onOpenSeries, onToggle }) => {
  const { series } = change;
  return (
    <li className={`news-item${change.hidden ? ' news-item-hidden' : ''}`}>
      {series.image ? (
        <img className="news-image" src={series.image} alt="" width="40" height="58" loading="lazy" />
      ) : (
        <span className="news-image news-initials" aria-hidden="true">
          {initials(series.name)}
        </span>
      )}
      <div className="news-text">
        {change.in_catalog ? (
          <button type="button" className="news-name" onClick={() => onOpenSeries(series.id)}>
            {series.name}
          </button>
        ) : (
          <span className="news-name">{series.name}</span>
        )}
        <p className="news-line">{lineText(t, change)}</p>
      </div>
      {isAdmin && (
        <button type="button" className="news-btn" onClick={() => onToggle(change)}>
          {t(change.hidden ? 'newsShow' : 'newsHide')}
        </button>
      )}
    </li>
  );
};

/** The history of the ranking, by day (SPEC §8.3). The admin also sees the hidden changes. */
const WhatsNew = ({ t, language, role, onBack, onOpenSeries, setGlobalMessage }) => {
  const isAdmin = role === 'admin';
  const [days, setDays] = useState([]);
  const [next, setNext] = useState(null);
  const [status, setStatus] = useState('loading'); // a text key, or null when there is nothing to say

  const failure = () => (isAppOffline() ? 'newsNeedConnection' : 'errorLoadingData');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setStatus('loading');
      const page = await fetchDays(null, isAdmin);
      if (cancelled) return;
      if (!page) return setStatus(failure());
      setDays(page.days);
      setNext(page.next);
      setStatus(page.days.length === 0 ? 'newsNoChanges' : null);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  const loadMore = async () => {
    setStatus('loading');
    const page = await fetchDays(next, isAdmin);
    if (!page) return setStatus(failure());
    setDays((shown) => [...shown, ...page.days]);
    setNext(page.next);
    setStatus(null);
  };

  const toggle = async (change) => {
    const hidden = !change.hidden;
    const answer = await sendVisibility(change.ids, hidden);
    if (answer?.err) {
      setGlobalMessage({ type: 'error', error: answer.err.message, fallbackKey: 'errorUnknown' });
      return;
    }
    const update = (c) => (c.ids[0] === change.ids[0] ? { ...c, hidden } : c);
    setDays((shown) => shown.map((day) => ({ ...day, changes: day.changes.map(update) })));
  };

  return (
    <article className="news">
      <NewsHead t={t} />
      <header className="news-header">
        <button type="button" className="news-back" onClick={onBack} aria-label={t('newsBack')}>
          ←
        </button>
        <h1>{t('whatsNew')}</h1>
      </header>
      {days.map((day) => (
        <section key={day.date}>
          <h2>{dayText(day.date, language)}</h2>
          <ul>
            {day.changes.map((change) => (
              <NewsItem
                key={change.ids[0]}
                t={t}
                change={change}
                isAdmin={isAdmin}
                onOpenSeries={onOpenSeries}
                onToggle={toggle}
              />
            ))}
          </ul>
        </section>
      ))}
      {status && (
        <p className="news-status" role="status">
          {t(status)}
        </p>
      )}
      {next && status !== 'loading' && (
        <button type="button" className="news-btn news-more" onClick={loadMore}>
          {t('newsSeeMore')}
        </button>
      )}
    </article>
  );
};

export default WhatsNew;
