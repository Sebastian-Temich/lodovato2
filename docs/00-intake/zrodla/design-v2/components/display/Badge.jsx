import React from 'react';
import { Icon } from '../core/Icon.jsx';
export function Badge({ variant = 'default', icon, className, style, children, ...rest }) {
  return (
    <span className={['ldw-badge', 'ldw-badge--' + variant, className].filter(Boolean).join(' ')} style={style} {...rest}>
      {icon && (typeof icon === 'string' ? <Icon name={icon} size={12} /> : icon)}{children}
    </span>
  );
}
