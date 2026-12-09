import React from 'react';
import { Button } from '../core/Button.jsx';
import { Icon } from '../core/Icon.jsx';
export function PinPad({ length = 4, error = false, onSubmit, onCancel }) {
  const [pin, setPin] = React.useState('');
  const [err, setErr] = React.useState(false);
  const isErr = error || err;
  const digit = (d) => { if (pin.length < length) { setPin(pin + d); setErr(false); } };
  const submit = () => { const ok = onSubmit ? onSubmit(pin) : true; if (ok === false) { setErr(true); } setPin(''); };
  const keys = ['1','2','3','4','5','6','7','8','9','','0','del'];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, padding: '16px 0', fontFamily: 'var(--font-sans)' }}>
      <div style={{ display: 'flex', gap: 12 }}>
        {Array.from({ length }).map((_, i) => <div key={i} className="ldw-pin-dot" data-filled={!!pin[i]} data-error={isErr}>{pin[i] ? '●' : ''}</div>)}
      </div>
      {isErr && <p style={{ color: 'hsl(var(--brand-red))', fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: '.025em' }}>Błędny PIN</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 80px)', gap: 12 }}>
        {keys.map((k, i) => k === '' ? <div key={i} /> : k === 'del'
          ? <Button key={i} variant="outline" className="ldw-pin-key" style={{ height: 80 }} disabled={!pin.length} onClick={() => setPin(pin.slice(0, -1))}><Icon name="Delete" size={24} /></Button>
          : <Button key={i} variant="outline" className="ldw-pin-key" style={{ height: 80 }} onClick={() => digit(k)}>{k}</Button>)}
      </div>
      <div style={{ display: 'flex', gap: 12, width: '100%' }}>
        <Button variant="outline" style={{ flex: 1, height: 48 }} onClick={() => { setPin(''); onCancel && onCancel(); }}>Anuluj</Button>
        <Button variant="brand" style={{ flex: 1, height: 48 }} disabled={pin.length !== length} onClick={submit}>Zatwierdź</Button>
      </div>
    </div>
  );
}
