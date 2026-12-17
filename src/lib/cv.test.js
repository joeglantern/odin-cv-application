import { describe, it, expect } from 'vitest';
import {
  formatMonth,
  formatRange,
  validateGeneral,
  validateSchool,
  validateJob,
  layoutTape,
  newestFirst,
  countErrors,
  cleanEntry,
  thisMonth,
} from './cv';

const NOW = '2026-12';
const school = (o = {}) => ({ id: 's', school: 'UoN', title: 'BSc', from: '2016-09', until: '2020-08', ...o });
const job = (o = {}) => ({ id: 'j', company: 'Acme', position: 'Dev', duties: '', from: '2020-08', until: '2023-04', current: false, ...o });

describe('dates in words', () => {
  it('writes months the way people do', () => {
    expect(formatMonth('2023-05')).toBe('May 2023');
    expect(formatMonth('2023-12')).toBe('Dec 2023');
    expect(formatMonth('2023-13')).toBe('');
    expect(formatMonth('')).toBe('');
    expect(formatRange('2023-05', '', false)).toBe('May 2023 – now');
    expect(formatRange('2020-08', '2023-04', true)).toBe('Aug 2020 – now');
    expect(formatRange('2020-08', '2023-04')).toBe('Aug 2020 – Apr 2023');
  });

  it('knows this month', () => {
    expect(thisMonth(new Date(2026, 0, 31))).toBe('2026-01');
    expect(thisMonth(new Date(2026, 11, 1))).toBe('2026-12');
  });
});

describe('general details', () => {
  it('needs a real name', () => {
    expect(validateGeneral({ name: '', email: '', phone: '' }).name).toBe('Add your name.');
    expect(validateGeneral({ name: '    ', email: '', phone: '' }).name).toBe('Add your name.');
    expect(validateGeneral({ name: 'x'.repeat(81), email: '', phone: '' }).name).toMatch(/under 80/);
    expect(validateGeneral({ name: 'Sam Rivera', email: '', phone: '' })).toEqual({});
  });

  it('says what is wrong with an email', () => {
    expect(validateGeneral({ name: 'S', email: 'sam.example.com', phone: '' }).email).toMatch(/needs an @/);
    expect(validateGeneral({ name: 'S', email: 'sam@example', phone: '' }).email).toMatch(/missing a part/);
    expect(validateGeneral({ name: 'S', email: 'a,b@example.com', phone: '' })).toEqual({});
    expect(validateGeneral({ name: 'S', email: ' sam@example.com ', phone: '' })).toEqual({});
  });

  it('names the character that cannot be in a phone number', () => {
    expect(validateGeneral({ name: 'S', email: '', phone: '0712 OOO 000' }).phone).toMatch(/“O”/);
    expect(validateGeneral({ name: 'S', email: '', phone: '123' }).phone).toMatch(/too short/);
    expect(validateGeneral({ name: 'S', email: '', phone: '+254 (712) 000-000' })).toEqual({});
  });
});

describe('schools', () => {
  it('needs a school, a subject and a start', () => {
    const e = validateSchool(school({ school: ' ', title: '', from: '' }), NOW);
    expect(Object.keys(e).sort()).toEqual(['from', 'school', 'title']);
  });

  it('refuses an end before the start and says which month to pick', () => {
    expect(validateSchool(school({ until: '2016-08' }), NOW).until).toBe('Ends before it starts. Pick Sep 2016 or later.');
    expect(validateSchool(school({ until: '2016-09' }), NOW)).toEqual({});
  });

  it('allows a finish date in the future, but not a start', () => {
    expect(validateSchool(school({ from: '2025-09', until: '2027-06' }), NOW)).toEqual({});
    expect(validateSchool(school({ from: '2027-01', until: '' }), NOW).from).toMatch(/hasn’t come yet/);
  });

  it('refuses text that is not a month', () => {
    expect(validateSchool(school({ from: 'last year' }), NOW).from).toMatch(/month and year/);
    expect(validateSchool(school({ until: '2020-1' }), NOW).until).toMatch(/month and year/);
  });
});

describe('jobs', () => {
  it('ignores the end month while the job is current', () => {
    expect(validateJob(job({ current: true, until: '1999-01' }), NOW)).toEqual({});
  });

  it('asks for an end or the tick', () => {
    expect(validateJob(job({ until: '' }), NOW).until).toMatch(/I still work here/);
  });

  it('refuses an end month that has not come', () => {
    expect(validateJob(job({ until: '2027-02' }), NOW).until).toMatch(/hasn’t come yet/);
  });

  it('caps the responsibilities', () => {
    expect(validateJob(job({ duties: 'x'.repeat(601) }), NOW).duties).toMatch(/600/);
  });
});

describe('tape layout', () => {
  it('runs from the first start year to now, with a current job reaching the end', () => {
    const t = layoutTape([school()], [job({ from: '2023-05', current: true, until: '' })], NOW);
    expect(t.years).toEqual([2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]);
    const work = t.bars.find((b) => b.kind === 'work');
    expect(work.left + work.width).toBeCloseTo(100, 1);
    expect(work.open).toBe(true);
    expect(t.bars[0].kind).toBe('study');
    expect(t.bars[0].left).toBeCloseTo((8 / 132) * 100, 1);
  });

  it('puts a gap where there was one', () => {
    const t = layoutTape([], [job({ from: '2020-01', until: '2020-12' }), job({ id: 'k', from: '2022-01', until: '2022-12' })], '2022-12');
    const [a, b] = t.bars;
    expect(b.left - (a.left + a.width)).toBeCloseTo(100 / 3, 0);
  });

  it('leaves out entries with no name, no start, or a start still to come', () => {
    const t = layoutTape([school({ school: '' })], [job({ from: '' }), job({ id: 'f', from: '2027-03' })], NOW);
    expect(t.bars).toEqual([]);
    expect(t.years).toEqual([2026]);
  });

  it('draws nothing for dates the wrong way round until they are fixed', () => {
    expect(layoutTape([], [job({ from: '2023-05', until: '2023-01' })], NOW).bars).toEqual([]);
  });

  it('keeps a one-month job visible', () => {
    const t = layoutTape([], [job({ from: '2000-01', until: '2000-01' })], NOW);
    expect(t.bars[0].width).toBeGreaterThanOrEqual(0.3);
  });
});

describe('helpers', () => {
  it('sorts newest first without changing the list it was given', () => {
    const list = [job({ id: 'a', from: '2018-01' }), job({ id: 'b', from: '2022-01' })];
    expect(newestFirst(list).map((j) => j.id)).toEqual(['b', 'a']);
    expect(list[0].id).toBe('a');
  });

  it('counts errors flat and nested', () => {
    expect(countErrors({ name: 'x', email: 'y' })).toBe(2);
    expect(countErrors({ a: { from: 'x' }, b: { from: 'x', until: 'y' } })).toBe(3);
  });

  it('trims what is saved and drops the end of a current job', () => {
    expect(cleanEntry(job({ company: '  Acme ', current: true, until: '2023-04' }))).toMatchObject({ company: 'Acme', until: '' });
  });
});
