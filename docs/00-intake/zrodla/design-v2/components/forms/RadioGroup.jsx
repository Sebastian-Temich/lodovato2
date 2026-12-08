import React from 'react';
export function RadioGroup({ options = [], value, defaultValue, onValueChange, direction = 'column' }) {
  const [inner, setInner] = React.useState(defaultValue);
  const cur = value ?? inner;
  return (
    <div role="radiogroup" style={{ display: 'flex', flexDirection: direction, gap: direction === 'row' ? 16 : 8 }}>
      {options.map((o) => {
        const opt = typeof o === 'string' ? { value: o, label: o } : o;
        const on = cur === opt.value;
        const pick = () => { if (opt.disabled) return; setInner(opt.value); onValueChange && onValueChange(opt.value); };
        return (
          <span key={opt.value} className="ldw-choice" onClick={pick}>
            <button type="button" role="radio" aria-checked={on} aria-disabled={opt.disabled} data-state={on ? 'checked' : 'unchecked'} className="ldw-radio" />
            <span>{opt.label}</span>
          </span>
        );
      })}
    </div>
  );
}
