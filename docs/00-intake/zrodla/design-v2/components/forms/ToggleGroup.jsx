import React from 'react';
export function ToggleGroup({ options = [], value, defaultValue, onValueChange }) {
  const [inner, setInner] = React.useState(defaultValue);
  const cur = value ?? inner;
  return (
    <div role="group" className="ldw-toggle-group">
      {options.map((o) => {
        const opt = typeof o === 'string' ? { value: o, label: o } : o;
        return (
          <button key={opt.value} type="button" className="ldw-toggle" data-state={cur === opt.value ? 'on' : 'off'}
            onClick={() => { setInner(opt.value); onValueChange && onValueChange(opt.value); }}>{opt.label}</button>
        );
      })}
    </div>
  );
}
