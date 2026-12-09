import React from 'react';
export function Skeleton({ width = '100%', height = 16, radius, className, style }) {
  return <div className={['ldw-skeleton', className].filter(Boolean).join(' ')} style={{ width, height, borderRadius: radius, ...style }} />;
}
