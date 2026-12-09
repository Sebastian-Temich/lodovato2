import React from 'react';
export function Tooltip({ content, children, side = 'top', maxWidth = 200 }) {
  const [show, setShow] = React.useState(false);
  const pos = side === 'top' ? { bottom: 'calc(100% + 4px)' } : { top: 'calc(100% + 4px)' };
  return (
    <span style={{ position: 'relative', display: 'inline-flex' }} onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      {show && <span role="tooltip" className="ldw-tooltip" style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', width: 'max-content', maxWidth, ...pos }}>{content}</span>}
    </span>
  );
}
