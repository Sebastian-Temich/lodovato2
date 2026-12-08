import React from 'react';
import { Icon } from '../core/Icon.jsx';
const cx = (...a) => a.filter(Boolean).join(' ');

export function Card({ variant = 'default', interactive = false, className, ...rest }) {
  return <div className={cx('ldw-card', variant === 'strong' && 'ldw-card--strong', variant === 'elevated' && 'ldw-card--elevated', interactive && 'ldw-card--interactive', className)} {...rest} />;
}
export function CardHeader({ className, ...rest }) { return <div className={cx('ldw-card__header', className)} {...rest} />; }
export function CardTitle({ icon, className, children, ...rest }) {
  return <h3 className={cx('ldw-card__title', className)} {...rest}>{icon && (typeof icon === 'string' ? <Icon name={icon} size={20} /> : icon)}{children}</h3>;
}
export function CardDescription({ className, ...rest }) { return <p className={cx('ldw-card__desc', className)} {...rest} />; }
export function CardContent({ className, ...rest }) { return <div className={cx('ldw-card__content', className)} {...rest} />; }
export function CardFooter({ className, ...rest }) { return <div className={cx('ldw-card__footer', className)} {...rest} />; }
