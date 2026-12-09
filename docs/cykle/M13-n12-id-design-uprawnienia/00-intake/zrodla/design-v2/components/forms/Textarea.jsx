import React from 'react';
export function Textarea({ className, ...rest }) {
  return <textarea className={['ldw-textarea', className].filter(Boolean).join(' ')} {...rest} />;
}
