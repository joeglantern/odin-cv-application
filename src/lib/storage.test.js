import { describe, it, expect } from 'vitest';
import { load, save, KEY } from './storage';
import { emptyCv } from './cv';

function memory(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}

describe('storage', () => {
  it('tells "never saved" apart from "saved and empty"', () => {
    expect(load(memory()).status).toBe('never');
    const s = memory();
    save(emptyCv(), s);
    expect(load(s)).toEqual({ cv: emptyCv(), status: 'saved' });
  });

  it('keeps a copy of text it cannot read, then starts fresh', () => {
    const s = memory({ [KEY]: '{"general": broken' });
    expect(load(s).status).toBe('damaged');
    expect(s.data.has(KEY)).toBe(false);
    const copy = [...s.data.keys()].find((k) => k.startsWith(`${KEY}-unreadable-`));
    expect(s.data.get(copy)).toBe('{"general": broken');
  });

  it('treats the wrong shape as unreadable too', () => {
    const s = memory({ [KEY]: JSON.stringify({ general: { name: 1 }, education: [], experience: [] }) });
    expect(load(s).status).toBe('damaged');
    const t = memory({ [KEY]: 'null' });
    expect(load(t).status).toBe('damaged');
  });

  it('copes when the browser blocks storage', () => {
    const blocked = {
      getItem() {
        throw new Error('blocked');
      },
      setItem() {
        throw new Error('blocked');
      },
    };
    expect(load(blocked).status).toBe('unavailable');
    expect(save(emptyCv(), blocked)).toBe(false);
  });
});
