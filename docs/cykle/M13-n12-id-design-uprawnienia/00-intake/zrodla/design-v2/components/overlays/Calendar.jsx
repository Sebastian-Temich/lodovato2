import React from 'react';
import { Icon } from '../core/Icon.jsx';
const MONTHS = ['styczeń','luty','marzec','kwiecień','maj','czerwiec','lipiec','sierpień','wrzesień','październik','listopad','grudzień'];
const DOW = ['pn','wt','śr','cz','pt','so','nd'];
const same = (a, b) => a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
export function Calendar({ value, onChange, minDate, today = new Date() }) {
  const base = value || today;
  const [view, setView] = React.useState(new Date(base.getFullYear(), base.getMonth(), 1));
  const first = (view.getDay() + 6) % 7;
  const days = [];
  for (let i = 0; i < 42; i++) days.push(new Date(view.getFullYear(), view.getMonth(), i - first + 1));
  const min = minDate ? new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate()) : null;
  return (
    <div className="ldw-cal">
      <div className="ldw-cal__head">
        <button type="button" className="ldw-cal__nav" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}><Icon name="ChevronLeft" size={16} /></button>
        <span>{MONTHS[view.getMonth()]} {view.getFullYear()}</span>
        <button type="button" className="ldw-cal__nav" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}><Icon name="ChevronRight" size={16} /></button>
      </div>
      <div className="ldw-cal__grid">
        {DOW.map((d) => <div key={d} className="ldw-cal__dow">{d}</div>)}
        {days.map((d) => (
          <button key={d.toISOString()} type="button" className="ldw-cal__day" disabled={min && d < min}
            data-outside={d.getMonth() !== view.getMonth()} data-today={same(d, today)} data-selected={same(d, value)}
            onClick={() => onChange && onChange(d)}>{d.getDate()}</button>
        ))}
      </div>
    </div>
  );
}
