// The requests of an AdminPanel submit, in order. Each one goes through `step`, which the panel
// gives: it runs the request, stops quietly when the panel moved on to another series meanwhile,
// and stops with the given message when the request failed; either way it returns STOP.
// Change 20261129-adminpanel-complexity moved them out of the component unchanged in behavior.
import helpHttp from '../../helpers/helpHttp';
import set from '../../helpers/set.json';
import { API_BASE_URL } from '../../helpers/apiConfig';
import AuthService from '../../services/auth.service';
import { sortedGenreIds, filledTitles, normalizedTitles, sameList } from './seriesData';

export const STOP = Symbol('stop');

export const seriesUrl = (path) => API_BASE_URL + set.api_url + path;

export const bearerToken = () => {
  const currentUser = AuthService.getCurrentUser();
  return currentUser?.token ? `Bearer ${currentUser.token}` : '';
};

const warning = (prefixKey) => (error) => ({ type: 'warning', prefixKey, error, fallbackKey: 'errorUnknown' });

const uploadImage = (seriesId, imageFile, token) => {
  const formDataImage = new FormData();
  formDataImage.append('image', imageFile);
  return helpHttp.put(seriesUrl(`${seriesId}/image`), { body: formDataImage, token, timeout: 30000 });
};

/** Genres are replaced only when they changed. */
const updateGenres = async ({ seriesId, seriesData, token, original }, step) => {
  const genreIds = sortedGenreIds(seriesData);
  if (sameList(genreIds, original.genres)) return null;
  const url = seriesUrl(`${seriesId}/genres`);
  return step(() => helpHttp.post(url, { body: { genreIds }, token }), warning('genresUpdateFailed'));
};

/** Titles changed: remove every title the series had, then add the new ones. */
const updateTitles = async ({ seriesId, seriesData, token, original }, step) => {
  const titles = filledTitles(seriesData);
  if (sameList(normalizedTitles(titles), original.titleNames)) return null;
  const url = seriesUrl(`${seriesId}/titles`);
  if (original.titleIds.length > 0) {
    const removed = await step(() => helpHttp.del(url, { body: { titleIds: original.titleIds }, token }), warning('titlesRemoveFailed'));
    if (removed === STOP) return STOP;
  }
  if (titles.length === 0) return null;
  return step(() => helpHttp.post(url, { body: { titles }, token }), warning('titlesAddFailed'));
};

/**
 * Updates a series: the series, its genres and titles when they changed, its image when one was
 * chosen. Returns STOP, or the success message.
 */
export const submitUpdate = async (request, step) => {
  const { seriesId, seriesData, token, imageFile } = request;
  const updateFailed = (error) => ({ type: 'error', error, fallbackKey: 'errorUpdatingSeries' });
  if ((await step(() => helpHttp.put(seriesUrl(seriesId), { body: seriesData, token }), updateFailed)) === STOP) return STOP;
  if ((await updateGenres(request, step)) === STOP) return STOP;
  if ((await updateTitles(request, step)) === STOP) return STOP;
  if (imageFile && (await step(() => uploadImage(seriesId, imageFile, token), warning('imageUploadFailed'))) === STOP) {
    return STOP;
  }
  return { type: 'success', prefixKey: 'seriesUpdated', prefixParams: { id: seriesId, useParentheses: false }, error: null };
};

/**
 * Creates a series, then uploads its image with the returned id. Returns STOP, `{ failed }` with
 * the message when no id came back, or the success message.
 */
export const submitCreate = async ({ seriesData, token, imageFile }, step) => {
  const createFailed = (error) => ({ type: 'error', error, fallbackKey: 'errorCreatingSeries' });
  const created = await step(() => helpHttp.post(seriesUrl('create-complete'), { body: seriesData, token }), createFailed);
  if (created === STOP) return STOP;
  const newSeriesId = created.id;
  if (!newSeriesId) return { failed: { type: 'error', key: 'noIdReturned' } };
  const imageFailed = (error) => ({
    type: 'warning',
    prefixKey: 'seriesCreated',
    prefixParams: { id: newSeriesId, useParentheses: true },
    suffixKey: 'imageUploadFailed',
    error,
    fallbackKey: 'errorUnknown',
  });
  if ((await step(() => uploadImage(newSeriesId, imageFile, token), imageFailed)) === STOP) return STOP;
  return { type: 'success', prefixKey: 'seriesCreated', prefixParams: { id: newSeriesId, useParentheses: false }, error: null };
};
