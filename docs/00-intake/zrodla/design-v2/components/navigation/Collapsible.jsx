import React from 'react';
export function Collapsible({ trigger, children, defaultOpen = false, open, onOpenChange }) {
  const [inner, setInner] = React.useState(defaultOpen);
  const isOpen = open ?? inner;
  const toggle = () => { setInner(!isOpen); onOpenChange && onOpenChange(!isOpen); };
  return (
    <div data-state={isOpen ? 'open' : 'closed'}>
      <div onClick={toggle} style={{ cursor: 'pointer' }}>{typeof trigger === 'function' ? trigger(isOpen) : trigger}</div>
      {isOpen && children}
    </div>
  );
}
