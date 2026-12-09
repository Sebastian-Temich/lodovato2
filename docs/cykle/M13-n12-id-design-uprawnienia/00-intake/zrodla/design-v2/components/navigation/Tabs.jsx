import React from 'react';
import { Icon } from '../core/Icon.jsx';
export function Tabs({ tabs = [], value, defaultValue, onValueChange, variant = 'default', fullWidth = false, children }) {
  const [inner, setInner] = React.useState(defaultValue ?? (tabs[0] && tabs[0].value));
  const cur = value ?? inner;
  const listCls = ['ldw-tabs__list', fullWidth && 'ldw-tabs__list--full', variant === 'bold' && 'ldw-tabs__list--bold'].filter(Boolean).join(' ');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div role="tablist" className={listCls} style={fullWidth ? { gridTemplateColumns: 'repeat(' + tabs.length + ', minmax(0,1fr))' } : undefined}>
        {tabs.map((t) => (
          <button key={t.value} role="tab" type="button" className="ldw-tabs__trigger" data-state={cur === t.value ? 'active' : 'inactive'}
            onClick={() => { setInner(t.value); onValueChange && onValueChange(t.value); }}>
            {t.icon && (typeof t.icon === 'string' ? <Icon name={t.icon} size={16} /> : t.icon)}
            {t.label && <span>{t.label}</span>}
          </button>
        ))}
      </div>
      {typeof children === 'function' ? children(cur) : children}
    </div>
  );
}
