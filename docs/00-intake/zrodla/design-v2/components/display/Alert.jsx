import React from 'react';
import { Icon } from '../core/Icon.jsx';
const ICONS = { default: 'Info', destructive: 'AlertCircle', error: 'AlertCircle', warning: 'AlertTriangle', info: 'Info' };
const TINT = { error: 'hsl(var(--brand-red))', warning: 'var(--status-amber)', info: 'var(--status-blue)' };
export function Alert({ variant = 'default', title, icon, children, action, className }) {
  const ic = icon === null ? null : (icon || ICONS[variant]);
  return (
    <div role="alert" className={['ldw-alert', 'ldw-alert--' + variant, className].filter(Boolean).join(' ')}>
      {ic && (typeof ic === 'string' ? <Icon name={ic} size={variant === 'default' || variant === 'destructive' ? 16 : 20} color={TINT[variant]} /> : ic)}
      <div style={{ flex: 1, minWidth: 0 }}>
        {title && <div className="ldw-alert__title">{title}</div>}
        <div style={{ fontSize: 14 }}>{children}</div>
      </div>
      {action}
    </div>
  );
}
