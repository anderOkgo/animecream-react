import { useState, useEffect, useRef } from 'react';
import helpHttp from '../../helpers/helpHttp';
import { loadOptions as loadCachedOptions, readOptions } from '../../helpers/optionsCache';
import { emptyForm, seriesToJsonText, seriesToForm, seriesForSubmit, isRenamed } from './seriesData';
import { STOP, seriesUrl, bearerToken, submitUpdate, submitCreate } from './seriesSubmit';
import { ModeToggle, SeriesFormFields, SeriesJsonField, ImageField } from './SeriesFields';
import ReplaceDialog from './ReplaceDialog';
import './AdminPanel.css';

// Reading a series, the submit's requests and the form's parts live beside this file
// (seriesData.js, seriesSubmit.js, SeriesFields.jsx); change 20261129-adminpanel-complexity.

const submitText = (label, isEditMode, loading) => {
  if (loading) return isEditMode ? label('updating', 'Updating...') : label('creating', 'Creating...');
  return isEditMode ? label('updateSeries', 'Update Series') : label('createSeries', 'Create Series');
};

const AdminPanel = ({ t, seriesToEdit, onEditCancel, onEditComplete, setProc, proc, init, setGlobalMessage }) => {
  const isEditMode = !!seriesToEdit;
  const label = (key, fallback) => t(key) || fallback;
  const [jsonData, setJsonData] = useState('');
  const [useForm, setUseForm] = useState(isEditMode); // Default to form in edit mode
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [seriesId, setSeriesId] = useState(null);
  const [loadingSeries, setLoadingSeries] = useState(false);
  const isSubmitting = useRef(false);
  const activeEditIdRef = useRef(0);
  const submitGenerationRef = useRef(0);

  const [formData, setFormData] = useState(emptyForm);

  // Options from API
  const [genres, setGenres] = useState([]);
  const [demographics, setDemographics] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(false);

  // The genres and titles the edited series had, to send only what changed
  const [originalGenres, setOriginalGenres] = useState([]);
  const [originalTitles, setOriginalTitles] = useState([]); // IDs for removal
  const [originalTitleNames, setOriginalTitleNames] = useState([]); // Names for comparison

  // The name the edited series had, and the question asked when a submit changes it (SPEC §8, D12)
  const [originalName, setOriginalName] = useState('');
  const [renaming, setRenaming] = useState(null); // { from, to } while it is asked

  // Load genres and demographics
  useEffect(() => {
    loadOptions();
  }, []);

  // Load series data when in edit mode
  useEffect(() => {
    submitGenerationRef.current += 1; // cancel any in-flight submit
    setRenaming(null);
    if (isEditMode) {
      activeEditIdRef.current += 1;
      const myGeneration = activeEditIdRef.current;
      setLoadingSeries(true);
      loadSeriesData(myGeneration);
    } else {
      // Reset form when not in edit mode
      setJsonData('');
      setImageFile(null);
      setSeriesId(null);
      setFormData(emptyForm());
      setOriginals([], [], []);
    }
    // Intentionally re-runs only when the edited series changes, not on
    // every re-creation of `isEditMode`/`loadSeriesData`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seriesToEdit]);

  const setOriginals = (genreIds, titleIds, titleNames) => {
    setOriginalGenres(genreIds);
    setOriginalTitles(titleIds);
    setOriginalTitleNames(titleNames);
  };

  // Genres and demographics: the shared 24-hour cache, then the API (G6)
  const loadOptions = async () => {
    setLoadingOptions(true);
    // Any cached list is shown at once, before the first await, so a series loading at the same time can map
    // its demographic by name; a list older than 24 hours is then refreshed below
    const cachedGenres = readOptions('genres', { fresh: false });
    const cachedDemographics = readOptions('demographics', { fresh: false });
    if (cachedGenres) setGenres(cachedGenres);
    if (cachedDemographics) setDemographics(cachedDemographics);
    try {
      const token = bearerToken();
      const [genresList, demographicsList] = await Promise.all([
        loadCachedOptions('genres', { token }),
        loadCachedOptions('demographics', { token }),
      ]);
      if (genresList.length > 0) setGenres(genresList);
      if (demographicsList.length > 0) setDemographics(demographicsList);
    } catch (error) {
      // Silent error handling
    } finally {
      setLoadingOptions(false);
    }
  };

  /** Shows a series in both modes and keeps the genres and titles it had. */
  const showSeries = (data) => {
    setJsonData(seriesToJsonText(data));
    const loaded = seriesToForm(data, demographics);
    setOriginals(loaded.originalGenres, loaded.originalTitleIds, loaded.originalTitleNames);
    setFormData(loaded.form);
    setOriginalName(loaded.form.name);
  };

  const fetchAndShowSeries = async (isCurrent) => {
    // Ensure options are loaded first
    if (demographics.length === 0 || genres.length === 0) await loadOptions();
    if (!isCurrent()) return;
    const id = seriesToEdit.id;
    // A card without an id: show what it carries
    if (!id) return showSeries(seriesToEdit);
    const response = await helpHttp.get(seriesUrl(id), { token: bearerToken() });
    if (!isCurrent()) return;
    if (response?.err) {
      showSeries(seriesToEdit);
      setSeriesId(id);
      setGlobalMessage({ type: 'warning', error: response.err.message, fallbackKey: 'errorLoadingData' });
      return;
    }
    const seriesData = response.data || response;
    setSeriesId(seriesData.id || id);
    showSeries(seriesData);
  };

  const loadSeriesData = async (myGeneration) => {
    const isCurrent = () => activeEditIdRef.current === myGeneration;
    try {
      await fetchAndShowSeries(isCurrent);
    } catch (error) {
      if (isCurrent()) showSeries(seriesToEdit);
    } finally {
      setLoadingSeries(false);
      setProc(false);
    }
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    const typed = type === 'number' ? Number(value) : value;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : typed }));
  };

  const handlers = {
    onFormChange: handleFormChange,
    onGenreChange: (genreId) =>
      setFormData((prev) => ({
        ...prev,
        genres: prev.genres.includes(genreId) ? prev.genres.filter((id) => id !== genreId) : [...prev.genres, genreId],
      })),
    onTitleChange: (index, value) =>
      setFormData((prev) => {
        const newTitles = [...prev.titles];
        newTitles[index] = value;
        return { ...prev, titles: newTitles };
      }),
    onAddTitle: () => setFormData((prev) => ({ ...prev, titles: [...prev.titles, ''] })),
    onRemoveTitle: (index) => setFormData((prev) => ({ ...prev, titles: prev.titles.filter((_, i) => i !== index) })),
  };

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  // Submit

  const finishSubmit = () => {
    setLoading(false);
    setProc(false);
    isSubmitting.current = false;
  };

  const failSubmit = (message) => {
    setGlobalMessage(message);
    finishSubmit();
  };

  /** Runs one request of the submit; STOP when the panel moved on meanwhile, or when it failed. */
  const stepFor = (mySubmitGen) => async (request, failure) => {
    const response = await request();
    if (submitGenerationRef.current !== mySubmitGen) {
      finishSubmit();
      return STOP;
    }
    if (response?.err) {
      failSubmit(failure(response.err.message));
      return STOP;
    }
    return response;
  };

  /** After a success: empty form at once, then hand back to the caller once the message was seen. */
  const completeSubmit = (message, mySubmitGen) => {
    setGlobalMessage(message);
    setJsonData('');
    setFormData(emptyForm());
    setImageFile(null);
    // The #image file input is always rendered; only a create clears it
    if (!isEditMode) document.getElementById('image').value = '';
    // Tab, the only caller, always passes onEditComplete (and setProc, setGlobalMessage)
    setTimeout(
      () => {
        if (submitGenerationRef.current !== mySubmitGen) return;
        finishSubmit();
        onEditComplete();
      },
      isEditMode ? 500 : 1500
    );
  };

  const sendSeries = async (mySubmitGen, isReplacement) => {
    let seriesData;
    try {
      seriesData = seriesForSubmit(useForm, formData, jsonData);
    } catch (parseError) {
      return failSubmit({ type: 'error', prefixKey: 'invalidDataFormat', error: parseError.message, fallbackKey: 'errorUnknown' });
    }
    if (isReplacement) seriesData = { ...seriesData, is_replacement: true };
    const token = bearerToken();
    if (isEditMode && !seriesId) return failSubmit({ type: 'error', key: 'errorUpdatingSeries' });

    const step = stepFor(mySubmitGen);
    const original = { genres: originalGenres, titleIds: originalTitles, titleNames: originalTitleNames };
    // One await over the chosen request (an await in each arm of the ternary miscounts V8's coverage)
    const outcome = await (isEditMode
      ? submitUpdate({ seriesId, seriesData, token, imageFile, original }, step)
      : submitCreate({ seriesData, token, imageFile }, step));
    if (outcome === STOP) return;
    if (outcome.failed) return failSubmit(outcome.failed);
    completeSubmit(outcome, mySubmitGen);
  };

  /** { from, to } when an edit gives the series another name, else null. */
  const renameInSubmit = () => {
    if (!isEditMode) return null;
    try {
      const seriesData = seriesForSubmit(useForm, formData, jsonData);
      return isRenamed(seriesData, originalName) ? { from: originalName, to: seriesData.name } : null;
    } catch {
      return null; // not valid JSON: the submit says so
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!init || proc) {
      setGlobalMessage({ type: 'warning', key: 'transactionWaiting' });
      return;
    }
    if (isSubmitting.current) return;
    const rename = renameInSubmit();
    if (rename) setRenaming(rename);
    else submit(false);
  };

  const handleRenameAnswer = (isReplacement) => {
    setRenaming(null);
    submit(isReplacement);
  };

  const submit = async (isReplacement) => {
    isSubmitting.current = true;
    submitGenerationRef.current += 1;
    const mySubmitGen = submitGenerationRef.current;

    setLoading(true);
    setProc(true);
    setGlobalMessage(null);

    // A create needs its image
    if (!isEditMode && !imageFile) return failSubmit({ type: 'error', key: 'imageRequiredToCreate' });

    try {
      await sendSeries(mySubmitGen, isReplacement);
    } catch (error) {
      failSubmit({ type: 'error', prefixKey: 'errorPrefix', error: error.message, fallbackKey: 'errorUnknown' });
    }
  };

  return (
    <div className="admin-panel">
      <h2>{isEditMode ? label('editSeries', 'Edit Series') : label('createSeries', 'Create Series')}</h2>

      {isEditMode && (
        <button type="button" className="btn-cancel" onClick={onEditCancel} disabled={loading} title={t('cancel')}>
          {label('cancel', 'Cancel')}
        </button>
      )}

      <form onSubmit={handleSubmit} className="admin-form">
        <ModeToggle label={label} useForm={useForm} setUseForm={setUseForm} />

        {useForm ? (
          <SeriesFormFields
            t={t}
            label={label}
            formData={formData}
            genres={genres}
            demographics={demographics}
            loadingSeries={loadingSeries}
            loadingOptions={loadingOptions}
            handlers={handlers}
          />
        ) : (
          <SeriesJsonField
            t={t}
            label={label}
            jsonData={jsonData}
            onChange={(e) => setJsonData(e.target.value)}
            disabled={loadingSeries}
          />
        )}

        <ImageField
          t={t}
          label={label}
          isEditMode={isEditMode}
          imageFile={imageFile}
          onChange={handleImageChange}
          disabled={loadingSeries}
        />

        <button
          type="submit"
          className="btn-submit"
          disabled={loading || loadingSeries || proc}
          title={submitText(label, isEditMode, loading)}
        >
          {submitText(label, isEditMode, loading)}
        </button>
      </form>
      {renaming && (
        <ReplaceDialog
          t={t}
          {...renaming}
          keepsImage={!imageFile}
          onAnswer={handleRenameAnswer}
          onCancel={() => setRenaming(null)}
        />
      )}
    </div>
  );
};

export default AdminPanel;
