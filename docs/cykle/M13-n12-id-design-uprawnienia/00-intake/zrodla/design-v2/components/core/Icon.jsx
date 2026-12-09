import React from 'react';

/** Renders a Lucide icon by PascalCase name. Requires the lucide UMD script (window.lucide) on the page. */
export function Icon({ name, size = 16, strokeWidth = 2, color = 'currentColor', className, style }) {
  const L = typeof window !== 'undefined' ? window.lucide : null;
  const node = L && ((L.icons && L.icons[name]) || L[name]);
  if (!node || !Array.isArray(node)) {
    return <span aria-hidden="true" className={className} style={{ display: 'inline-block', width: size, height: size, flexShrink: 0, ...style }} />;
  }
  const children = node[0] === 'svg' ? node[2] : node;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className}
      style={{ flexShrink: 0, ...style }} aria-hidden="true">
      {children.map(([tag, attrs], i) => React.createElement(tag, { key: i, ...attrs }))}
    </svg>
  );
}
