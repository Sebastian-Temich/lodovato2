import React from 'react';
import { Icon } from '../core/Icon.jsx';
export function SummaryTile({ icon = 'Package', label, value, unit = 'szt', highlight = false }) {
  return (
    <div style={{ borderRadius: 'var(--radius-lg)', border: '1px solid ' + (highlight ? 'hsl(var(--brand-black) / .4)' : 'hsl(var(--brand-black) / .1)'), padding: 10, background: highlight ? 'hsl(var(--brand-peach) / .3)' : 'hsl(var(--card))' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'hsl(var(--muted-foreground))', marginBottom: 4 }}>
        <Icon name={icon} size={16} />
        <p style={{ fontSize: 10, textTransform: 'uppercase', fontWeight: 700, letterSpacing: '.05em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</p>
      </div>
      <p style={{ fontSize: 20, lineHeight: '28px', fontWeight: 900, fontVariantNumeric: 'tabular-nums' }}>
        {value} <span style={{ fontSize: 11, fontWeight: 700, color: 'hsl(var(--muted-foreground))' }}>{unit}</span>
      </p>
    </div>
  );
}
