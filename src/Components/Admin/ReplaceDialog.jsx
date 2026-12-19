import { useEffect, useRef } from 'react';
import { fill } from '../WhatsNew/newsData';

/** Asked when an edit changes the name: another series, or a corrected name? (SPEC §8, D12) */
const ReplaceDialog = ({ t, from, to, keepsImage, onAnswer, onCancel }) => {
  const dialogRef = useRef(null);
  useEffect(() => dialogRef.current.focus(), []);

  return (
    <div className="replace-overlay">
      <div
        className="replace-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="replace-title"
        tabIndex={-1}
        ref={dialogRef}
        onKeyDown={(e) => e.key === 'Escape' && onCancel()}
      >
        <h2 id="replace-title">{t('askReplaceTitle')}</h2>
        <p>{fill(t('askReplaceText'), { from, to })}</p>
        {keepsImage && <p className="replace-image">{t('askReplaceImage')}</p>}
        <button type="button" className="replace-yes" onClick={() => onAnswer(true)}>
          {t('askReplaceYes')}
        </button>
        <button type="button" className="replace-no" onClick={() => onAnswer(false)}>
          {t('askReplaceNo')}
        </button>
        <button type="button" onClick={onCancel}>
          {t('cancel')}
        </button>
      </div>
    </div>
  );
};

export default ReplaceDialog;
