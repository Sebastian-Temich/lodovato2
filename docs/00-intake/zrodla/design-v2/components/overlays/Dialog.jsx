import React from 'react';
import { Icon } from '../core/Icon.jsx';
export function Dialog({ open = true, onOpenChange, title, description, children, footer, maxWidth = 512, inline = false, showClose = true, titleAlign = 'left', titleStyle }) {
  if (!open) return null;
  const close = () => onOpenChange && onOpenChange(false);
  const panel = (
    <div role="dialog" aria-modal={!inline} className={'ldw-dialog' + (inline ? ' ldw-dialog--inline' : '')} style={{ maxWidth }}>
      {(title || description) && (
        <div className="ldw-dialog__header" style={{ textAlign: titleAlign }}>
          {title && <h2 className="ldw-dialog__title" style={titleStyle}>{title}</h2>}
          {description && <p className="ldw-dialog__desc">{description}</p>}
        </div>
      )}
      {children}
      {footer && <div className="ldw-dialog__footer">{footer}</div>}
      {showClose && <button type="button" className="ldw-dialog__close" onClick={close} aria-label="Zamknij"><Icon name="X" size={16} /></button>}
    </div>
  );
  if (inline) return panel;
  return <>{<div className="ldw-overlay" onClick={close} />}{panel}</>;
}
