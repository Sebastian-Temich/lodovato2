import React from 'react';
export function Progress({ value = 0, height = 16, color, className }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-valuenow={v} className={['ldw-progress', className].filter(Boolean).join(' ')} style={{ height }}>
      <div style={{ transform: 'translateX(-' + (100 - v) + '%)', background: color }} />
    </div>
  );
}
