import { useEffect, useState } from 'react';
import { layoutTape } from '../lib/cv';
import '../styles/tape.css';

// About how wide a label is at 13px in Archivo, plus the bar's padding.
const labelWidth = (text) => text.length * 7.3 + 18;

// Watches how wide the tape is, so a label only goes inside a bar it fits in.
// A callback ref, because the band only appears once the first bar does.
function useWidth() {
  const [el, setEl] = useState(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const watch = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    watch.observe(el);
    return () => watch.disconnect();
  }, [el]);
  return [setEl, width];
}

// The years drawn as a tape measure, with one bar per school or job.
export default function Tape({ education, experience, now, editing }) {
  const { years, bars, yearWidth } = layoutTape(education, experience, now);
  const [bandRef, bandWidth] = useWidth();

  if (!bars.length) {
    return (
      <div className="tape-block">
        <div className="tape empty" aria-hidden="true">
          <div className="band">
            <span className="tick" style={{ right: 80 }} />
            <span className="year" style={{ right: 20, transform: 'none' }}>{years[0]}</span>
          </div>
          <span className="case">now</span>
        </div>
        <p className="tape-note">Add a school or a job and it lines up on the tape by date.</p>
      </div>
    );
  }

  return (
    <div className="tape-block">
      <div className="tape" aria-hidden="true">
        <div className="band" ref={bandRef}>
          {years.map((y, i) => (
            <span key={y}>
              <span className="tick" style={{ left: `${i * yearWidth}%` }} />
              <span className="year" style={{ left: `${(i + 0.5) * yearWidth}%` }}>
                <span className="full">{y}</span>
                <span className="short">{String(y).slice(2)}</span>
              </span>
            </span>
          ))}
        </div>
        <span className="case">now</span>
        <ol className="bars">
          {bars.map((bar) => {
            // Before the width is known (first paint, tests), guess from the share of the tape.
            const fits = bandWidth ? (bar.width / 100) * bandWidth >= labelWidth(bar.label) : bar.width >= 30;
            const cls = `bar ${bar.kind}${editing[bar.kind] ? ' editing' : ''}`;
            const anchor =
              bar.left > 50 ? { right: `${Math.max(100 - bar.left - bar.width, 0)}%` } : { left: `${bar.left}%` };
            return (
              <li key={bar.id} className={fits ? 'bar-row' : 'bar-row labelled'}>
                {!fits && (
                  <span className="above" style={anchor}>
                    {bar.label}
                  </span>
                )}
                <span className={cls} style={{ left: `${bar.left}%`, width: `${bar.width}%` }}>
                  {fits && bar.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <p className="tape-note">
        Filled bars are jobs. Outlined bars are studies.
        {(editing.study || editing.work) && ' Dashed bars are the ones you are editing.'}
      </p>
    </div>
  );
}
