import React from 'react';
import { Icon } from '../core/Icon.jsx';
const cx = (...a) => a.filter(Boolean).join(' ');

export function Input({ size = 'default', icon, trailing, className, style, ...rest }) {
  const pad = size === 'xl' ? 56 : 36;
  const input = <input className={cx('ldw-input', size !== 'default' && 'ldw-input--' + size, className)} style={{ ...(icon ? { paddingLeft: pad } : null), ...(trailing ? { paddingRight: 48 } : null), ...style }} {...rest} />;
  if (!icon && !trailing) return input;
  const iSize = size === 'xl' ? 24 : 16;
  return (
    <div className="ldw-input-wrap">
      {icon && <span className="ldw-input-icon" style={{ left: size === 'xl' ? 16 : 12 }}>{typeof icon === 'string' ? <Icon name={icon} size={iSize} /> : icon}</span>}
      {input}
      {trailing}
    </div>
  );
}
