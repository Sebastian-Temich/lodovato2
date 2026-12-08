import React from 'react';
import { Icon } from '../core/Icon.jsx';
export function Accordion({ items = [], multiple = false, defaultOpen = [] }) {
  const [open, setOpen] = React.useState(defaultOpen);
  const toggle = (v) => setOpen((o) => o.includes(v) ? o.filter((x) => x !== v) : (multiple ? [...o, v] : [v]));
  return (
    <div>
      {items.map((it) => {
        const isOpen = open.includes(it.value);
        return (
          <div key={it.value} className="ldw-acc__item">
            <button type="button" className="ldw-acc__trigger" data-state={isOpen ? 'open' : 'closed'} onClick={() => toggle(it.value)}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>{it.title}</span>
              <Icon name="ChevronDown" size={16} />
            </button>
            {isOpen && <div className="ldw-acc__content">{it.content}</div>}
          </div>
        );
      })}
    </div>
  );
}
