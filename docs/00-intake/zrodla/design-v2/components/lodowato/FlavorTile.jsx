import React from 'react';
import { Icon } from '../core/Icon.jsx';
const LIGHT = ['#FEF3C7', '#FECACA', '#FDE68A', '#D1FAE5'];
export function FlavorTile({ name, color = '#FEF3C7', onClick }) {
  const light = LIGHT.includes(String(color).toUpperCase());
  return (
    <div role="button" tabIndex={0} className="ldw-flavor" style={{ background: color }} onClick={onClick}>
      <div style={{ width: 56, height: 56, borderRadius: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: light ? 'hsl(var(--brand-black) / .1)' : 'rgb(255 255 255 / .2)' }}>
        <Icon name="IceCream" size={32} color={light ? '#000' : '#fff'} />
      </div>
      <span style={{ fontSize: 18, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.025em', textAlign: 'center', color: light ? '#000' : '#fff' }}>{name}</span>
    </div>
  );
}
