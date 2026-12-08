import React from 'react';
export function Popover({ trigger, children, open, onOpenChange, width = 288, align = 'center' }) {
  const [inner, setInner] = React.useState(false);
  const isOpen = open ?? inner;
  const set = (v) => { setInner(v); onOpenChange && onOpenChange(v); };
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!isOpen) return;
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) set(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [isOpen]);
  const pos = align === 'start' ? { left: 0 } : align === 'end' ? { right: 0 } : { left: '50%', transform: 'translateX(-50%)' };
  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block', width: '100%' }}>
      <div onClick={() => set(!isOpen)}>{trigger}</div>
      {isOpen && <div className="ldw-popover" style={{ position: 'absolute', top: 'calc(100% + 4px)', width, ...pos }}>{typeof children === 'function' ? children(() => set(false)) : children}</div>}
    </div>
  );
}
