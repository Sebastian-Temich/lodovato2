import React from 'react';
import { Icon } from '../core/Icon.jsx';
export function ConnectionStatus({ status = 'offline' }) {
  const online = status === 'online';
  return (
    <div style={{ padding: '8px 16px', textAlign: 'center', fontSize: 14, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      background: online ? 'var(--status-green)' : 'var(--status-orange)', color: '#fff', fontFamily: 'var(--font-sans)' }}>
      <Icon name={online ? 'Wifi' : 'WifiOff'} size={16} />
      {online ? 'Połączenie przywrócone' : 'Tryb offline — dane mogą być nieaktualne'}
    </div>
  );
}
