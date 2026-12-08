(() => {
const { AppHeader, Card, Badge, Button, Icon } = window.LodowatoDesignSystem_3fea07;

const capS = { fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'hsl(var(--muted-foreground))' };
const numS = (s) => ({ fontWeight: 900, fontVariantNumeric: 'tabular-nums', fontSize: s });
const TONE_V2 = {
  amber: ['var(--status-amber-100)', 'var(--status-amber-700)'],
  red: ['hsl(var(--brand-red) / .1)', 'hsl(var(--brand-red))'],
  blue: ['var(--status-blue-100)', 'var(--status-blue-700)'],
  peach: ['hsl(var(--brand-peach))', '#000'],
  green: ['#D1FAE5', '#047857'],
};

function NavItemV2({ icon, label, count, on, onClick }) {
  return (
    <button type="button" onClick={onClick} style={{ all: 'unset', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 10, width: '100%', height: 40, padding: '0 12px', borderRadius: 10, cursor: 'pointer', fontSize: 14, fontWeight: on ? 700 : 500, fontFamily: 'var(--font-sans)', background: on ? '#000' : 'transparent', color: on ? '#fff' : '#000', transition: 'background 150ms' }}
      onMouseEnter={(e) => { if (!on) e.currentTarget.style.background = 'hsl(var(--brand-peach) / .35)'; }} onMouseLeave={(e) => { if (!on) e.currentTarget.style.background = 'transparent'; }}>
      <Icon name={icon} size={16} strokeWidth={on ? 2.5 : 2} />
      <span style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
      {count ? <span style={{ minWidth: 20, height: 20, padding: '0 6px', borderRadius: 9999, fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: on ? 'hsl(var(--brand-peach))' : 'var(--status-amber-100)', color: on ? '#000' : 'var(--status-amber-800)' }}>{count}</span> : null}
    </button>
  );
}

/* groups: [{ group, items: [{ value, label, icon, count }] }] */
function SidebarShell({ role, userName, groups, active, onNav, children }) {
  return (
    <div style={{ minHeight: '100vh', background: 'hsl(var(--content))' }}>
      <AppHeader role={role} userName={userName} />
      <main style={{ maxWidth: 1400, margin: '0 auto', padding: '32px 16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '232px minmax(0, 1fr)', gap: 24, alignItems: 'start' }}>
          <nav style={{ position: 'sticky', top: 16, display: 'flex', flexDirection: 'column', gap: 20, padding: 12, borderRadius: 12, border: '2px solid hsl(var(--border))', background: '#fff' }}>
            {groups.map((g) => (
              <div key={g.group} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <p style={{ ...capS, padding: '0 12px 6px' }}>{g.group}</p>
                {g.items.map((it) => <NavItemV2 key={it.value} {...it} on={active === it.value} onClick={() => onNav(it.value)} />)}
              </div>
            ))}
          </nav>
          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 24 }}>{children}</div>
        </div>
      </main>
    </div>
  );
}

/* items: [{ id, tone, icon, title, sub, action, onAction }] */
function TaskCard({ title = 'Do zrobienia dziś', icon = 'ListTodo', items, onDone, emptyText = 'Wszystko zrobione. Nic nie czeka.' }) {
  return (
    <Card style={{ border: '2px solid #000' }}>
      <div style={{ padding: '20px 24px 8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <h3 className="ldw-card__title"><Icon name={icon} size={20} />{title}</h3>
        <Badge style={{ background: '#000', color: '#fff' }}>{items.length}</Badge>
      </div>
      <div style={{ padding: '4px 12px 12px' }}>
        {items.length === 0 && <p style={{ padding: '24px 12px', textAlign: 'center', color: 'hsl(var(--muted-foreground))', fontSize: 14 }}>{emptyText}</p>}
        {items.map((a, i) => { const [bg, fg] = TONE_V2[a.tone] || TONE_V2.peach; return (
          <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderTop: i ? '1px solid hsl(var(--border))' : 'none' }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name={a.icon} size={20} color={fg} /></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontWeight: 700, fontSize: 14 }}>{a.title}</p>
              {a.sub && <p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>{a.sub}</p>}
            </div>
            {a.action && <Button size="sm" variant="outline" onClick={a.onAction}>{a.action}</Button>}
            {onDone && <Button size="icon" variant="ghost" style={{ width: 32, height: 32, color: 'hsl(var(--muted-foreground))' }} title="Oznacz jako zrobione" onClick={() => onDone(a.id)} icon={<Icon name="Check" size={16} />} />}
          </div>); })}
      </div>
    </Card>
  );
}

function StatTile({ label, value, unit, tone, icon }) {
  const t = tone ? TONE_V2[tone] : null;
  return (
    <div style={{ borderRadius: 12, border: '2px solid hsl(var(--border))', background: '#fff', padding: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{icon && <Icon name={icon} size={14} color={t ? t[1] : 'hsl(var(--muted-foreground))'} />}<span style={capS}>{label}</span></div>
      <span style={{ ...numS(28), color: t ? t[1] : '#000' }}>{value}{unit && <span style={{ fontSize: 12, fontWeight: 700, color: 'hsl(var(--muted-foreground))', marginLeft: 4 }}>{unit}</span>}</span>
    </div>
  );
}

function V2Placeholder({ label }) {
  return <Card variant="strong" style={{ borderStyle: 'dashed' }}><div style={{ padding: '64px 24px', textAlign: 'center', color: 'hsl(var(--muted-foreground))', fontSize: 14 }}>Widok <b style={{ color: '#000' }}>{label}</b> — treść jak w v1. Propozycja v2 dotyczy nawigacji i głównych ekranów.</div></Card>;
}

function SectionTitle({ icon, children, right }) {
  return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><h3 className="ldw-card__title" style={{ fontSize: 16 }}><Icon name={icon} size={18} />{children}</h3>{right}</div>;
}

Object.assign(window, { capS, numS, TONE_V2, NavItemV2, SidebarShell, TaskCard, StatTile, V2Placeholder, SectionTitle });
})();
