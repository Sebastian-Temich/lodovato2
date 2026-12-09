import React from 'react';
import { Dialog } from './Dialog.jsx';
import { Button } from '../core/Button.jsx';
export function AlertDialog({ open = true, onOpenChange, title, description, cancelLabel = 'Anuluj', actionLabel = 'Potwierdź', actionVariant = 'default', onAction, inline = false }) {
  const close = () => onOpenChange && onOpenChange(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange} inline={inline} showClose={false} title={title} description={description}
      footer={<><Button variant="outline" onClick={close}>{cancelLabel}</Button><Button variant={actionVariant} onClick={() => { onAction && onAction(); close(); }}>{actionLabel}</Button></>} />
  );
}
