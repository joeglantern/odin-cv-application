import { useEffect, useState } from 'react';
import GeneralSection from './GeneralSection';
import EntriesSection from './EntriesSection';
import Field from './Field';
import Tape from './Tape';
import {
  LIMITS,
  cleanEntry,
  cleanGeneral,
  emptyCv,
  formatRange,
  newJob,
  newSchool,
  newestFirst,
  thisMonth,
  validateGeneral,
  validateJob,
  validateList,
  validateSchool,
} from '../lib/cv';
import { load, save } from '../lib/storage';
import '../styles/app.css';

const FIELD_ORDER = {
  education: ['school', 'title', 'from', 'until'],
  experience: ['company', 'position', 'duties', 'from', 'until'],
};

function firstErrorId(section, errors, list) {
  if (section === 'general') {
    const f = ['name', 'email', 'phone'].find((k) => errors[k]);
    return f && `general-${f}`;
  }
  const entry = list.find((e) => errors[e.id]);
  if (!entry) return null;
  const f = FIELD_ORDER[section].find((k) => errors[entry.id][k]);
  return `${section}-${entry.id}-${f}`;
}

function startState(storage) {
  const { cv, status } = load(storage);
  const saved = cv || emptyCv();
  const fresh = status !== 'saved';
  return {
    cv: saved,
    status,
    editing: { general: fresh, education: false, experience: false },
    drafts: { general: fresh ? { ...saved.general } : null, education: null, experience: null },
    errors: { general: {}, education: {}, experience: {} },
    tried: { general: false, education: false, experience: false },
  };
}

export default function App({ storage, now = thisMonth() }) {
  const [state, setState] = useState(() => startState(storage));
  const [focusId, setFocusId] = useState(null);
  const { cv, status, editing, drafts, errors, tried } = state;

  useEffect(() => {
    if (!focusId) return;
    document.getElementById(focusId)?.focus();
    setFocusId(null);
  }, [focusId]);

  const validators = {
    general: (d) => validateGeneral(d),
    education: (d) => validateList(d, validateSchool, now),
    experience: (d) => validateList(d, validateJob, now),
  };

  function setDraft(section, draft) {
    setState((s) => ({
      ...s,
      drafts: { ...s.drafts, [section]: draft },
      errors: s.tried[section] ? { ...s.errors, [section]: validators[section](draft) } : s.errors,
    }));
  }

  function startEdit(section) {
    let draft;
    let focus;
    if (section === 'general') {
      draft = { ...cv.general };
      focus = 'general-name';
    } else {
      draft = newestFirst(cv[section]).map((e) => ({ ...e }));
      if (!draft.length) draft = [section === 'education' ? newSchool() : newJob()];
      focus = `${section}-${draft[0].id}-${FIELD_ORDER[section][0]}`;
    }
    setState((s) => ({
      ...s,
      editing: { ...s.editing, [section]: true },
      drafts: { ...s.drafts, [section]: draft },
      errors: { ...s.errors, [section]: {} },
      tried: { ...s.tried, [section]: false },
    }));
    setFocusId(focus);
  }

  function addEntry(section) {
    const entry = section === 'education' ? newSchool() : newJob();
    setDraft(section, [...drafts[section], entry]);
    setFocusId(`${section}-${entry.id}-${FIELD_ORDER[section][0]}`);
  }

  function removeEntry(section, id) {
    const list = drafts[section];
    const index = list.findIndex((e) => e.id === id);
    const rest = list.filter((e) => e.id !== id);
    setDraft(section, rest);
    const next = rest[index] || rest[index - 1];
    setFocusId(next ? `${section}-${next.id}-${FIELD_ORDER[section][0]}` : `${section}-add`);
  }

  function changeEntry(section, id, next) {
    setDraft(
      section,
      drafts[section].map((e) => (e.id === id ? next : e)),
    );
  }

  function close(s, section) {
    return {
      ...s,
      editing: { ...s.editing, [section]: false },
      drafts: { ...s.drafts, [section]: null },
      errors: { ...s.errors, [section]: {} },
      tried: { ...s.tried, [section]: false },
    };
  }

  function afterCloseFocus(section, list) {
    if (section === 'general') return 'general-edit';
    return list.length ? `${section}-edit` : `${section}-start`;
  }

  function saveSection(section) {
    const draft = drafts[section];
    const found = validators[section](draft);
    if (Object.keys(found).length) {
      setState((s) => ({
        ...s,
        errors: { ...s.errors, [section]: found },
        tried: { ...s.tried, [section]: true },
      }));
      setFocusId(firstErrorId(section, found, draft));
      return;
    }
    const value = section === 'general' ? cleanGeneral(draft) : newestFirst(draft.map(cleanEntry));
    const nextCv = { ...cv, [section]: value };
    const ok = save(nextCv, storage);
    setState((s) => ({ ...close(s, section), cv: nextCv, status: ok ? 'saved' : 'unavailable' }));
    setFocusId(afterCloseFocus(section, value));
  }

  function cancel(section) {
    setState((s) => close(s, section));
    setFocusId(afterCloseFocus(section, cv[section]));
  }

  const statusText = {
    never: 'Nothing saved yet',
    saved: 'Saved on this computer',
    damaged: 'Your saved CV could not be read. A copy was kept, and this is a fresh start.',
    unavailable: 'This browser is not letting the page save. Your CV will be lost when you close the tab.',
  }[status];

  const onPaper = {
    education: editing.education ? drafts.education : cv.education,
    experience: editing.experience ? drafts.experience : cv.experience,
  };

  return (
    <main className="cv">
      <div className="topline">
        <p className={status === 'damaged' || status === 'unavailable' ? 'saved warn' : 'saved'} role="status">
          {statusText}
        </p>
        <button type="button" className="secondary" onClick={() => window.print()}>
          Print
        </button>
      </div>

      <GeneralSection
        saved={cv.general}
        draft={drafts.general}
        editing={editing.general}
        errors={errors.general}
        onEdit={() => startEdit('general')}
        onChange={(d) => setDraft('general', d)}
        onSave={() => saveSection('general')}
        onCancel={cv.general.name ? () => cancel('general') : null}
      />

      <Tape
        education={onPaper.education}
        experience={onPaper.experience}
        now={now}
        editing={{ study: editing.education, work: editing.experience }}
      />

      <EntriesSection
        id="education"
        title="Education"
        noun="school"
        emptyText="No schools yet."
        saved={cv.education}
        draft={drafts.education}
        editing={editing.education}
        errors={errors.education}
        onEdit={() => startEdit('education')}
        onAdd={() => addEntry('education')}
        onRemove={(id) => removeEntry('education', id)}
        onChange={(id, next) => changeEntry('education', id, next)}
        onSave={() => saveSection('education')}
        onCancel={() => cancel('education')}
        renderItem={(e) => (
          <div className="item">
            <h3>{e.school}</h3>
            <p className="when">{formatRange(e.from, e.until)}</p>
            <p className="sub">{e.title}</p>
          </div>
        )}
        renderFields={(e, update, err) => {
          const set = (k) => (v) => update({ ...e, [k]: v });
          const id = (k) => `education-${e.id}-${k}`;
          return (
            <>
              <div className="pair">
                <Field id={id('school')} label="School" value={e.school} onChange={set('school')} error={err.school} maxLength={LIMITS.short} />
                <Field id={id('title')} label="What you studied" value={e.title} onChange={set('title')} error={err.title} maxLength={LIMITS.short} />
              </div>
              <div className="pair">
                <Field id={id('from')} label="From" type="month" placeholder="2020-09" value={e.from} onChange={set('from')} error={err.from} max={now} />
                <Field id={id('until')} label="Until (leave empty if still studying)" type="month" placeholder="2024-06" value={e.until} onChange={set('until')} error={err.until} />
              </div>
            </>
          );
        }}
      />

      <EntriesSection
        id="experience"
        title="Experience"
        noun="job"
        emptyText="No jobs yet."
        saved={cv.experience}
        draft={drafts.experience}
        editing={editing.experience}
        errors={errors.experience}
        onEdit={() => startEdit('experience')}
        onAdd={() => addEntry('experience')}
        onRemove={(id) => removeEntry('experience', id)}
        onChange={(id, next) => changeEntry('experience', id, next)}
        onSave={() => saveSection('experience')}
        onCancel={() => cancel('experience')}
        renderItem={(e) => (
          <div className="item">
            <h3>{e.company}</h3>
            <p className="when">{formatRange(e.from, e.until, e.current)}</p>
            <p className="sub">{e.position}</p>
            {e.duties && <p className="duties">{e.duties}</p>}
          </div>
        )}
        renderFields={(e, update, err) => {
          const set = (k) => (v) => update({ ...e, [k]: v });
          const id = (k) => `experience-${e.id}-${k}`;
          return (
            <>
              <div className="pair">
                <Field id={id('company')} label="Company" value={e.company} onChange={set('company')} error={err.company} maxLength={LIMITS.short} />
                <Field id={id('position')} label="Position" value={e.position} onChange={set('position')} error={err.position} maxLength={LIMITS.short} />
              </div>
              <Field id={id('duties')} as="textarea" rows={4} label="Main responsibilities" value={e.duties} onChange={set('duties')} error={err.duties} maxLength={LIMITS.duties + 50} />
              <div className="pair">
                <Field id={id('from')} label="From" type="month" placeholder="2020-09" value={e.from} onChange={set('from')} error={err.from} max={now} />
                {e.current ? (
                  <div className="field">
                    <span className="label-text">Until</span>
                    <p className="control still">now</p>
                  </div>
                ) : (
                  <Field id={id('until')} label="Until" type="month" placeholder="2023-04" value={e.until} onChange={set('until')} error={err.until} max={now} />
                )}
              </div>
              <label className="check">
                <input type="checkbox" checked={e.current} onChange={(ev) => update({ ...e, current: ev.target.checked })} />
                I still work here
              </label>
            </>
          );
        }}
      />
    </main>
  );
}
