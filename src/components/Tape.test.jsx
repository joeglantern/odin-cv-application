import { render, act } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import Tape from './Tape';

const NOW = '2026-12';
const school = { id: 's', school: 'University of Nairobi', title: 'BSc', from: '2016-09', until: '2020-08' };
const course = { id: 'c', school: 'The Odin Project', title: 'JS', from: '2025-12', until: '' };
const none = { study: false, work: false };

let observed;
function fakeResizeObserver() {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb) {
        this.cb = cb;
        observed = this;
      }
      observe() {}
      disconnect() {}
    },
  );
}
const resize = (width) => act(() => observed.cb([{ contentRect: { width } }]));

afterEach(() => vi.unstubAllGlobals());

describe('labels on the tape', () => {
  it('never cuts a label: it goes above a bar too short for it', () => {
    const { container } = render(<Tape education={[school, course]} experience={[]} now={NOW} editing={none} />);
    const rows = container.querySelectorAll('.bar-row');
    expect(rows[0].querySelector('.bar')).toHaveTextContent('University of Nairobi');
    expect(rows[1].querySelector('.bar')).toHaveTextContent('');
    expect(rows[1].querySelector('.above')).toHaveTextContent('The Odin Project');
  });

  it('moves labels out of bars when the tape gets narrow, and back when it widens', () => {
    fakeResizeObserver();
    const { container } = render(<Tape education={[school]} experience={[]} now={NOW} editing={none} />);
    resize(800);
    expect(container.querySelector('.bar')).toHaveTextContent('University of Nairobi');
    resize(300);
    expect(container.querySelector('.bar')).toHaveTextContent('');
    expect(container.querySelector('.above')).toHaveTextContent('University of Nairobi');
    resize(800);
    expect(container.querySelector('.above')).toBeNull();
  });

  it('starts watching the width when the first bar arrives on an empty tape', () => {
    fakeResizeObserver();
    observed = null;
    const { container, rerender } = render(<Tape education={[]} experience={[]} now={NOW} editing={none} />);
    expect(observed).toBeNull();
    rerender(<Tape education={[school]} experience={[]} now={NOW} editing={none} />);
    expect(observed).not.toBeNull();
    resize(300);
    expect(container.querySelector('.above')).toHaveTextContent('University of Nairobi');
  });

  it('anchors a label on the right half to the end of its bar, so it stays on the page', () => {
    const { container } = render(<Tape education={[school, course]} experience={[]} now={NOW} editing={none} />);
    const above = container.querySelector('.above');
    expect(above.style.right).toBe('0%');
    expect(above.style.left).toBe('');
  });

  it('explains dashed bars only while a section is being edited', () => {
    const { container, rerender } = render(<Tape education={[school]} experience={[]} now={NOW} editing={none} />);
    expect(container.querySelector('.tape-note').textContent).not.toMatch(/Dashed/);
    rerender(<Tape education={[school]} experience={[]} now={NOW} editing={{ study: true, work: false }} />);
    expect(container.querySelector('.tape-note').textContent).toMatch(/Dashed bars are the ones you are editing/);
  });

  it('shows the empty tape with just this year before anything is added', () => {
    const { container } = render(<Tape education={[]} experience={[]} now={NOW} editing={none} />);
    expect(container.querySelector('.year')).toHaveTextContent('2026');
    expect(container.querySelector('.bar')).toBeNull();
  });
});
