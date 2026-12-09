import React from 'react';
import { Icon } from '../core/Icon.jsx';
export function Toast({ title, description, variant = 'default', onClose, action }) {
  return (
    <div role="status" className={'ldw-toast' + (variant === 'destructive' ? ' ldw-toast--destructive' : '')}>
      <div style={{ display: 'grid', gap: 4 }}>
        {title && <div className="ldw-toast__title">{title}</div>}
        {description && <div className="ldw-toast__desc">{description}</div>}
      </div>
      {action}
      {onClose && <button type="button" className="ldw-dialog__close" style={{ right: 8, top: 8 }} onClick={onClose} aria-label="Zamknij"><Icon name="X" size={16} /></button>}
    </div>
  );
}
