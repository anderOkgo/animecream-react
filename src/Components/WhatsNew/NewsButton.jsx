import './WhatsNew.css';

/**
 * The toolbar button of What's new. Marked while there is a notice, and after it, so that people
 * learn where the page is: it looks selected and stays in view on a narrow screen (SPEC §8.3).
 */
const NewsButton = ({ t, isMarked, onClick }) => (
  <button className={`toolbar-btn${isMarked ? ' active news-marked' : ''}`} onClick={onClick}>
    {t('whatsNew')}
  </button>
);

export default NewsButton;
