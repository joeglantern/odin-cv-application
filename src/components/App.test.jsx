import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import App from './App';
import { KEY } from '../lib/storage';

const NOW = '2026-12';

function memory(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}

const savedCv = () => JSON.parse(storageRef.current.data.get(KEY));
const storageRef = { current: null };

function setup(initial) {
  const storage = memory(initial);
  storageRef.current = storage;
  const user = userEvent.setup();
  const utils = render(<App storage={storage} now={NOW} />);
  return { user, storage, ...utils };
}

const section = (name) => screen.getByRole('region', { name });
const month = (label, value, scope = document.body) =>
  fireEvent.change(within(scope).getByLabelText(label), { target: { value } });

async function saveName(user, name = 'Sam Rivera', email = '', phone = '') {
  await user.type(screen.getByLabelText('Full name'), name);
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (phone) await user.type(screen.getByLabelText('Phone'), phone);
  await user.click(screen.getByRole('button', { name: 'Save' }));
}

describe('first visit', () => {
  it('opens on the name form with nothing saved', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Your CV');
    expect(screen.getByText('Nothing saved yet')).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toHaveValue('');
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Add a school' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add a job' })).toBeInTheDocument();
    expect(screen.getByText('Add a school or a job and it lines up on the tape by date.')).toBeInTheDocument();
  });
});

describe('general details', () => {
  it('refuses an empty name, says why, focuses the box and saves nothing', async () => {
    const { user, storage } = setup();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Add your name.')).toBeInTheDocument();
    expect(screen.getByText('1 thing to fix')).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toHaveFocus();
    expect(screen.getByLabelText('Full name')).toHaveAttribute('aria-invalid', 'true');
    expect(storage.data.has(KEY)).toBe(false);
  });

  it('clears the error as soon as it is fixed', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.type(screen.getByLabelText('Full name'), 'S');
    expect(screen.queryByText('Add your name.')).toBeNull();
    expect(screen.queryByText(/to fix/)).toBeNull();
  });

  it('shows what was submitted and moves focus to Edit', async () => {
    const { user } = setup();
    await saveName(user, 'Sam Rivera', 'sam@example.com', '0712 000 000');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sam Rivera');
    expect(screen.getByText('sam@example.com')).toBeInTheDocument();
    expect(screen.getByText('0712 000 000')).toBeInTheDocument();
    expect(screen.queryByLabelText('Full name')).toBeNull();
    expect(screen.getByRole('button', { name: 'Edit name and contact details' })).toHaveFocus();
    expect(screen.getByText('Saved on this computer')).toBeInTheDocument();
    expect(savedCv().general).toEqual({ name: 'Sam Rivera', email: 'sam@example.com', phone: '0712 000 000' });
  });

  it('brings back the saved values to edit, and Cancel keeps the old ones', async () => {
    const { user } = setup();
    await saveName(user);
    await user.click(screen.getByRole('button', { name: 'Edit name and contact details' }));
    const name = screen.getByLabelText('Full name');
    expect(name).toHaveValue('Sam Rivera');
    expect(name).toHaveFocus();
    await user.clear(name);
    await user.type(name, 'Someone Else');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sam Rivera');
    await user.click(screen.getByRole('button', { name: 'Edit name and contact details' }));
    await user.clear(screen.getByLabelText('Full name'));
    await user.type(screen.getByLabelText('Full name'), 'Sam R.');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sam R.');
  });

  it('keeps everything typed when the save is refused', async () => {
    const { user } = setup();
    await saveName(user, 'Sam', 'sam.example.com', '0712 000 000');
    expect(screen.getByText(/needs an @/)).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toHaveValue('Sam');
    expect(screen.getByLabelText('Phone')).toHaveValue('0712 000 000');
    expect(screen.getByLabelText('Email')).toHaveFocus();
  });

  it('shows typed markup as text', async () => {
    const { user, container } = setup();
    await saveName(user, '<img src=x onerror=alert(1)>');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('<img src=x onerror=alert(1)>');
    expect(container.querySelector('img')).toBeNull();
  });

  it('can be filled and saved with the keyboard alone', async () => {
    const { user } = setup();
    await user.tab(); // Print
    await user.tab();
    expect(screen.getByLabelText('Full name')).toHaveFocus();
    await user.keyboard('Sam');
    await user.keyboard('{Enter}');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sam');
  });
});

describe('education', () => {
  it('adds a school and shows it with its dates and a bar on the tape', async () => {
    const { user, container } = setup();
    await saveName(user);
    await user.click(screen.getByRole('button', { name: 'Add a school' }));
    const edu = section('Education');
    expect(within(edu).getByLabelText('School')).toHaveFocus();
    await user.type(within(edu).getByLabelText('School'), 'University of Nairobi');
    await user.type(within(edu).getByLabelText('What you studied'), 'BSc Computer Science');
    month('From', '2016-09', edu);
    month('Until (leave empty if still studying)', '2020-08', edu);
    await user.click(within(edu).getByRole('button', { name: 'Save' }));
    expect(within(edu).getByRole('heading', { name: 'University of Nairobi' })).toBeInTheDocument();
    expect(within(edu).getByText('Sep 2016 – Aug 2020')).toBeInTheDocument();
    expect(within(edu).getByRole('button', { name: 'Edit education' })).toHaveFocus();
    const bar = container.querySelector('.bar.study');
    expect(bar).toHaveTextContent('University of Nairobi');
    expect(savedCv().education).toHaveLength(1);
  });

  it('shows the edited section on the tape as dashed while editing', async () => {
    const { user, container } = setup();
    await saveName(user);
    await user.click(screen.getByRole('button', { name: 'Add a school' }));
    const edu = section('Education');
    await user.type(within(edu).getByLabelText('School'), 'UoN');
    month('From', '2016-09', edu);
    expect(container.querySelector('.bar.study.editing')).toHaveTextContent('UoN');
  });

  it('removing the only school and saving brings back the empty section', async () => {
    const { user } = setup();
    await saveName(user);
    await user.click(screen.getByRole('button', { name: 'Add a school' }));
    await user.click(screen.getByRole('button', { name: 'Remove this school' }));
    expect(screen.getByRole('button', { name: 'Add a school' })).toHaveFocus();
    await user.click(within(section('Education')).getByRole('button', { name: 'Save' }));
    expect(screen.getByText('No schools yet.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add a school' })).toHaveFocus();
  });
});

describe('experience', () => {
  async function addJob(user, { company, position, from, until, current }) {
    const exp = section('Experience');
    const boxes = within(exp).getAllByLabelText('Company');
    const i = boxes.length - 1;
    await user.type(boxes[i], company);
    await user.type(within(exp).getAllByLabelText('Position')[i], position);
    fireEvent.change(within(exp).getAllByLabelText('From')[i], { target: { value: from } });
    if (until) fireEvent.change(within(exp).getAllByLabelText('Until')[i], { target: { value: until } });
    if (current) await user.click(within(exp).getAllByLabelText('I still work here')[i]);
  }

  it('refuses an end before the start and names the month to pick', async () => {
    const { user } = setup();
    await saveName(user);
    await user.click(screen.getByRole('button', { name: 'Add a job' }));
    await addJob(user, { company: 'Bramble Studio', position: 'Front-end developer', from: '2023-05', until: '2023-01' });
    const exp = section('Experience');
    await user.click(within(exp).getByRole('button', { name: 'Save' }));
    expect(within(exp).getByText('Ends before it starts. Pick May 2023 or later.')).toBeInTheDocument();
    expect(within(exp).getByLabelText('Until')).toHaveFocus();
    expect(savedCv().experience).toEqual([]);
    await user.click(within(exp).getByLabelText('I still work here'));
    expect(within(exp).queryByLabelText('Until')).toBeNull();
    expect(within(exp).getByText('now')).toBeInTheDocument();
    await user.click(within(exp).getByRole('button', { name: 'Save' }));
    expect(within(exp).getByText('May 2023 – now')).toBeInTheDocument();
  });

  it('lists jobs newest first, with responsibilities, and keeps the gap on the tape', async () => {
    const { user, container } = setup();
    await saveName(user);
    await user.click(screen.getByRole('button', { name: 'Add a job' }));
    await addJob(user, { company: 'Northline Logistics', position: 'Support engineer', from: '2020-08', until: '2023-04' });
    await user.click(screen.getByRole('button', { name: 'Add a job' }));
    expect(within(section('Experience')).getAllByLabelText('Company')[1]).toHaveFocus();
    await addJob(user, { company: 'Bramble Studio', position: 'Front-end developer', from: '2023-06', current: true });
    await user.type(within(section('Experience')).getAllByLabelText('Main responsibilities')[1], 'Builds booking pages.');
    await user.click(within(section('Experience')).getByRole('button', { name: 'Save' }));
    const names = within(section('Experience')).getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(names).toEqual(['Bramble Studio', 'Northline Logistics']);
    expect(screen.getByText('Builds booking pages.')).toBeInTheDocument();
    const [first, second] = [...container.querySelectorAll('.bar.work')].map((b) => ({
      left: parseFloat(b.style.left),
      width: parseFloat(b.style.width),
    }));
    expect(second.left).toBeGreaterThan(first.left + first.width);
  });

  it('counts every problem across several jobs and focuses the first', async () => {
    const { user } = setup();
    await saveName(user);
    await user.click(screen.getByRole('button', { name: 'Add a job' }));
    await user.click(screen.getByRole('button', { name: 'Add a job' }));
    await user.click(within(section('Experience')).getByRole('button', { name: 'Save' }));
    // Each empty job lacks company, position and start month.
    expect(screen.getByText('6 things to fix')).toBeInTheDocument();
    expect(within(section('Experience')).getAllByLabelText('Company')[0]).toHaveFocus();
  });
});

describe('saving between visits', () => {
  it('comes back after a reload exactly as saved', async () => {
    const { user, storage, unmount } = setup();
    await saveName(user, 'Sam Rivera');
    unmount();
    render(<App storage={storage} now={NOW} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sam Rivera');
    expect(screen.queryByLabelText('Full name')).toBeNull();
  });

  it('says so when the saved CV is unreadable, and keeps a copy', () => {
    const { storage } = setup({ [KEY]: '{oops' });
    expect(screen.getByText(/could not be read. A copy was kept/)).toBeInTheDocument();
    expect([...storage.data.values()]).toContain('{oops');
  });

  it('warns when the browser will not save', async () => {
    const blocked = {
      getItem: () => null,
      setItem() {
        throw new Error('quota');
      },
      removeItem() {},
    };
    const user = userEvent.setup();
    render(<App storage={blocked} now={NOW} />);
    await saveName(user, 'Sam');
    expect(screen.getByText(/not letting the page save/)).toBeInTheDocument();
  });
});

describe('less motion', () => {
  it('turns off the bar drawing and the button press when asked', () => {
    const tape = readFileSync('src/styles/tape.css', 'utf8');
    const app = readFileSync('src/styles/app.css', 'utf8');
    expect(tape).toMatch(/prefers-reduced-motion: reduce\)\s*{\s*\.bar\s*{\s*animation: none/);
    expect(app).toMatch(/prefers-reduced-motion: reduce\)[^@]*transform: none/);
  });
});
