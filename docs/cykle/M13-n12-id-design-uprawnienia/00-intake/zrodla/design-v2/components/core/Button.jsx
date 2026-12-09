import React from 'react';
import { Icon } from './Icon.jsx';
const cx = (...a) => a.filter(Boolean).join(' ');

export function Button({ variant = 'default', size = 'default', block = false, icon, iconRight, loading = false, className, children, type = 'button', ...rest }) {
  const iconSize = size === 'lg' ? 16 : 16;
  const renderIcon = (i) => (typeof i === 'string' ? <Icon name={i} size={iconSize} /> : i);
  return (
    <button type={type} className={cx('ldw-btn', 'ldw-btn--' + variant, size !== 'default' && 'ldw-btn--' + size, block && 'ldw-btn--block', className)} {...rest}>
      {loading ? <Icon name="Loader2" size={iconSize} className="ldw-spin" /> : icon && renderIcon(icon)}
      {children}
      {iconRight && renderIcon(iconRight)}
    </button>
  );
}
