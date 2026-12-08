import React from 'react';
import { Icon } from '../core/Icon.jsx';
const MAP = {
  submitted: ['Złożone', 'var(--status-amber)', '#fff', 'Clock'],
  accepted: ['Przyjęte do realizacji', 'var(--status-blue)', '#fff', 'CheckCircle'],
  ready_for_dispatch: ['Spakowane', 'var(--status-indigo)', '#fff', 'Package'],
  in_route: ['W dostawie', 'var(--status-violet)', '#fff', 'Truck'],
  delivered: ['Dostarczone', 'var(--status-emerald)', '#fff', 'CheckCircle'],
  partial: ['Dostarczone częściowo', 'var(--status-orange)', '#fff', 'AlertTriangle'],
  cancelled: ['Anulowane', 'hsl(var(--muted))', 'hsl(var(--muted-foreground))', 'XCircle'],
  rejected: ['Odrzucone', 'hsl(var(--destructive))', 'hsl(var(--destructive-foreground))', 'XCircle'],
};
export function StatusBadge({ status = 'submitted', showIcon = false, label }) {
  const [text, bg, fg, ic] = MAP[status] || MAP.submitted;
  return (
    <span className="ldw-badge" style={{ background: bg, color: fg }}>
      {showIcon && <Icon name={ic} size={12} />}{label || text}
    </span>
  );
}
