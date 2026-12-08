import React from 'react';
export function Label({ caps = false, className, ...rest }) {
  return <label className={['ldw-label', caps && 'ldw-label--caps', className].filter(Boolean).join(' ')} {...rest} />;
}
