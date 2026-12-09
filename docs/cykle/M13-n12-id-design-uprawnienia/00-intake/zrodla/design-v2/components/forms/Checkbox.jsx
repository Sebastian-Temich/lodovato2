import React from 'react';
import { Icon } from '../core/Icon.jsx';
export function Checkbox({ checked, defaultChecked = false, onCheckedChange, disabled, label, id }) {
  const [inner, setInner] = React.useState(defaultChecked);
  const on = checked ?? inner;
  const toggle = () => { if (disabled) return; const n = !on; setInner(n); onCheckedChange && onCheckedChange(n); };
  const box = (
    <button type="button" role="checkbox" id={id} aria-checked={on} aria-disabled={disabled} data-state={on ? 'checked' : 'unchecked'} className="ldw-check" onClick={toggle}>
      {on && <Icon name="Check" size={16} />}
    </button>
  );
  if (!label) return box;
  return <span className="ldw-choice" onClick={(e) => { if (e.target === e.currentTarget || e.target.tagName === 'SPAN') toggle(); }}>{box}<span>{label}</span></span>;
}
