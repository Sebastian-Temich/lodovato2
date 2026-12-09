import React from 'react';
export function Separator({ orientation = 'horizontal', color, style }) {
  const s = orientation === 'horizontal' ? { height: 1, width: '100%' } : { width: 1, alignSelf: 'stretch' };
  return <div role="separator" className="ldw-sep" style={{ ...s, background: color, ...style }} />;
}
