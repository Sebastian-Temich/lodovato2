import React from 'react';
export function Select({ options = [], placeholder, className, ...rest }) {
  return (
    <select className={['ldw-select', className].filter(Boolean).join(' ')} {...rest}>
      {placeholder && <option value="" disabled>{placeholder}</option>}
      {options.map((o) => typeof o === 'string'
        ? <option key={o} value={o}>{o}</option>
        : <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
    </select>
  );
}
