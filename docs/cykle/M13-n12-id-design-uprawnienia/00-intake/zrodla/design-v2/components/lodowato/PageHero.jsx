import React from 'react';
export function PageHero({ title, description, size = 'md', children }) {
  const big = size === 'lg';
  return (
    <div className="ldw-hero" style={{ padding: big ? 32 : 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0, flex: '1 1 320px' }}>
          <h1 style={{ fontSize: big ? 30 : 24, lineHeight: big ? '36px' : '32px', fontWeight: 900, letterSpacing: '-0.025em', textTransform: 'uppercase', color: '#000' }}>{title}</h1>
          {description && <p style={{ marginTop: big ? 8 : 4, fontSize: 16, lineHeight: '24px', fontWeight: 500, color: 'hsl(var(--brand-black) / .7)', textWrap: 'pretty' }}>{description}</p>}
        </div>
        {children && <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>{children}</div>}
      </div>
    </div>
  );
}
