import React from 'react';
export function Switch({ checked, defaultChecked = false, onCheckedChange, disabled, label }) {
  const [inner, setInner] = React.useState(defaultChecked);
  const on = checked ?? inner;
  const toggle = () => { if (disabled) return; const n = !on; setInner(n); onCheckedChange && onCheckedChange(n); };
  const sw = <button type="button" role="switch" aria-checked={on} aria-disabled={disabled} data-state={on ? 'checked' : 'unchecked'} className="ldw-switch" onClick={toggle}><span /></button>;
  if (!label) return sw;
  return <span className="ldw-choice">{sw}<span onClick={toggle}>{label}</span></span>;
}
