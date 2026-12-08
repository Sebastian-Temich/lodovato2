import React from 'react';
import { Icon } from '../core/Icon.jsx';
const TONES = {
  default: { bg: 'hsl(var(--brand-peach))', fg: '#000' },
  amber: { bg: 'var(--status-amber-100)', fg: 'var(--status-amber-700)' },
  blue: { bg: 'var(--status-blue-100)', fg: 'var(--status-blue-700)' },
  red: { bg: 'hsl(var(--brand-red) / .1)', fg: 'hsl(var(--brand-red))' },
};
export function KPICard({ icon = 'Package', label, value, tone = 'default', onClick }) {
  const t = TONES[tone] || TONES.default;
  return (
    <div className={'ldw-card ldw-card--strong'} onClick={onClick} style={{ padding: 16, cursor: onClick ? 'pointer' : undefined, transition: 'box-shadow 150ms' }}
      onMouseEnter={(e) => onClick && (e.currentTarget.style.boxShadow = 'var(--shadow-md)')} onMouseLeave={(e) => (e.currentTarget.style.boxShadow = '')}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-lg)', background: t.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon name={icon} size={20} color={t.fg} />
        </div>
        <div style={{ minWidth: 0 }}>
          <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'hsl(var(--muted-foreground))', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</p>
          <p style={{ fontSize: 18, lineHeight: '28px', fontWeight: 900, color: t.fg }}>{value}</p>
        </div>
      </div>
    </div>
  );
}
