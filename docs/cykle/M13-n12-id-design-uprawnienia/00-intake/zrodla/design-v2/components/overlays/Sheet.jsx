import React from 'react';
import { Icon } from '../core/Icon.jsx';
export function Sheet({ open = true, onOpenChange, title, description, children, footer, inline = false, width = 384 }) {
  if (!open) return null;
  const close = () => onOpenChange && onOpenChange(false);
  const panel = (
    <div role="dialog" className={'ldw-sheet' + (inline ? ' ldw-sheet--inline' : '')} style={inline ? undefined : { maxWidth: width }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {title && <h2 className="ldw-sheet__title">{title}</h2>}
        {description && <p className="ldw-dialog__desc">{description}</p>}
      </div>
      <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>{children}</div>
      {footer}
      <button type="button" className="ldw-dialog__close" onClick={close} aria-label="Zamknij"><Icon name="X" size={16} /></button>
    </div>
  );
  if (inline) return panel;
  return <>{<div className="ldw-overlay" onClick={close} />}{panel}</>;
}
