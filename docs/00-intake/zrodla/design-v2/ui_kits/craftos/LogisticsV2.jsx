(() => {
const { PageHero, Card, CardHeader, CardContent, Badge, Button, Icon, Progress, Select, Table, Input } = window.LodowatoDesignSystem_3fea07;

const COLS = [
  ['submitted', 'Do przyjęcia', 'var(--status-amber)', 'Przyjmij', 'Check'],
  ['accepted', 'Do spakowania', 'var(--status-blue)', 'Spakowane', 'PackageCheck'],
  ['ready_for_dispatch', 'Do załadunku', 'var(--status-indigo)', 'Załaduj', 'Truck'],
  ['in_route', 'Na aucie', 'var(--status-violet)', null, null],
];
const NEXT = { submitted: 'accepted', accepted: 'ready_for_dispatch', ready_for_dispatch: 'in_route' };
const ORD = [
  { id: 'A3F1', client: 'Lodziarnia Molo', src: 'B2B', status: 'submitted', date: 'jutro', items: [['Śmietanka', 4], ['Pistacja', 2, true]] },
  { id: 'C71B', client: 'Hotel Bryza', src: 'B2B', status: 'submitted', date: 'pon.', items: [['Wanilia', 6]] },
  { id: '9C2E', client: 'Kawiarnia Port', src: 'B2B', status: 'accepted', date: 'jutro', items: [['Czekolada', 3], ['Truskawka', 2]] },
  { id: 'P-12', client: 'POS Rynek Sopot', src: 'POS', status: 'accepted', empty: 7, items: [['Mango sorbet', 2], ['Śmietanka', 1]] },
  { id: '71BD', client: 'Bistro Plaża', src: 'B2B', status: 'ready_for_dispatch', date: 'dziś', items: [['Truskawka', 4]] },
  { id: 'E04A', client: 'Lody u Ani', src: 'B2B', status: 'in_route', date: 'dziś', items: [['Śmietanka', 5], ['Czekolada', 3]] },
  { id: 'D5A0', client: 'Restauracja Mewa', src: 'B2B', status: 'submitted', date: 'wt.', items: [['Słony karmel', 3], ['Tiramisu', 2, true]] },
  { id: 'P-14', client: 'POS Plac Kaszubski', src: 'POS', status: 'submitted', empty: 3, items: [['Wanilia', 3], ['Słony karmel', 2]] },
  { id: 'B88C', client: 'Cukiernia Słodka', src: 'B2B', status: 'ready_for_dispatch', date: 'dziś', items: [['Pistacja', 2], ['Mango sorbet', 2]] },
  { id: 'P-11', client: 'POS Park Oliwski', src: 'POS', status: 'in_route', empty: 5, items: [['Truskawka', 2], ['Dyniowe', 1]] },
];
const FREEZER = [
  ['Śmietanka', '#FEF3C7', 18, 0, 2], ['Wanilia Bourbon', '#FEF3C7', 16, 0, 0], ['Czekolada', '#92400E', 12, 3, 1], ['Mango sorbet', '#6EE7B7', 11, 0, 0],
  ['Truskawka', '#FECACA', 9, 0, 0], ['Słony karmel', '#FCD34D', 12, 0, 0], ['Pistacja', '#D1FAE5', 3, 6, 1], ['Tiramisu', '#C4B5FD', 2, 4, 0], ['Dyniowe', '#FDE68A', 3, 0, 0],
];
const LRETURNS = [
  { id: 'lr1', where: 'POS Rynek Sopot', what: 'Puste kuwety', qty: 7, when: 'przy dostawie 12:20' },
  { id: 'lr2', where: 'POS Park Oliwski', what: 'Puste kuwety', qty: 5, when: 'przy dostawie 13:40' },
  { id: 'lr3', where: 'Lodziarnia Molo', what: 'Truskawka — reklamacja (miękka)', qty: 1, when: 'jutro' },
  { id: 'lr4', where: 'POS Plac Kaszubski', what: 'Puste kuwety', qty: 3, when: 'jutro', done: true },
];

function OrderTile({ o, onNext }) {
  const col = COLS.find((c) => c[0] === o.status);
  const qty = o.items.reduce((s, i) => s + i[1], 0);
  return (
    <div style={{ background: '#fff', borderRadius: 12, border: '2px solid hsl(var(--border))', padding: 14, display: 'flex', flexDirection: 'column', gap: 10, boxShadow: 'var(--shadow-sm)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 14, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{o.client}</span>
        <Badge variant={o.src === 'B2B' ? 'default' : 'secondary'} style={{ fontSize: 10, padding: '0 6px' }}>{o.src}</Badge>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {o.items.map(([n, q, ripe]) => <div key={n} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, gap: 6 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>{n}{ripe && <Icon name="Clock" size={12} color="var(--status-amber)" />}</span><b>{q}</b></div>)}
      </div>
      {o.empty && <div style={{ display: 'flex', alignItems: 'center', gap: 6, borderRadius: 8, background: 'var(--status-amber-50)', border: '1px solid var(--status-amber-300)', padding: '4px 8px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#78350F' }}><Icon name="Box" size={12} />Odbierz puste: {o.empty}</div>}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, color: 'hsl(var(--muted-foreground))' }}><span>#{o.id}{o.date ? ' · ' + o.date : ''}</span><span style={{ fontWeight: 700, color: '#000' }}>{qty} kuw</span></div>
      {col[3] && <Button size="sm" variant={o.status === 'ready_for_dispatch' ? 'brand' : 'default'} block icon={col[4]} onClick={() => onNext(o)}>{col[3]}</Button>}
    </div>
  );
}

function Board({ orders, onNext }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(200px, 1fr))', gap: 12, overflowX: 'auto' }}>
      {COLS.map(([k, l, c]) => { const list = orders.filter((o) => o.status === k); return (
        <div key={k} style={{ background: 'hsl(var(--muted))', borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 200 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 4px' }}><span style={{ width: 10, height: 10, borderRadius: 9999, background: c }} /><span style={{ ...capS, color: '#000', fontSize: 11 }}>{l}</span><span style={{ marginLeft: 'auto', ...numS(14) }}>{list.length}</span></div>
          {list.map((o) => <OrderTile key={o.id} o={o} onNext={onNext} />)}
          {list.length === 0 && <p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))', textAlign: 'center', padding: '16px 0' }}>Pusto</p>}
        </div>); })}
    </div>
  );
}

function TruckCard({ orders, onNav }) {
  const loaded = orders.filter((o) => o.status === 'in_route').reduce((s, o) => s + o.items.reduce((a, i) => a + i[1], 0), 0);
  return (
    <Card variant="strong"><CardHeader style={{ paddingBottom: 12 }}><SectionTitle icon="Truck" right={<Button variant="link" size="sm" onClick={() => onNav('vehicle')}>Szczegóły</Button>}>Auto 1</SectionTitle></CardHeader>
      <CardContent><div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div><div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span style={capS}>Załadunek</span><span style={numS(14)}>{loaded} / 40 kuw</span></div><Progress value={loaded / 40 * 100} height={8} /></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div style={{ width: 36, height: 36, borderRadius: 9999, background: 'hsl(var(--brand-peach))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="User" size={18} /></div>
          <div style={{ flex: 1 }}><p style={{ fontWeight: 700, fontSize: 14 }}>Krzysztof Wójcik</p><p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>Wyjazd planowany 11:30</p></div></div>
      </div></CardContent></Card>
  );
}

const STOPS = [['Lody u Ani', 'Sopot, Bema 4', 'done', '10:05'], ['Bistro Plaża', 'Sopot, Plażowa 1', 'next', '11:50'], ['POS Rynek Sopot', 'Plac Przyjaciół Sopotu 3', 'todo', '12:20'], ['Cukiernia Słodka', 'Sopot, Haffnera 12', 'todo', '12:45'], ['Kawiarnia Port', 'Gdynia, Portowa 8', 'todo', '13:10'], ['POS Park Oliwski', 'Gdańsk, Opata Rybińskiego 1', 'todo', '13:40']];
function RouteCard() {
  return (
    <Card variant="strong"><CardHeader style={{ paddingBottom: 12 }}><SectionTitle icon="Route">Trasa dzisiaj</SectionTitle></CardHeader>
      <CardContent><div style={{ display: 'flex', flexDirection: 'column' }}>
        {STOPS.map(([n, a, s, t], i) => (
          <div key={n} style={{ display: 'flex', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ width: 28, height: 28, borderRadius: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900, background: s === 'done' ? '#DCFCE7' : s === 'next' ? '#000' : 'hsl(var(--muted))', color: s === 'done' ? '#16A34A' : s === 'next' ? '#fff' : '#000' }}>{s === 'done' ? <Icon name="Check" size={14} /> : i + 1}</div>
              {i < STOPS.length - 1 && <div style={{ width: 2, flex: 1, minHeight: 16, background: 'hsl(var(--border))' }} />}
            </div>
            <div style={{ flex: 1, paddingBottom: 14 }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontWeight: 700, fontSize: 14, color: s === 'done' ? 'hsl(var(--muted-foreground))' : '#000' }}>{n}</span><span style={{ ...numS(12), color: 'hsl(var(--muted-foreground))' }}>{t}</span></div>
              <p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>{a}</p></div>
          </div>
        ))}
      </div></CardContent></Card>
  );
}

function FreezerView() {
  const [q, setQ] = React.useState('');
  const rows = FREEZER.filter((r) => r[0].toLowerCase().includes(q.toLowerCase())).map((r, i) => ({ id: i, r }));
  const reserved = (name) => ORD.filter((o) => o.status !== 'in_route').reduce((s, o) => s + o.items.filter((i) => i[0].startsWith(name.split(' ')[0])).reduce((a, i) => a + i[1], 0), 0);
  const th = (t) => <span style={{ fontWeight: 900, textTransform: 'uppercase', fontSize: 12, letterSpacing: '.05em', color: 'hsl(var(--muted-foreground))' }}>{t}</span>;
  return (
    <Card variant="strong"><CardHeader style={{ paddingBottom: 12 }}><SectionTitle icon="Snowflake" right={<div style={{ width: 240 }}><Input icon="Search" placeholder="Szukaj smaku..." value={q} onChange={(e) => setQ(e.target.value)} /></div>}>Dostępne do kompletacji</SectionTitle>
      <p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>B2B dostaje tylko pełne partie. Dojrzewające (&lt;18h) wymagają potwierdzenia przy załadunku.</p></CardHeader>
      <CardContent><div style={{ borderRadius: 12, border: '2px solid hsl(var(--border))', overflow: 'hidden' }}>
        <Table columns={[
          { key: 'n', label: th('Smak'), render: ({ r }) => <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ width: 24, height: 24, borderRadius: 8, background: r[1] }} /><b>{r[0]}</b></div> },
          { key: 'f', label: th('Pełne gotowe'), align: 'center', render: ({ r }) => <span style={numS(18)}>{r[2]}</span> },
          { key: 'r', label: th('Dojrzewa'), align: 'center', render: ({ r }) => r[3] ? <Badge icon="Clock" style={{ background: 'var(--status-amber-100)', color: 'var(--status-amber-800)' }}>{r[3]}</Badge> : <span style={{ color: 'hsl(var(--muted-foreground))' }}>—</span> },
          { key: 'l', label: th('Resztki'), align: 'center', render: ({ r }) => <span style={numS(16)}>{r[4]}</span> },
          { key: 'z', label: th('Zarezerwowane'), align: 'center', render: ({ r }) => { const z = reserved(r[0]); return <span style={{ ...numS(16), color: z > r[2] ? 'hsl(var(--brand-red))' : '#000' }}>{z || '—'}</span>; } },
          { key: 'w', label: th('Wolne'), align: 'right', render: ({ r }) => { const v = r[2] - reserved(r[0]); return <span style={{ ...numS(18), color: v < 0 ? 'hsl(var(--brand-red))' : '#059669' }}>{v}</span>; } },
        ]} rows={rows} />
      </div></CardContent></Card>
  );
}

function ReturnsView({ list, onPick }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, alignItems: 'start' }}>
      {list.map((r) => (
        <Card key={r.id} variant="strong" style={r.done ? { opacity: .6 } : null}><div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
            <div><p style={{ fontWeight: 900, fontSize: 15, textTransform: 'uppercase' }}>{r.where}</p><p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>{r.when}</p></div>
            {r.done ? <Badge style={{ background: 'var(--status-emerald)', color: '#fff' }} icon="Check">Odebrano</Badge> : <Badge variant="outline">Do odbioru</Badge>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: r.what.startsWith('Puste') ? 'var(--status-amber-100)' : 'hsl(var(--brand-red) / .1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={r.what.startsWith('Puste') ? 'Box' : 'AlertCircle'} size={22} color={r.what.startsWith('Puste') ? 'var(--status-amber-700)' : 'hsl(var(--brand-red))'} /></div>
            <span style={{ flex: 1, fontWeight: 600, fontSize: 14 }}>{r.what}</span><span style={numS(22)}>{r.qty}</span>
          </div>
          {!r.done && <Button variant="brand" block icon="Check" onClick={() => onPick(r)}>Odebrano</Button>}
        </div></Card>
      ))}
    </div>
  );
}

function LogisticsV2() {
  const [active, setActive] = React.useState('dashboard');
  const [orders, setOrders] = React.useState(ORD);
  const [ripe, setRipe] = React.useState(null);
  const [rets, setRets] = React.useState(LRETURNS);
  const [toast, showToast] = useKitToast();
  const count = (s) => orders.filter((o) => o.status === s).length;
  const groups = [
    { group: 'Dzień', items: [{ value: 'dashboard', label: 'Pulpit', icon: 'LayoutDashboard' }, { value: 'picking', label: 'Kompletacja', icon: 'Package', count: count('submitted') + count('accepted') + count('ready_for_dispatch') }, { value: 'vehicle', label: 'Auto', icon: 'Truck' }, { value: 'route', label: 'Trasy', icon: 'Route' }] },
    { group: 'Ruchy', items: [{ value: 'returns', label: 'Zwroty i puste', icon: 'RotateCcw', count: rets.filter((r) => !r.done).length }, { value: 'freezer', label: 'Stan mroźni', icon: 'Snowflake' }] },
  ];
  const MSG = { accepted: 'Zamówienie przyjęte do realizacji', ready_for_dispatch: 'Oznaczono jako spakowane', in_route: 'Towar załadowany na auto' };
  const move = (o) => { const n = NEXT[o.status]; setOrders((x) => x.map((y) => y.id === o.id ? { ...y, status: n } : y)); showToast({ title: MSG[n], description: o.client + ' · #' + o.id }); };
  const onNext = (o) => { if (o.status === 'ready_for_dispatch' && o.items.some((i) => i[2])) { setRipe(o); return; } move(o); };
  const label = groups.flatMap((g) => g.items).find((i) => i.value === active).label;
  return (
    <SidebarShell role="LOGISTYKA" userName="Ewa Kamińska" groups={groups} active={active} onNav={setActive}>
      {active === 'dashboard' && <>
        <PageHero title="Logistyka" description={'sobota, 5 grudnia · ' + count('submitted') + ' do przyjęcia, ' + count('accepted') + ' do spakowania, ' + count('ready_for_dispatch') + ' do załadunku'} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          <StatTile label="Do przyjęcia" value={count('submitted')} tone={count('submitted') ? 'amber' : null} icon="Inbox" />
          <StatTile label="W kompletacji" value={count('accepted') + count('ready_for_dispatch')} icon="Package" />
          <StatTile label="Na aucie" value={orders.filter((o) => o.status === 'in_route').reduce((s, o) => s + o.items.reduce((a, i) => a + i[1], 0), 0)} unit="kuw" icon="Truck" />
          <StatTile label="Puste do odbioru" value={rets.filter((r) => !r.done && r.what.startsWith('Puste')).reduce((a, r) => a + r.qty, 0)} unit="kuw" icon="Box" />
        </div>
        <Card variant="strong"><CardHeader style={{ paddingBottom: 12 }}><SectionTitle icon="Package" right={<Button variant="link" size="sm" onClick={() => setActive('picking')}>Pełny widok</Button>}>Kompletacja</SectionTitle></CardHeader><CardContent><Board orders={orders} onNext={onNext} /></CardContent></Card>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 24, alignItems: 'start' }}><TruckCard orders={orders} onNav={setActive} /><RouteCard /></div>
      </>}
      {active === 'picking' && <><PageHero title="Kompletacja" description="Przesuwaj zamówienia przez kolejne etapy: przyjęcie, pakowanie, załadunek na auto." /><Board orders={orders} onNext={onNext} /></>}
      {active === 'vehicle' && <><PageHero title="Auto" description="Załadunek i przypisanie kierowcy." />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 24, alignItems: 'start' }}><TruckCard orders={orders} onNav={setActive} />
          <Card variant="strong"><CardHeader style={{ paddingBottom: 12 }}><SectionTitle icon="UserCheck">Kierowca</SectionTitle></CardHeader><CardContent><div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Select defaultValue="kw" options={[{ value: 'kw', label: 'Krzysztof Wójcik' }, { value: 'mz', label: 'Michał Zając' }]} />
            <Button variant="brand" block icon="Send" onClick={() => showToast({ title: 'Trasa przypisana do kierowcy' })}>Przypisz trasę</Button></div></CardContent></Card></div></>}
      {active === 'route' && <><PageHero title="Trasy" description="Kolejność dostaw i status na żywo." /><div style={{ maxWidth: 560 }}><RouteCard /></div></>}
      {active === 'returns' && <><PageHero title="Zwroty i puste kuwety" description="Co zabrać z punktów przy okazji dostaw: puste kuwety i reklamowany towar." /><ReturnsView list={rets} onPick={(r) => { setRets((a) => a.map((x) => x.id === r.id ? { ...x, done: true } : x)); showToast({ title: 'Odebrano', description: r.where + ' · ' + r.qty + ' szt' }); }} /></>}
      {active === 'freezer' && <><PageHero title="Stan mroźni" description="Ile można dziś skompletować — pełne partie minus rezerwacje z otwartych zamówień." /><FreezerView /></>}
      {ripe && <><div className="ldw-overlay" onClick={() => setRipe(null)} /><div role="alertdialog" className="ldw-dialog">
        <div className="ldw-dialog__header"><h2 className="ldw-dialog__title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Icon name="Clock" size={20} color="var(--status-amber)" />Towar w fazie dojrzewania</h2>
          <p className="ldw-dialog__desc">Zamówienie zawiera partie <strong>świeże (&lt;18h od produkcji)</strong>: <strong>{ripe.items.filter((i) => i[2]).map((i) => i[0]).join(', ')}</strong>. Możesz kontynuować załadunek — operacja zostanie zalogowana.</p></div>
        <div className="ldw-dialog__footer"><Button variant="outline" onClick={() => setRipe(null)}>Anuluj</Button><Button onClick={() => { move(ripe); setRipe(null); }}>Załaduj mimo to</Button></div></div></>}
      {toast}
    </SidebarShell>
  );
}
window.LogisticsV2 = LogisticsV2;
})();
