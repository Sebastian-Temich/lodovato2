import React from 'react';
import { Icon } from '../core/Icon.jsx';
export function ActionTile({ icon = 'IceCream', label, description, highlight = false, onClick }) {
  return (
    <div role="button" tabIndex={0} className={'ldw-action' + (highlight ? ' ldw-action--hl' : '')} onClick={onClick}>
      <div style={{ width: 56, height: 56, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12, background: highlight ? '#000' : 'hsl(var(--brand-peach))' }}>
        <Icon name={icon} size={28} color={highlight ? '#fff' : '#000'} />
      </div>
      <h3 style={{ fontWeight: 900, fontSize: 14, lineHeight: 1.25, textTransform: 'uppercase', letterSpacing: '.025em', color: '#000' }}>{label}</h3>
      {description && <p style={{ fontSize: 12, lineHeight: 1.25, color: 'hsl(var(--muted-foreground))', marginTop: 4 }}>{description}</p>}
    </div>
  );
}
