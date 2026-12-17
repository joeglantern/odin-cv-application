// The CV is kept in this browser only. Nothing is sent anywhere.
export const KEY = 'cv-application-v1';

function isText(v) {
  return typeof v === 'string';
}

function looksLikeCv(cv) {
  if (!cv || typeof cv !== 'object') return false;
  const g = cv.general;
  if (!g || ![g.name, g.email, g.phone].every(isText)) return false;
  if (!Array.isArray(cv.education) || !Array.isArray(cv.experience)) return false;
  const schoolOk = (e) => e && [e.id, e.school, e.title, e.from, e.until].every(isText);
  const jobOk = (e) =>
    e && [e.id, e.company, e.position, e.duties, e.from, e.until].every(isText) && typeof e.current === 'boolean';
  return cv.education.every(schoolOk) && cv.experience.every(jobOk);
}

// Returns { cv, status } where status is 'never' (nothing saved yet),
// 'saved', 'damaged' (unreadable, a copy was kept) or 'unavailable' (storage blocked).
export function load(storage = globalThis.localStorage) {
  let raw;
  try {
    raw = storage.getItem(KEY);
  } catch {
    return { cv: null, status: 'unavailable' };
  }
  if (raw === null) return { cv: null, status: 'never' };
  try {
    const cv = JSON.parse(raw);
    if (looksLikeCv(cv)) return { cv, status: 'saved' };
  } catch {
    // falls through to keeping a copy
  }
  try {
    storage.setItem(`${KEY}-unreadable-${Date.now()}`, raw);
    storage.removeItem(KEY);
  } catch {
    // If even that fails, leave the original where it is.
  }
  return { cv: null, status: 'damaged' };
}

export function save(cv, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify(cv));
    return true;
  } catch {
    return false;
  }
}
