import { useState } from 'react';
import './CardRow.css';
import { useTextToSpeech } from '../../hooks/useTextToSpeech';
import { readOptions } from '../../helpers/optionsCache';

/** The series entered the ranking in the last 14 days (SPEC §8.3). */
const NewTag = ({ t, show }) => show && <span className="tag new-tag">{t('newsTag')}</span>;

export default function CardRow({
  el,
  t,
  language,
  realNumber = null,
  onFilterChange,
  onDelete,
  role,
  onEdit,
  onAddToList,
  isNew = false,
}) {
  let {
    production_name,
    production_year,
    production_description,
    production_description_en,
    production_ranking_number,
    production_image_path,
    genre_names,
    demographic_name,
    production_number_chapters,
  } = el;

  // Use real number if provided, otherwise use the original ranking number
  const displayNumber = realNumber !== null ? realNumber : production_ranking_number;

  // Seleccionar la descripción según el idioma
  const description =
    language === 'en' && production_description_en ? production_description_en : production_description;

  // Text-to-speech functionality
  const { isSpeaking, toggle } = useTextToSpeech();

  // Estado de confirmación al agregar a lista
  const [added, setAdded] = useState(false);

  const handleAddClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onAddToList && !added) {
      const seriesId = el.id || production_ranking_number;
      const success = onAddToList({ id: seriesId, name: production_name });
      if (success) {
        setAdded(true);
        setTimeout(() => setAdded(false), 1500);
      }
    }
  };

  // Determine the language for speech synthesis
  const speechLanguage = language === 'en' ? 'en-US' : 'es-ES';

  const slugify = (str) =>
    str.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '-');

  // Filter handlers
  const handleYearClick = (e) => {
    e.stopPropagation();
    if (onFilterChange && production_year) {
      navigator.clipboard?.writeText(`${window.location.origin}/${production_year}`);
      const requestData = {
        method: 'POST',
        body: {
          production_year: production_year.toString(),
          production_ranking_number: 'ASC',
        },
      };
      onFilterChange(requestData);
    }
  };

  const handleEpisodesClick = (e) => {
    e.stopPropagation();
    if (onFilterChange && production_number_chapters) {
      const requestData = {
        method: 'POST',
        body: {
          production_number_chapters: production_number_chapters.toString(),
          production_ranking_number: 'ASC',
        },
      };
      onFilterChange(requestData);
    }
  };

  const handleDemographicClick = (e) => {
    e.stopPropagation();
    if (onFilterChange && demographic_name) {
      // Only for the slug: any cached list will do, however old (G6)
      const cached = readOptions('demographics', { fresh: false }) || [];
      const match = cached.find(
        (d) => d.name && d.name.toLowerCase() === demographic_name.toLowerCase()
      );
      const slug = match?.slug || match?.name?.toLowerCase().replace(/\s+/g, '-') || demographic_name.toLowerCase().replace(/\s+/g, '-');
      navigator.clipboard?.writeText(`${window.location.origin}/${slug}`);
      const requestData = {
        method: 'POST',
        body: {
          demographic_name: slug,
          production_ranking_number: 'ASC',
        },
      };
      onFilterChange(requestData);
    }
  };

  const handleGenreClick = (e, genreName) => {
    e.stopPropagation();
    if (onFilterChange && genreName) {
      navigator.clipboard?.writeText(`${window.location.origin}/${slugify(genreName.trim())}`);
      const requestData = {
        method: 'POST',
        body: {
          genre_names: genreName.trim(),
          production_ranking_number: 'ASC',
        },
      };
      onFilterChange(requestData);
    }
  };

  const handleEditClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onEdit) {
      onEdit(el);
    }
  };

  return (
    <div className="card">
      {role === 'admin' && (
        <button
          type="button"
          className="card-edit-btn"
          onClick={handleEditClick}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          title={t('edit') || 'Editar'}
          aria-label={t('edit') || 'Editar serie'}
        >
          ✎
        </button>
      )}
      <button
        type="button"
        className={`card-add-to-list-btn ${role === 'admin' ? 'with-edit' : 'no-edit'}${added ? ' added' : ''}`}
        onClick={handleAddClick}
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        title={t('addToList') || 'Add to List'}
        aria-label={t('addToList') || 'Add to List'}
      >
        {added ? '✓' : '+'}
      </button>
      <button
        type="button"
        className="card-close-btn"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (onDelete) {
            onDelete();
          }
        }}
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        title={t('close') || 'Cerrar'}
        aria-label={t('close') || 'Cerrar tarjeta'}
      >
        ×
      </button>
      <div className="tabs">
        <input
          className="radiotab"
          name={`tab-${production_ranking_number}`}
          type="radio"
          id={`tabone-${production_ranking_number}`}
          defaultChecked="checked"
        />
        <label className="label" htmlFor={`tabone-${production_ranking_number}`}>
          {t('info')}
        </label>
        <div className="panel">
          <div id="section1" className="tab-section">
            <div className="section-content">
              <img
                // eslint-disable-next-line react/no-unknown-property -- fetchPriority is a real DOM attribute, just newer than this eslint-plugin-react release's known-properties list
                fetchPriority="high"
                width="140"
                height="210"
                src={production_image_path}
                alt="Image"
                className="img-card"
              />
              <div className="section-details">
                <h2>{`#${displayNumber}. ${production_name}`}</h2>
                <hr />
                <p className="production-desc">{description}</p>
                <div className="tags">
                  <span
                    className="tag year"
                    onClick={handleYearClick}
                    title={t('filterByYear') || 'Filter by year'}
                  >
                    {`${production_year}`}
                  </span>
                  <span
                    className="tag ep"
                    onClick={handleEpisodesClick}
                    title={t('filterByEpisodes') || 'Filter by episodes'}
                  >
                    {`${production_number_chapters} Ep`}
                  </span>
                  <NewTag t={t} show={isNew} />
                  <span
                    className="tag"
                    onClick={handleDemographicClick}
                    title={t('filterByDemographic') || 'Filter by demographic'}
                  >
                    {demographic_name}
                  </span>
                  {(genre_names || '').split(',').filter(Boolean).map((genre) => (
                    <span
                      className="tag"
                      key={genre}
                      onClick={(e) => handleGenreClick(e, genre)}
                      title={t('filterByGenre') || 'Filter by genre'}
                    >
                      {t(genre)}
                    </span>
                  ))}
                  <button
                    className={`tag read-aloud-tag ${isSpeaking ? 'speaking' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggle(description, speechLanguage);
                    }}
                    title={isSpeaking ? t('stopReading') : t('readAloud')}
                  >
                    {isSpeaking ? '⏸' : '▶'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <input
          className="radiotab"
          name={`tab-${production_ranking_number}`}
          type="radio"
          id={`tabtwo-${production_ranking_number}`}
        />
        <label className="label tab-desc" htmlFor={`tabtwo-${production_ranking_number}`}>
          {t('cardDescription')}
        </label>
        <div className="panel">
          <div id="section2" className="tab-section">
            <h2>{production_name}</h2>
            <br />
            <p>{description}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
