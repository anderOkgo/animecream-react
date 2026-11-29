// The parts of AdminPanel's form. `label(key, fallback)` is the translation, or the built-in text
// when the key is not translated. Change 20261129-adminpanel-complexity split them out of the
// panel; the markup is unchanged.

/** A required field shows the translated "please fill this field", cleared as the user types. */
const validity = (t) => ({
  onInvalid: (e) => e.target.setCustomValidity(t('pleaseFillThisField')),
  onInput: (e) => e.target.setCustomValidity(''),
});

const Required = () => <span className="required">*</span>;

export const ModeToggle = ({ label, useForm, setUseForm }) => (
  <div className="form-toggle">
    <label title={label('useJSON', 'Use JSON')}>
      <input type="radio" name="inputMode" checked={!useForm} onChange={() => setUseForm(false)} />
      {label('useJSON', 'Use JSON')}
    </label>
    <label title={label('useForm', 'Use Form')}>
      <input type="radio" name="inputMode" checked={useForm} onChange={() => setUseForm(true)} />
      {label('useForm', 'Use Form')}
    </label>
  </div>
);

const TitleFields = ({ t, label, titles, disabled, onAdd, onChange, onRemove }) => (
  <div className="form-group">
    <div className="form-group-header">
      <label>{label('titles', 'Alternative Titles')}</label>
      <button type="button" onClick={onAdd} disabled={disabled} className="btn-add" title={t('addTitle')}>
        + {label('addTitle', 'Add Title')}
      </button>
    </div>
    {titles.map((title, index) => (
      <div key={index} className="title-input-group">
        <input
          type="text"
          value={title}
          onChange={(e) => onChange(index, e.target.value)}
          placeholder={label('alternativeTitle', 'Alternative title')}
          disabled={disabled}
        />
        <button type="button" onClick={() => onRemove(index)} disabled={disabled} className="btn-remove" title={t('remove')}>
          ×
        </button>
      </div>
    ))}
  </div>
);

const GenreFields = ({ t, label, genres, selected, loadingOptions, disabled, onToggle }) => (
  <div className="form-group">
    <label>{label('genres', 'Genres')}</label>
    {loadingOptions ? (
      <p>{label('loading', 'Loading...')}</p>
    ) : (
      <div className="checkbox-group">
        {[...genres].sort((a, b) => t(a.name).localeCompare(t(b.name))).map((genre) => (
          <label key={genre.id} className="checkbox-label">
            <input
              type="checkbox"
              checked={selected.map((g) => Number(g)).includes(Number(genre.id))}
              onChange={() => onToggle(Number(genre.id))}
              disabled={disabled}
            />
            <span title={t(genre.name)}>{t(genre.name)}</span>
          </label>
        ))}
      </div>
    )}
  </div>
);

const NumberField = ({ id, text, value, onChange, disabled, ...rest }) => (
  <div className="form-group">
    <label htmlFor={id}>{text}</label>
    <input type="number" id={id} name={id} value={value} onChange={onChange} disabled={disabled} {...rest} />
  </div>
);

const DescriptionField = ({ id, text, value, onChange, disabled }) => (
  <div className="form-group">
    <label htmlFor={id}>{text}</label>
    <textarea id={id} name={id} value={value} onChange={onChange} rows="4" disabled={disabled} />
  </div>
);

/** Form mode: one input per field of the series. */
export const SeriesFormFields = ({ t, label, formData, genres, demographics, loadingSeries, loadingOptions, handlers }) => (
  <div className="form-fields">
    <div className="form-group">
      <label htmlFor="name">
        {label('seriesName', 'Series Name')} <Required />
      </label>
      <input
        type="text"
        id="name"
        name="name"
        value={formData.name}
        onChange={handlers.onFormChange}
        {...validity(t)}
        required
        disabled={loadingSeries}
      />
    </div>

    <TitleFields
      t={t}
      label={label}
      titles={formData.titles}
      disabled={loadingSeries}
      onAdd={handlers.onAddTitle}
      onChange={handlers.onTitleChange}
      onRemove={handlers.onRemoveTitle}
    />

    <div className="form-row mt-lg">
      <div className="form-group">
        <label htmlFor="year">
          {label('year', 'Year')} <Required />
        </label>
        <input
          type="number"
          id="year"
          name="year"
          value={formData.year}
          onChange={handlers.onFormChange}
          {...validity(t)}
          required
          disabled={loadingSeries}
        />
      </div>
      <NumberField
        id="chapter_number"
        text={label('chapters', 'Chapters')}
        value={formData.chapter_number}
        onChange={handlers.onFormChange}
        min="0"
        disabled={loadingSeries}
      />
      <NumberField
        id="qualification"
        text={label('qualification', 'Qualification')}
        value={formData.qualification}
        onChange={handlers.onFormChange}
        min="0"
        max="10"
        step="0.001"
        disabled={loadingSeries}
      />
    </div>

    <DescriptionField
      id="description"
      text={label('description', 'Description (ES)')}
      value={formData.description}
      onChange={handlers.onFormChange}
      disabled={loadingSeries}
    />
    <DescriptionField
      id="description_en"
      text={label('descriptionEn', 'Description (EN)')}
      value={formData.description_en}
      onChange={handlers.onFormChange}
      disabled={loadingSeries}
    />

    <div className="form-row">
      <div className="form-group">
        <label htmlFor="demography_id">
          {label('demographic', 'Demographic')} <Required />
        </label>
        <select
          id="demography_id"
          name="demography_id"
          value={formData.demography_id}
          onChange={handlers.onFormChange}
          {...validity(t)}
          required
          disabled={loadingSeries || loadingOptions}
        >
          {demographics.map((demo) => (
            <option key={demo.id} value={Number(demo.id)}>
              {t(demo.name)}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label>
          {label('visible', 'Visible')}
          <input type="checkbox" name="visible" checked={formData.visible} onChange={handlers.onFormChange} disabled={loadingSeries} />
        </label>
      </div>
    </div>

    <GenreFields
      t={t}
      label={label}
      genres={genres}
      selected={formData.genres}
      loadingOptions={loadingOptions}
      disabled={loadingSeries}
      onToggle={handlers.onGenreChange}
    />
  </div>
);

/** JSON mode: the whole series as one JSON text. */
export const SeriesJsonField = ({ t, label, jsonData, onChange, disabled }) => (
  <div className="form-group">
    <label htmlFor="jsonData">
      {label('seriesData', 'Series Data (JSON)')} <Required />
    </label>
    <textarea
      id="jsonData"
      name="jsonData"
      value={jsonData}
      onChange={onChange}
      {...validity(t)}
      rows="15"
      placeholder='{"name": "Series Name", "year": 2024, "chapter_number": 0, "description": "", "description_en": "", "qualification": 0, "demography_id": 1, "visible": true, "genres": [1, 2], "titles": ["Title1", "Title2"]}'
      required
      disabled={disabled}
    />
  </div>
);

/** The image input: required to create, optional to edit. */
export const ImageField = ({ t, label, isEditMode, imageFile, onChange, disabled }) => (
  <div className="form-group mt-lg">
    <label htmlFor="image">
      {label('image', 'Series Image')} {!isEditMode && <Required />}
    </label>
    <input
      type="file"
      id="image"
      name="image"
      accept="image/*"
      onChange={onChange}
      {...validity(t)}
      required={!isEditMode}
      disabled={disabled}
    />
    {imageFile && (
      <div className="image-preview">
        <p>
          {label('selectedFile', 'Selected')}: {imageFile.name}
        </p>
      </div>
    )}
    {isEditMode && !imageFile && <p className="form-hint">{label('imageOptional', 'Leave empty to keep current image')}</p>}
    {!isEditMode && !imageFile && <p className="form-hint">{t('imageRequiredToCreate')}</p>}
  </div>
);
