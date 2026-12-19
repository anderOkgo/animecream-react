// Pure helpers for AdminPanel: read a series in any of the shapes the API and the series cards use,
// and prepare what a submit sends. Change 20261129-adminpanel-complexity moved them out of the
// component unchanged in behavior.

/** The first truthy value, or the last one when none is (what `a || b || c` returns). */
export const firstTruthy = (...values) => values.find(Boolean) ?? values[values.length - 1];

const visibleOf = (data) => {
  if (data.visible !== undefined) return data.visible;
  return data.visible_flag !== undefined ? data.visible_flag : true;
};

const textFields = (data) => ({
  name: firstTruthy(data.production_name, data.name, ''),
  year: firstTruthy(data.production_year, data.year, ''),
  chapter_number: firstTruthy(data.production_number_chapters, data.chapter_number, data.chapterNumber, 0),
  description: firstTruthy(data.production_description, data.description, ''),
  description_en: firstTruthy(data.production_description_en, data.description_en, data.descriptionEn, ''),
});

export const emptyForm = () => ({
  name: '',
  year: '',
  chapter_number: 0,
  description: '',
  description_en: '',
  qualification: 0,
  demography_id: 1,
  visible: true,
  genres: [],
  titles: [],
});

// JSON mode

const jsonGenreId = (g) => {
  if (typeof g === 'object' && g.id) return g.id;
  return typeof g === 'number' ? g : null;
};

const jsonTitle = (t) => {
  if (typeof t === 'object' && t.name) return t.name;
  return typeof t === 'string' ? t : '';
};

/** The JSON-mode text for a series. */
export const seriesToJsonText = (data) => {
  const fields = textFields(data);
  const genres = Array.isArray(data.genres) ? data.genres.map(jsonGenreId).filter((id) => id !== null) : [];
  const titles = Array.isArray(data.titles) ? data.titles.map(jsonTitle).filter((t) => t !== '') : [];
  const json = {
    ...fields,
    qualification: firstTruthy(data.qualification, data.qualification_number, 0),
    demography_id: firstTruthy(data.demography_id, data.demography?.id, 1),
    visible: visibleOf(data),
    genres,
    titles,
  };
  return JSON.stringify(json, null, 2);
};

// Form mode

const formGenreId = (g) => {
  if (typeof g === 'object' && g.id !== undefined) return Number(g.id);
  return typeof g === 'number' ? g : null;
};

const formGenreIds = (genres) =>
  Array.isArray(genres) ? genres.map(formGenreId).filter((id) => id !== null && !isNaN(id)) : [];

/** Title names to show, title ids (to remove them on a change) and normalized names (to detect one). */
const formTitles = (titles) => {
  const list = [];
  const ids = [];
  const names = [];
  const add = (name) => {
    list.push(name);
    names.push(name.toLowerCase().trim());
  };
  (Array.isArray(titles) ? titles : []).forEach((t) => {
    if (typeof t === 'object' && t.name) {
      add(t.name);
      if (t.id) ids.push(Number(t.id));
    } else if (typeof t === 'string' && t.trim() !== '') {
      add(t);
    }
  });
  return { list, ids, names };
};

const sameName = (a, b) => a.name === b || a.name?.toLowerCase() === b?.toLowerCase();

/** The series' demographic id, else the one whose name matches, else 1. */
const demographyIdOf = (data, demographics) => {
  if (data.demography_id) return data.demography_id;
  const named = data.demographic_name && demographics.find((d) => sameName(d, data.demographic_name));
  return named?.id || 1;
};

/** The form state for a series, and the genres and titles it had, to compare on submit. */
export const seriesToForm = (data, demographics) => {
  const genres = formGenreIds(data.genres);
  const titles = formTitles(data.titles);
  return {
    form: {
      ...textFields(data),
      qualification: Number(firstTruthy(data.qualification, data.qualification_number, 0)),
      demography_id: Number(demographyIdOf(data, demographics)),
      visible: visibleOf(data),
      genres,
      titles: titles.list.length > 0 ? titles.list : [''],
    },
    originalGenres: [...genres].sort((a, b) => a - b),
    originalTitleIds: titles.ids,
    originalTitleNames: titles.names.sort(),
  };
};

// Submit

/** What a submit sends: the typed form, or the parsed JSON (which throws when it is not valid). */
export const seriesForSubmit = (useForm, formData, jsonData) => {
  if (!useForm) return JSON.parse(jsonData);
  return {
    ...formData,
    year: Number(formData.year),
    chapter_number: Number(formData.chapter_number),
    qualification: Number(formData.qualification),
    demography_id: Number(formData.demography_id),
    genres: formData.genres.map((id) => Number(id)),
    titles: formData.titles.filter((t) => t.trim() !== ''),
  };
};

const comparableName = (name) =>
  String(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '')
    .toLowerCase();

/** Whether a submit gives the series another name; capitals, accents and spaces do not count (SPEC §8, N8c). */
export const isRenamed = (seriesData, originalName) =>
  Boolean(seriesData.name && originalName) && comparableName(seriesData.name) !== comparableName(originalName);

export const sortedGenreIds = (seriesData) =>
  seriesData.genres ? seriesData.genres.map((id) => Number(id)).sort((a, b) => a - b) : [];

export const filledTitles = (seriesData) =>
  seriesData.titles ? seriesData.titles.filter((t) => t.trim() !== '') : [];

export const normalizedTitles = (titles) => titles.map((t) => t.toLowerCase().trim()).sort();

export const sameList = (a, b) => JSON.stringify(a) === JSON.stringify(b);
