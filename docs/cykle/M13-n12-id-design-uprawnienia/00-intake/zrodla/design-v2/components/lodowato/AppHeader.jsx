import React from 'react';
import { Button } from '../core/Button.jsx';
export function AppHeader({ role = 'ADMINISTRATOR', userName, onLogout }) {
  return (
    <header className="ldw-header">
      <div className="ldw-header__inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
          <span style={{ fontSize: 20, lineHeight: '28px', fontWeight: 900, letterSpacing: '-0.025em', color: '#000', flexShrink: 0 }}>LODOWATO</span>
          <div style={{ height: 24, width: 1, background: 'hsl(var(--brand-black) / .2)', flexShrink: 0 }} />
          <span style={{ fontSize: 14, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: '#000', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{role}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {userName && <span style={{ fontSize: 14, fontWeight: 500, color: 'hsl(var(--brand-black) / .7)' }}>{userName}</span>}
          <Button variant="logout" size="sm" icon="LogOut" onClick={onLogout}>Wyloguj</Button>
        </div>
      </div>
    </header>
  );
}
