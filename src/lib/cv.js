// Rules for the CV, kept apart from React so they can be tested on their own.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-() ]+$/;

export const LIMITS = { name: 80, short: 100, duties: 600 };

let counter = 0;
export function newId() {
  counter += 1;
  return `e${Date.now().toString(36)}${counter}`;
}

export function emptyCv() {
  return { general: { name: '', email: '', phone: '' }, education: [], experience: [] };
}

export function newSchool() {
  return { id: newId(), school: '', title: '', from: '', until: '' };
}

export function newJob() {
  return { id: newId(), company: '', position: '', duties: '', from: '', until: '', current: false };
}

// "YYYY-MM" for the month we are in, from a Date.
export function thisMonth(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function isMonth(value) {
  return MONTH_RE.test(value);
}

export function formatMonth(value) {
  const m = MONTH_RE.exec(value);
  if (!m) return '';
  return `${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

export function formatRange(from, until, ongoing) {
  const start = formatMonth(from);
  const end = ongoing || !until ? 'now' : formatMonth(until);
  return `${start} – ${end}`;
}

function nextMonth(value) {
  const [y, mo] = value.split('-').map(Number);
  return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`;
}

export function validateGeneral(general) {
  const errors = {};
  const name = general.name.trim();
  const email = general.email.trim();
  const phone = general.phone.trim();
  if (!name) errors.name = 'Add your name.';
  else if (name.length > LIMITS.name) errors.name = `Keep the name under ${LIMITS.name} characters.`;
  if (email && !email.includes('@')) errors.email = 'An email needs an @, like name@example.com.';
  else if (email && !EMAIL_RE.test(email)) errors.email = 'That email is missing a part. It should look like name@example.com.';
  if (phone) {
    const bad = phone.split('').find((c) => !PHONE_RE.test(c));
    if (bad) errors.phone = `“${bad}” can’t be in a phone number. Use digits, spaces, + and -.`;
    else if (phone.replace(/\D/g, '').length < 7) errors.phone = 'That number looks too short.';
  }
  return errors;
}

function checkDates(entry, now, { ongoing, untilMayBeFuture }) {
  const errors = {};
  if (!entry.from) errors.from = 'Add the month it started.';
  else if (!isMonth(entry.from)) errors.from = 'Use a month and year, like 2023-05.';
  else if (entry.from > now) errors.from = `That month hasn’t come yet. Pick ${formatMonth(now)} or earlier.`;

  if (!ongoing && entry.until) {
    if (!isMonth(entry.until)) errors.until = 'Use a month and year, like 2023-05.';
    else if (!errors.from && entry.until < entry.from)
      errors.until = `Ends before it starts. Pick ${formatMonth(entry.from)} or later.`;
    else if (!untilMayBeFuture && entry.until > now)
      errors.until = 'That month hasn’t come yet. Tick “I still work here” instead.';
  }
  return errors;
}

export function validateSchool(entry, now = thisMonth()) {
  const errors = {};
  if (!entry.school.trim()) errors.school = 'Add the name of the school.';
  if (!entry.title.trim()) errors.title = 'Add what you studied.';
  // A course can end in the future, when the finish date is known.
  return { ...errors, ...checkDates(entry, now, { ongoing: false, untilMayBeFuture: true }) };
}

export function validateJob(entry, now = thisMonth()) {
  const errors = {};
  if (!entry.company.trim()) errors.company = 'Add the company name.';
  if (!entry.position.trim()) errors.position = 'Add your job title.';
  if (entry.duties.length > LIMITS.duties) errors.duties = `Keep this under ${LIMITS.duties} characters.`;
  const dates = checkDates(entry, now, { ongoing: entry.current, untilMayBeFuture: false });
  if (!entry.current && !entry.until && !dates.from) {
    dates.until = 'Add the month it ended, or tick “I still work here”.';
  }
  return { ...errors, ...dates };
}

// Errors for a whole list, keyed by entry id. Empty object means all good.
export function validateList(list, validate, now) {
  const out = {};
  for (const entry of list) {
    const e = validate(entry, now);
    if (Object.keys(e).length) out[entry.id] = e;
  }
  return out;
}

export function countErrors(errors) {
  return Object.values(errors).reduce(
    (n, v) => n + (typeof v === 'string' ? 1 : Object.keys(v).length),
    0,
  );
}

// Trim what was typed before it is saved.
export function cleanGeneral(g) {
  return { name: g.name.trim(), email: g.email.trim(), phone: g.phone.trim() };
}

export function cleanEntry(entry) {
  const out = { ...entry };
  for (const k of Object.keys(out)) if (typeof out[k] === 'string') out[k] = out[k].trim();
  if (out.current) out.until = '';
  return out;
}

// Newest first, the order a CV is read in.
export function newestFirst(list) {
  return [...list].sort((a, b) => (b.from || '').localeCompare(a.from || ''));
}

function monthIndex(value) {
  const [y, m] = value.split('-').map(Number);
  return y * 12 + (m - 1);
}

// Where each bar sits on the tape, in percent of its width.
// The tape runs from January of the earliest start year to the end of this month.
export function layoutTape(education, experience, now = thisMonth()) {
  const items = [
    ...education.map((e) => ({ id: e.id, kind: 'study', label: e.school, from: e.from, until: e.until })),
    ...experience.map((e) => ({
      id: e.id,
      kind: 'work',
      label: e.company,
      from: e.from,
      until: e.current ? '' : e.until,
    })),
  ]
    // Dates the wrong way round are drawn only once they are fixed.
    .filter((e) => isMonth(e.from) && e.from <= now && e.label.trim())
    .filter((e) => !(isMonth(e.until) && e.until < e.from));

  const nowYear = Number(now.slice(0, 4));
  if (!items.length) return { years: [nowYear], bars: [] };

  const firstYear = Math.min(...items.map((e) => Number(e.from.slice(0, 4))));
  const start = firstYear * 12;
  const end = monthIndex(nextMonth(now));
  const span = end - start;
  const pct = (i) => Math.round(((i - start) / span) * 10000) / 100;

  const bars = items
    .map((e) => {
      const open = !e.until || !isMonth(e.until) || e.until > now;
      const last = open ? end : monthIndex(nextMonth(e.until));
      const left = pct(monthIndex(e.from));
      const width = Math.max(pct(last) - left, 0.8);
      return { id: e.id, kind: e.kind, label: e.label.trim(), left, width, open };
    })
    .sort((a, b) => a.left - b.left);

  const years = [];
  for (let y = firstYear; y <= nowYear; y += 1) years.push(y);
  return { years, bars, yearWidth: Math.round((12 / span) * 10000) / 100 };
}
