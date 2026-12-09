(() => {
const { AppHeader, PageHero, Card, CardHeader, CardTitle, CardContent, Badge, Button, Icon, Progress, Toast } = window.LodowatoDesignSystem_3fea07;

const NAV = [
  { group: 'Operacje', items: [['dashboard','Pulpit','LayoutDashboard'],['b2b_orders','Zamówienia B2B','ShoppingCart',5],['pos_orders','Zamówienia POS','ClipboardList',4],['routes','Trasy','Route'],['freezer','Mroźnia','Snowflake']] },
  { group: 'Stany', items: [['pos_overview','Stan POS','Eye'],['matrix','Stan globalny','Grid3X3'],['dry_storage_admin','Magazyn suchy','Warehouse',1]] },
  { group: 'Katalog', items: [['products','Produkty','Package'],['locations','Lokalizacje','MapPin'],['allocations','Alokacje','BarChart3']] },
  { group: 'Kontrola', items: [['ledger','Dziennik','BookOpen'],['adjustment','Korekty','Wrench'],['safety','Bezpieczeństwo','Shield'],['cleanup','Porządkowanie','Sparkles']] },
  { group: 'System', items: [['users','Użytkownicy','Users'],['pos_config','Konfig. POS','Settings']] },
];
const ALL = NAV.flatMap((g) => g.items.map(([v, l, i, n]) => ({ v, l, i, n, g: g.group })));

const cap = { fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'hsl(var(--muted-foreground))' };
const num = (s) => ({ fontWeight: 900, fontVariantNumeric: 'tabular-nums', fontSize: s });

/* ---------- navigation ---------- */
function NavItem({ it, active, onClick }) {
  const on = active === it.v;
  return (
    <button type="button" onClick={() => onClick(it.v)} style={{ all: 'unset', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 10, width: '100%', height: 40, padding: '0 12px', borderRadius: 10, cursor: 'pointer', fontSize: 14, fontWeight: on ? 700 : 500, fontFamily: 'var(--font-sans)',
      background: on ? '#000' : 'transparent', color: on ? '#fff' : '#000', transition: 'background 150ms' }}
      onMouseEnter={(e) => { if (!on) e.currentTarget.style.background = 'hsl(var(--brand-peach) / .35)'; }} onMouseLeave={(e) => { if (!on) e.currentTarget.style.background = 'transparent'; }}>
      <Icon name={it.i} size={16} strokeWidth={on ? 2.5 : 2} />
      <span style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.l}</span>
      {it.n ? <span style={{ minWidth: 20, height: 20, padding: '0 6px', borderRadius: 9999, fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: on ? 'hsl(var(--brand-peach))' : 'var(--status-amber-100)', color: on ? '#000' : 'var(--status-amber-800)' }}>{it.n}</span> : null}
    </button>
  );
}
function Sidebar({ active, onNav }) {
  return (
    <nav style={{ position: 'sticky', top: 16, display: 'flex', flexDirection: 'column', gap: 20, padding: 12, borderRadius: 12, border: '2px solid hsl(var(--border))', background: '#fff' }}>
      {NAV.map((g) => (
        <div key={g.group} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <p style={{ ...cap, padding: '0 12px 6px' }}>{g.group}</p>
          {g.items.map(([v, l, i, n]) => <NavItem key={v} it={{ v, l, i, n }} active={active} onClick={onNav} />)}
        </div>
      ))}
    </nav>
  );
}
function GroupTabs({ active, onNav }) {
  const cur = ALL.find((x) => x.v === active).g;
  const items = NAV.find((g) => g.group === cur).items;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <SegBar value={cur} onChange={(g) => onNav(NAV.find((x) => x.group === g).items[0][0])} items={NAV.map((g) => ({ value: g.group, label: g.group, icon: g.items[0][2] }))} />
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {items.map(([v, l, i, n]) => <div key={v} style={{ width: 'auto' }}><NavItem it={{ v, l, i, n }} active={active} onClick={onNav} /></div>)}
      </div>
    </div>
  );
}

/* ---------- admin blocks ---------- */
const ATTENTION = [
  { id: 'a1', tone: 'amber', icon: 'ShoppingCart', title: '5 zamówień B2B czeka na akceptację', sub: 'Najstarsze: Lodziarnia Molo, złożone wczoraj o 18:40', action: 'Przejrzyj', to: 'b2b_orders' },
  { id: 'a2', tone: 'red', icon: 'AlertCircle', title: 'Niski stan: Pistacja — POS Rynek Sopot', sub: '1 kuweta w witrynie, 0 w szafie', action: 'Zleć dostawę', to: 'pos_orders' },
  { id: 'a3', tone: 'red', icon: 'Warehouse', title: 'Brak w magazynie suchym: rożki waflowe', sub: 'Zgłosił POS Plac Kaszubski', action: 'Zobacz', to: 'dry_storage_admin' },
  { id: 'a4', tone: 'blue', icon: 'Clock', title: '2 partie dojrzewają (<18h)', sub: 'Pistacja, Tiramisu — dostępne do wydania od 01:40', action: null },
];
const TONE = {
  amber: ['var(--status-amber-100)', 'var(--status-amber-700)'],
  red: ['hsl(var(--brand-red) / .1)', 'hsl(var(--brand-red))'],
  blue: ['var(--status-blue-100)', 'var(--status-blue-700)'],
};
function AttentionCard({ items, onAct, onDone }) {
  return (
    <Card style={{ border: '2px solid #000' }}>
      <div style={{ padding: '20px 24px 8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <h3 className="ldw-card__title"><Icon name="ListTodo" size={20} />Wymaga uwagi</h3>
        <Badge style={{ background: '#000', color: '#fff' }}>{items.length}</Badge>
      </div>
      <div style={{ padding: '4px 12px 12px' }}>
        {items.length === 0 && <p style={{ padding: '24px 12px', textAlign: 'center', color: 'hsl(var(--muted-foreground))', fontSize: 14 }}>Wszystko załatwione. Nic nie czeka na decyzję.</p>}
        {items.map((a, i) => { const [bg, fg] = TONE[a.tone]; return (
          <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderTop: i ? '1px solid hsl(var(--border))' : 'none' }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name={a.icon} size={20} color={fg} /></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontWeight: 700, fontSize: 14 }}>{a.title}</p>
              <p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>{a.sub}</p>
            </div>
            {a.action && <Button size="sm" variant="outline" onClick={() => onAct(a)}>{a.action}</Button>}
            <Button size="icon" variant="ghost" style={{ width: 32, height: 32, color: 'hsl(var(--muted-foreground))' }} title="Oznacz jako załatwione" onClick={() => onDone(a.id)} icon={<Icon name="Check" size={16} />} />
          </div>); })}
      </div>
    </Card>
  );
}

const PIPE = [['submitted','Złożone',5,'var(--status-amber)'],['accepted','Przyjęte',3,'var(--status-blue)'],['ready_for_dispatch','Spakowane',1,'var(--status-indigo)'],['in_route','W dostawie',2,'var(--status-violet)'],['delivered','Dostarczone dziś',4,'var(--status-emerald)']];
function Pipeline({ onNav }) {
  return (
    <Card variant="strong">
      <CardHeader style={{ paddingBottom: 12 }}><CardTitle icon="ShoppingCart">Zamówienia B2B — przepływ</CardTitle></CardHeader>
      <CardContent><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
        {PIPE.map(([k, l, n, c], i) => (
          <button key={k} type="button" onClick={() => onNav('b2b_orders')} style={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', padding: 12, borderRadius: 12, border: '1px solid hsl(var(--brand-black) / .1)', background: '#fff', display: 'flex', flexDirection: 'column', gap: 8, position: 'relative' }}>
            <span style={{ height: 6, borderRadius: 9999, background: c }} />
            <span style={cap}>{l}</span>
            <span style={num(28)}>{n}</span>
          </button>
        ))}
      </div></CardContent>
    </Card>
  );
}

const FREEZER_LOW = [['Pistacja', '#D1FAE5', 9], ['Dyniowe', '#FDE68A', 5], ['Tiramisu', '#C4B5FD', 7], ['Słony karmel', '#FCD34D', 12]];
function FreezerCard({ onNav }) {
  return (
    <Card variant="strong">
      <CardHeader style={{ paddingBottom: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><CardTitle icon="Snowflake">Mroźnia</CardTitle><Button variant="link" size="sm" onClick={() => onNav('freezer')}>Szczegóły</Button></div></CardHeader>
      <CardContent><div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <SummaryBox label="Pełne" value={142} /><SummaryBox label="Resztki" value={18} />
        </div>
        <div><div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span style={cap}>Zajętość</span><span style={num(14)}>160 / 220</span></div><Progress value={73} height={8} /></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={cap}>Najniższe stany</span>
          {FREEZER_LOW.sort((a, b) => a[2] - b[2]).map(([n, c, q]) => (
            <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}>
              <span style={{ width: 14, height: 14, borderRadius: 9999, background: c, border: '1px solid hsl(var(--border))', flexShrink: 0 }} />
              <span style={{ flex: 1, fontWeight: 500 }}>{n}</span>
              <span style={{ ...num(14), color: q <= 6 ? 'hsl(var(--brand-red))' : '#000' }}>{q} szt</span>
            </div>
          ))}
        </div>
      </div></CardContent>
    </Card>
  );
}
function SummaryBox({ label, value, unit = 'szt', hl }) {
  return <div style={{ borderRadius: 12, border: '1px solid hsl(var(--brand-black) / ' + (hl ? '.4' : '.1') + ')', background: hl ? 'hsl(var(--brand-peach) / .3)' : '#fff', padding: 10 }}>
    <p style={cap}>{label}</p><p style={num(20)}>{value} <span style={{ fontSize: 11, fontWeight: 700, color: 'hsl(var(--muted-foreground))' }}>{unit}</span></p></div>;
}

const POS_NET = [['POS Rynek Sopot', 17, 28, 2, '07:55'], ['POS Plac Kaszubski', 21, 24, 0, '08:10'], ['POS Molo', 9, 20, 1, 'wczoraj'], ['POS Park Oliwski', 14, 20, 0, '07:30']];
function PosNetwork({ onNav }) {
  return (
    <Card variant="strong">
      <CardHeader style={{ paddingBottom: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><CardTitle icon="Store">Sieć POS</CardTitle><Button variant="link" size="sm" onClick={() => onNav('pos_overview')}>Szczegóły</Button></div></CardHeader>
      <CardContent><div style={{ display: 'flex', flexDirection: 'column' }}>
        {POS_NET.map(([n, o, c, low, inv], i) => { const pct = Math.round(o / c * 100); return (
          <div key={n} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr) auto', gap: 16, alignItems: 'center', padding: '12px 0', borderTop: i ? '1px solid hsl(var(--border))' : 'none' }}>
            <div style={{ minWidth: 0 }}><p style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n}</p>
              <p style={{ fontSize: 12, color: inv === 'wczoraj' ? 'hsl(var(--brand-red))' : 'hsl(var(--muted-foreground))' }}>Inwentaryzacja: {inv}</p></div>
            <div><div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span style={cap}>{pct}%</span><span style={num(12)}>{o}/{c}</span></div><Progress value={pct} height={6} /></div>
            {low ? <Badge style={{ background: 'hsl(var(--brand-red))', color: '#fff' }}>{low} niski stan</Badge> : <Badge variant="outline">OK</Badge>}
          </div>); })}
      </div></CardContent>
    </Card>
  );
}

/* ---------- prezes blocks ---------- */
const BIG = [['Wartość magazynu', '24 860', 'PLN', '+4%', true], ['Sprzedaż B2B (tydzień)', '18 420', 'zł', '+12%', true], ['Produkcja (tydzień)', '96', 'kuwet', '−3%', false], ['Straty (miesiąc)', '7', 'kuwet', '−2', true]];
function BigNumbers() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
      {BIG.map(([l, v, u, d, good]) => (
        <Card key={l} variant="strong"><div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={cap}>{l}</span>
          <span style={num(32)}>{v} <span style={{ fontSize: 14, fontWeight: 700, color: 'hsl(var(--muted-foreground))' }}>{u}</span></span>
          <span style={{ fontSize: 12, fontWeight: 700, color: good ? '#059669' : 'hsl(var(--brand-red))' }}>{d} <span style={{ fontWeight: 500, color: 'hsl(var(--muted-foreground))' }}>vs poprzedni okres</span></span>
        </div></Card>
      ))}
    </div>
  );
}
const DAYS = [['pn', 14], ['wt', 18], ['śr', 11], ['cz', 16], ['pt', 21], ['so', 9], ['nd', 7]];
function ProductionChart() {
  const max = Math.max(...DAYS.map((d) => d[1]));
  return (
    <Card variant="strong"><CardHeader style={{ paddingBottom: 12 }}><CardTitle icon="IceCream">Produkcja — 7 dni</CardTitle></CardHeader>
      <CardContent><div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 10, alignItems: 'end', height: 180 }}>
        {DAYS.map(([d, v], i) => { const today = i === 5; return (
          <div key={d} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
            <span style={num(12)}>{v}</span>
            <div style={{ width: '100%', height: (v / max * 120) + 'px', borderRadius: '8px 8px 2px 2px', background: today ? '#000' : 'hsl(var(--brand-peach))' }} />
            <span style={{ ...cap, color: today ? '#000' : cap.color }}>{d}</span>
          </div>); })}
      </div></CardContent></Card>
  );
}
const TOP = [['Śmietanka', '#FEF3C7', 38], ['Pistacja', '#D1FAE5', 26], ['Truskawka', '#FECACA', 22], ['Czekolada', '#92400E', 19], ['Mango sorbet', '#6EE7B7', 12]];
function TopFlavors() {
  return (
    <Card variant="strong"><CardHeader style={{ paddingBottom: 12 }}><CardTitle icon="TrendingUp">Top smaki B2B — miesiąc</CardTitle></CardHeader>
      <CardContent><div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {TOP.map(([n, c, q]) => (
          <div key={n} style={{ display: 'grid', gridTemplateColumns: '120px 1fr 56px', gap: 12, alignItems: 'center', fontSize: 14 }}>
            <span style={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ width: 12, height: 12, borderRadius: 9999, background: c, border: '1px solid hsl(var(--border))' }} />{n}</span>
            <div style={{ height: 10, borderRadius: 9999, background: 'hsl(var(--muted))', overflow: 'hidden' }}><div style={{ width: (q / 38 * 100) + '%', height: '100%', background: c === '#FEF3C7' ? 'hsl(var(--brand-peach))' : c }} /></div>
            <span style={{ ...num(14), textAlign: 'right' }}>{q} kuw</span>
          </div>
        ))}
      </div></CardContent></Card>
  );
}

/* ---------- page ---------- */
function Placeholder({ label }) {
  return <Card variant="strong" style={{ borderStyle: 'dashed' }}><div style={{ padding: '64px 24px', textAlign: 'center', color: 'hsl(var(--muted-foreground))', fontSize: 14 }}>Widok <b style={{ color: '#000' }}>{label}</b> — treść bez zmian względem v1. Propozycja v2 dotyczy nawigacji i Pulpitu.</div></Card>;
}

function AdminV2({ role, nav }) {
  const [active, setActive] = React.useState('dashboard');
  const [att, setAtt] = React.useState(ATTENTION);
  const [toast, setToast] = React.useState(null);
  React.useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }, [toast]);
  const prezes = role === 'Prezes';
  const cur = ALL.find((x) => x.v === active);
  const done = (id) => { setAtt((a) => a.filter((x) => x.id !== id)); setToast({ title: 'Oznaczono jako załatwione' }); };
  const onAct = (a) => setActive(a.to);

  const dashboard = prezes ? (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <PageHero title="Przegląd firmy" description="sobota, 5 grudnia · Tydzień 49 — wartość magazynu, sprzedaż, produkcja i straty w jednym miejscu." />
      <BigNumbers />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 24 }}>
        <ProductionChart /><TopFlavors />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 24, alignItems: 'start' }}>
        <AttentionCard items={att.filter((a) => a.tone === 'red')} onAct={onAct} onDone={done} />
        <PosNetwork onNav={setActive} />
      </div>
    </div>
  ) : (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <PageHero title="Pulpit" description={'sobota, 5 grudnia · ' + (att.length === 0 ? 'brak spraw do decyzji' : att.length === 1 ? '1 sprawa wymaga decyzji' : att.length < 5 ? att.length + ' sprawy wymagają decyzji' : att.length + ' spraw wymaga decyzji')}>
        <Button variant="outline" icon="Wrench" style={{ background: 'rgb(255 255 255 / .8)' }} onClick={() => setActive('adjustment')}>Korekta</Button>
        <Button variant="brand" icon="Plus" onClick={() => setActive('products')}>Dodaj smak</Button>
      </PageHero>
      <AttentionCard items={att} onAct={onAct} onDone={done} />
      <Pipeline onNav={setActive} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 24, alignItems: 'start' }}>
        <FreezerCard onNav={setActive} /><PosNetwork onNav={setActive} />
      </div>
    </div>
  );
  const content = active === 'dashboard' ? dashboard : <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}><PageHero title={cur.l} description={cur.g} /><Placeholder label={cur.l} /></div>;

  return (
    <div style={{ minHeight: '100vh', background: 'hsl(var(--content))' }}>
      <AppHeader role={prezes ? 'PREZES' : 'ADMINISTRATOR'} userName={prezes ? 'Adam Nowicki' : 'Marta Wiśniewska'} />
      <main style={{ maxWidth: 1400, margin: '0 auto', padding: '32px 16px' }}>
        {nav === 'sidebar' ? (
          <div style={{ display: 'grid', gridTemplateColumns: '232px minmax(0, 1fr)', gap: 24, alignItems: 'start' }}>
            <Sidebar active={active} onNav={setActive} />
            <div>{content}</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}><GroupTabs active={active} onNav={setActive} />{content}</div>
        )}
      </main>
      {toast && <div style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 100, width: 'min(420px, calc(100% - 32px))' }}><Toast {...toast} onClose={() => setToast(null)} /></div>}
    </div>
  );
}
window.AdminV2 = AdminV2;
})();
