import React from 'react';
import { Icon } from '../core/Icon.jsx';
export function DropdownMenu({ trigger, items = [], align = 'end', label }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!open) return;
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);
  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      <div onClick={() => setOpen(!open)}>{trigger}</div>
      {open && (
        <div role="menu" className="ldw-menu" style={{ position: 'absolute', top: 'calc(100% + 4px)', zIndex: 50, [align === 'end' ? 'right' : 'left']: 0 }}>
          {label && <div className="ldw-menu__label">{label}</div>}
          {items.map((it, i) => it === 'separator'
            ? <div key={i} className="ldw-menu__sep" />
            : <button key={i} type="button" role="menuitem" className={'ldw-menu__item' + (it.danger ? ' ldw-menu__item--danger' : '')} onClick={() => { setOpen(false); it.onSelect && it.onSelect(); }}>
                {it.icon && <Icon name={it.icon} size={16} />}{it.label}
              </button>)}
        </div>
      )}
    </div>
  );
}
