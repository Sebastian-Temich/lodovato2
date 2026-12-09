import React from 'react';
export function Table({ columns = [], rows = [], compact = false, className }) {
  return (
    <div className="ldw-table-wrap">
      <table className={['ldw-table', compact && 'ldw-table--compact', className].filter(Boolean).join(' ')}>
        <thead><tr>{columns.map((c) => <th key={c.key} style={{ textAlign: c.align || 'left', width: c.width }}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id ?? i}>{columns.map((c) => <td key={c.key} style={{ textAlign: c.align || 'left' }}>{c.render ? c.render(r) : r[c.key]}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
