(() => {
const { AppHeader, ConnectionStatus, Button, Icon, Toast, Card } = window.LodowatoDesignSystem_3fea07;

function DashboardLayout({ role, userName, onLogout, offline, children }) {
  return (
    <div style={{ minHeight: '100vh', background: 'hsl(var(--content))' }}>
      {offline && <ConnectionStatus status="offline" />}
      <AppHeader role={role} userName={userName} onLogout={onLogout} />
      <main style={{ maxWidth: 1400, margin: '0 auto', padding: '32px 16px' }}>{children}</main>
    </div>
  );
}
function BackTitle({ title, subtitle, onBack }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <Button variant="outline" size="icon" onClick={onBack} icon={<Icon name="ArrowLeft" size={20} />} />
      <div><h2 style={{ fontWeight: 900, fontSize: 20, textTransform: 'uppercase', letterSpacing: 0 }}>{title}</h2>
        {subtitle && <p style={{ fontSize: 14, color: 'hsl(var(--muted-foreground))' }}>{subtitle}</p>}</div>
    </div>
  );
}
/* Black-active segmented bar (Driver view toggle, Logistics tab bar) */
function SegBar({ items, value, onChange, track = true }) {
  return (
    <div style={{ display: 'flex', gap: track ? 4 : 8, background: track ? 'hsl(var(--muted))' : 'transparent', borderRadius: 12, padding: track ? 4 : 0, flexWrap: 'wrap' }}>
      {items.map((t) => {
        const on = value === t.value;
        return (
          <button key={t.value} type="button" onClick={() => onChange(t.value)} style={{ all: 'unset', boxSizing: 'border-box', flex: '1 1 0', minWidth: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: track ? '10px 8px' : '12px 8px', borderRadius: track ? 8 : 12, fontSize: 14, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.025em', cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'background 150ms, color 150ms',
            background: on ? 'hsl(var(--primary))' : (track ? 'transparent' : 'hsl(var(--muted))'), color: on ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))', boxShadow: on && track ? 'var(--shadow-sm)' : 'none' }}>
            <Icon name={t.icon} size={16} strokeWidth={on ? 2.5 : 2} />{t.label}
          </button>
        );
      })}
    </div>
  );
}
function useKitToast() {
  const [t, setT] = React.useState(null);
  React.useEffect(() => { if (!t) return; const id = setTimeout(() => setT(null), 3500); return () => clearTimeout(id); }, [t]);
  const node = t && <div style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 100, width: 'min(420px, calc(100% - 32px))' }}><Toast {...t} onClose={() => setT(null)} /></div>;
  return [node, setT];
}
function NotRecreated({ name }) {
  return (
    <Card variant="strong" style={{ borderStyle: 'dashed' }}><div style={{ padding: '48px 24px', textAlign: 'center', color: 'hsl(var(--muted-foreground))', fontSize: 14 }}>
      Zakładka <b style={{ color: '#000' }}>{name}</b> nie jest odtworzona w UI kit — zobacz źródło w repozytorium.
    </div></Card>
  );
}
const ripeningBadge = (label = 'DOJRZEWANIE') => ({ background: 'var(--status-amber-100)', color: 'var(--status-amber-800)', borderColor: 'var(--status-amber-300)' });
Object.assign(window, { DashboardLayout, BackTitle, SegBar, useKitToast, NotRecreated, ripeningBadge });

})();
