(() => {
const { Button, Icon, Toast } = window.LodowatoDesignSystem_3fea07;

const DEVICES = { phone: { w: 390, h: 844, r: 44, b: 10 }, tablet: { w: 1180, h: 820, r: 28, b: 12 } };

function DeviceFrame({ device, label, children }) {
  const d = DEVICES[device];
  const W = d.w + d.b * 2, H = d.h + d.b * 2;
  const [vw, setVw] = React.useState(() => document.documentElement.clientWidth || 1280);
  React.useLayoutEffect(() => {
    const el = document.documentElement;
    const h = () => { const w = el.clientWidth; if (w > 100) setVw(w); };
    h();
    const ro = new ResizeObserver(h); ro.observe(el);
    window.addEventListener('resize', h);
    return () => { ro.disconnect(); window.removeEventListener('resize', h); };
  }, []);
  const scale = vw > 100 ? Math.max(0.3, Math.min(1, (vw - 48) / W)) : 1;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: '#6b6b6b' }}>{label}{scale < 1 ? ' · ' + Math.round(scale * 100) + '%' : ''}</span>
      <div style={{ width: W * scale, height: H * scale, position: 'relative' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, transform: 'scale(' + scale + ')', transformOrigin: 'top left', width: W, height: H, borderRadius: d.r, border: d.b + 'px solid #111', boxShadow: 'var(--shadow-2xl)', overflow: 'hidden', background: 'hsl(var(--content))', position: 'relative', flexShrink: 0 }}>
        <div style={{ width: d.w, height: d.h, position: 'relative', overflow: 'hidden', display: 'flex' }}>{children}</div>
      </div>
      </div>
    </div>
  );
}

function MTopBar({ place, right }) {
  return (
    <div style={{ height: 56, flexShrink: 0, background: 'hsl(var(--brand-peach))', borderBottom: '1px solid hsl(var(--brand-black) / .1)', display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px' }}>
      <span style={{ fontSize: 18, fontWeight: 900, letterSpacing: '-0.025em' }}>LODOWATO</span>
      <span style={{ width: 1, height: 20, background: 'hsl(var(--brand-black) / .2)' }} />
      <span style={{ flex: 1, minWidth: 0, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{place}</span>
      {right}
    </div>
  );
}

function NavBtn({ it, on, onClick, rail }) {
  return (
    <button type="button" onClick={onClick} style={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: rail ? 76 : 64, flex: rail ? 'none' : 1, width: rail ? '100%' : 'auto', fontFamily: 'var(--font-sans)', position: 'relative' }}>
      <span style={{ width: 56, height: 32, borderRadius: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: on ? '#000' : 'transparent', transition: 'background 150ms', position: 'relative' }}>
        <Icon name={it.icon} size={22} strokeWidth={on ? 2.5 : 2} color={on ? '#fff' : '#000'} />
        {it.badge ? <span style={{ position: 'absolute', top: -4, right: 6, minWidth: 18, height: 18, padding: '0 5px', borderRadius: 9999, background: 'hsl(var(--brand-red))', color: '#fff', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #fff' }}>{it.badge}</span> : null}
      </span>
      <span style={{ fontSize: 11, fontWeight: on ? 900 : 700, textTransform: 'uppercase', letterSpacing: '.03em', color: on ? '#000' : 'hsl(var(--muted-foreground))' }}>{it.label}</span>
    </button>
  );
}

/* items: [{ value, label, icon, badge }] */
function MobileApp({ device, place, items, value, onChange, children, bottom, overlay, topRight }) {
  const tablet = device === 'tablet';
  const scrollRef = React.useRef(null);
  React.useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = 0; }, [value]);
  const content = (
    <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: tablet ? 24 : 16 }}>{children}</div>
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', position: 'relative' }}>
      <MTopBar place={place} right={topRight} />
      <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
        {tablet && <nav style={{ width: 104, flexShrink: 0, background: '#fff', borderRight: '2px solid hsl(var(--border))', display: 'flex', flexDirection: 'column', gap: 4, padding: '12px 0' }}>
          {items.map((it) => <NavBtn key={it.value} it={it} rail on={value === it.value} onClick={() => onChange(it.value)} />)}
        </nav>}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          {content}
          {bottom && <div style={{ flexShrink: 0, padding: tablet ? '12px 24px' : '12px 16px', background: '#fff', borderTop: '1px solid hsl(var(--border))' }}>{bottom}</div>}
        </div>
      </div>
      {!tablet && <nav style={{ flexShrink: 0, display: 'flex', background: '#fff', borderTop: '2px solid hsl(var(--border))', padding: '4px 4px 16px' }}>
        {items.map((it) => <NavBtn key={it.value} it={it} on={value === it.value} onClick={() => onChange(it.value)} />)}
      </nav>}
      {overlay}
    </div>
  );
}

function MSheet({ open, onClose, title, children, tablet }) {
  if (!open) return null;
  return (
    <>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgb(0 0 0 / .6)', zIndex: 40, animation: 'ldw-overlay-in 200ms' }} />
      <div style={{ position: 'absolute', zIndex: 41, background: '#fff', display: 'flex', flexDirection: 'column', gap: 16, padding: 20, boxShadow: 'var(--shadow-2xl)',
        ...(tablet ? { left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 440, borderRadius: 16 } : { left: 0, right: 0, bottom: 0, borderRadius: '20px 20px 0 0', maxHeight: '90%', overflowY: 'auto', paddingBottom: 28 }) }}>
        {!tablet && <div style={{ width: 40, height: 4, borderRadius: 9999, background: 'hsl(var(--border))', alignSelf: 'center', marginTop: -8 }} />}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: 20, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '-0.01em' }}>{title}</h2>
          <button type="button" onClick={onClose} style={{ all: 'unset', cursor: 'pointer', width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 9999, background: 'hsl(var(--muted))' }} aria-label="Zamknij"><Icon name="X" size={20} /></button>
        </div>
        {children}
      </div>
    </>
  );
}

function BigStepper({ value, onChange, min = 0, max = 999, size = 56, unit }) {
  const b = { width: size, height: size, borderRadius: 14, border: '2px solid hsl(var(--input))', flexShrink: 0 };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Button variant="outline" size="icon" style={b} disabled={value <= min} onClick={() => onChange(value - 1)} icon={<Icon name="Minus" size={24} />} />
      <div style={{ minWidth: size + 8, textAlign: 'center', fontWeight: 900, fontSize: size >= 56 ? 28 : 22, fontVariantNumeric: 'tabular-nums' }}>{value}{unit && <span style={{ fontSize: 12, fontWeight: 700, color: 'hsl(var(--muted-foreground))', marginLeft: 2 }}>{unit}</span>}</div>
      <Button variant="outline" size="icon" style={b} disabled={value >= max} onClick={() => onChange(value + 1)} icon={<Icon name="Plus" size={24} />} />
    </div>
  );
}

function MToast({ toast, onClose }) {
  if (!toast) return null;
  return <div style={{ position: 'absolute', left: 12, right: 12, top: 68, zIndex: 60, display: 'flex', justifyContent: 'center' }}><Toast {...toast} onClose={onClose} /></div>;
}
function useMToast() {
  const [t, setT] = React.useState(null);
  React.useEffect(() => { if (!t) return; const id = setTimeout(() => setT(null), 3000); return () => clearTimeout(id); }, [t]);
  return [t, setT];
}

const mH = (s) => ({ fontSize: s, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '-0.01em' });
const mCap = { fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'hsl(var(--muted-foreground))' };

Object.assign(window, { DEVICES, DeviceFrame, MobileApp, MSheet, BigStepper, MToast, useMToast, mH, mCap });
})();
