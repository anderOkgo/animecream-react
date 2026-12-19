import { noticeText } from './newsData';
import './WhatsNew.css';

/** The strip above the catalog: what changed since the last visit (SPEC §8.3). */
const NewsNotice = ({ t, notice, onOpen, onClose }) =>
  notice && (
    <div className="news-notice" role="status">
      <span className="news-notice-text">{noticeText(t, notice)}</span>
      <button type="button" className="news-notice-open" onClick={onOpen}>
        {t('newsSee')}
      </button>
      <button type="button" className="news-notice-close" onClick={onClose} aria-label={t('close')}>
        ×
      </button>
    </div>
  );

export default NewsNotice;
