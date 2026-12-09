(() => {
const { PageHero, Card, CardHeader, CardTitle, CardContent, Badge, Button, Icon, Tooltip } = window.LodowatoDesignSystem_3fea07;

const TABS = [['panel','Panel','LayoutDashboard'],['freezer','Mroźnia','Snowflake'],['picking','Zamówienia','Package'],['vehicle','Auto','Truck'],['route','Moja Trasa','MapPin'],['returns','Zwroty','RotateCcw']].map(([value,label,icon])=>({value,label,icon}));
const LABELS = { submitted: 'Złożone', accepted: 'Przyjęte', ready_for_dispatch: 'Spakowane', in_route: 'W dostawie' };
const VARIANT = { submitted: 'outline', accepted: 'secondary', ready_for_dispatch: 'default', in_route: 'secondary' };
const ORDERS = [
  { id: 'o1', client: 'Lodziarnia Molo', source: 'b2b', status: 'submitted', date: '06.12.2026', items: [['Śmietanka', 4], ['Pistacja', 2, true]] },
  { id: 'o2', client: 'Kawiarnia Port', source: 'b2b', status: 'accepted', date: '06.12.2026', items: [['Czekolada', 3], ['Truskawka', 2]] },
  { id: 'o3', client: 'POS Rynek Sopot', source: 'pos', status: 'accepted', empty: 7, items: [['Mango sorbet', 2], ['Śmietanka', 1]] },
];

function Summary({ orders, onNavigate }) {
  const cards = [['Zamówienia B2B', orders.filter((o) => o.source === 'b2b' && o.status !== 'in_route').length, 'Package', 'picking', 'var(--status-blue)'], ['Dostawy dziś', 3, 'Truck', 'vehicle', 'var(--status-emerald)'], ['Na aucie', 14, 'Snowflake', 'vehicle', 'var(--status-amber)'], ['Alerty', 0, 'AlertTriangle', 'picking', 'hsl(var(--destructive))']];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
      {cards.map(([l, v, i, t, c]) => (
        <Card key={l} variant="strong" interactive onClick={() => onNavigate(t)}><div style={{ padding: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: c, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={i} size={24} color="#fff" /></div>
          <span style={{ fontSize: 30, fontWeight: 900 }}>{v}</span>
          <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'hsl(var(--muted-foreground))', textAlign: 'center' }}>{l}</span>
        </div></Card>
      ))}
    </div>
  );
}

function OrderCard({ o, onAccept, onReady, onDispatch }) {
  const pos = o.source === 'pos';
  const actBtn = { flex: 1, height: 48 };
  return (
    <Card variant="strong">
      <CardHeader style={{ paddingBottom: 8 }}><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ fontSize: 14, fontWeight: 700 }}>{o.client}</span><Badge variant={pos ? 'secondary' : 'default'} style={{ fontSize: 10, padding: '0 6px' }}>{pos ? 'POS' : 'B2B'}</Badge></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Badge variant={VARIANT[o.status]}>{LABELS[o.status]}</Badge>{o.date && <Badge variant="secondary">{o.date}</Badge>}</div>
      </div></CardHeader>
      <CardContent><div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {pos && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <Badge variant="secondary" icon="Snowflake" style={{ fontWeight: 700 }}>Pełne 12</Badge><Badge variant="secondary" icon="Layers" style={{ fontWeight: 700 }}>Resztki 5</Badge><Badge variant="outline" icon="Box" style={{ fontWeight: 700 }}>Puste {o.empty}</Badge><Badge variant="outline" style={{ fontWeight: 700 }}>17/28</Badge></div>}
        {pos && <Tooltip content={'Punkt zgłosił ' + o.empty + ' pustych kuwet do odbioru'}><div style={{ display: 'flex', alignItems: 'center', gap: 8, borderRadius: 10, border: '1px solid var(--status-amber-300)', background: 'var(--status-amber-50)', padding: '8px 12px', color: '#78350F', width: '100%', minWidth: 260 }}>
          <Icon name="Box" size={16} /><span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em' }}>Odbierz puste:</span><span style={{ marginLeft: 'auto', fontSize: 16, fontWeight: 900 }}>{o.empty}</span></div></Tooltip>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {o.items.map(([n, q, ripe]) => <div key={n} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>{pos && <Badge variant="outline" style={{ fontSize: 10, padding: '0 4px' }}>KAT</Badge>}{n}{ripe && <Badge icon="Clock" style={{ background: 'var(--status-amber-100)', color: 'var(--status-amber-800)', borderColor: 'var(--status-amber-300)', fontSize: 10, padding: '0 6px' }}>DOJRZEWA</Badge>}</span>
            <span style={{ fontWeight: 700 }}>{pos ? 'brak ' + q + ' szt.' : q + ' szt.'}</span></div>)}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {o.status === 'submitted' && <Button size="lg" style={actBtn} icon="Check" onClick={() => onAccept(o)}>Przyjmij zamówienie</Button>}
          {o.status === 'accepted' && <>{!pos && <Button size="lg" variant="outline" style={actBtn} icon="CheckCircle" onClick={() => onReady(o)}>Spakowane</Button>}
            <Button size="lg" style={actBtn} icon="Truck" onClick={() => onDispatch(o)}>{pos ? 'Skompletuj' : 'Załaduj'}</Button></>}
          {o.status === 'ready_for_dispatch' && !pos && <Button size="lg" style={actBtn} icon="Truck" onClick={() => onDispatch(o)}>Załaduj na auto</Button>}
          {o.status === 'in_route' && <p style={{ fontSize: 14, color: 'hsl(var(--muted-foreground))' }}>Załadowano na auto — trasa przypisana.</p>}
        </div>
      </div></CardContent>
    </Card>
  );
}

function LogisticsDashboard({ onLogout, role = 'LOGISTYKA' }) {
  const [tab, setTab] = React.useState('panel');
  const [orders, setOrders] = React.useState(ORDERS);
  const [ripeConfirm, setRipeConfirm] = React.useState(null);
  const [toast, showToast] = useKitToast();
  const set = (o, status, msg) => { setOrders((x) => x.map((y) => y.id === o.id ? { ...y, status } : y)); showToast({ title: msg }); };
  const dispatch = (o) => { if (o.items.some((i) => i[2]) && o.source === 'b2b') { setRipeConfirm(o); return; } set(o, 'in_route', 'Towar załadowany na auto'); };
  return (
    <DashboardLayout role={role} userName="Ewa Kamińska" onLogout={onLogout}>
      <div style={{ maxWidth: 1152, margin: '0 auto', padding: '0 0 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <PageHero title="Logistyka" description="Zarządzaj kompletacją zamówień, załadunkiem auta, dostawami i zwrotami. Wybierz sekcję z nawigacji poniżej." />
        <div style={{ marginBottom: 8 }}><SegBar value={tab} onChange={setTab} items={TABS} /></div>
        {tab === 'panel' && <Summary orders={orders} onNavigate={setTab} />}
        {tab === 'picking' && <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Icon name="Package" size={20} /><h2 style={{ fontSize: 18, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.05em' }}>Zamówienia</h2></div>
          {orders.map((o) => <OrderCard key={o.id} o={o} onAccept={(x) => set(x, 'accepted', 'Zamówienie przyjęte do realizacji')} onReady={(x) => set(x, 'ready_for_dispatch', 'Zamówienie oznaczone jako spakowane')} onDispatch={dispatch} />)}
        </div>}
        {tab === 'route' && <DriverRoute embedded />}
        {!['panel', 'picking', 'route'].includes(tab) && <NotRecreated name={TABS.find((t) => t.value === tab).label} />}
      </div>
      {ripeConfirm && <><div className="ldw-overlay" onClick={() => setRipeConfirm(null)} /><div role="alertdialog" className="ldw-dialog">
        <div className="ldw-dialog__header"><h2 className="ldw-dialog__title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Icon name="Clock" size={20} color="var(--status-amber)" />Towar w fazie dojrzewania</h2>
          <p className="ldw-dialog__desc">Zamówienie zawiera smaki, których partie są <strong>świeże (&lt;18h od produkcji)</strong>:<br /><strong>{ripeConfirm.items.filter((i) => i[2]).map((i) => i[0]).join(', ')}</strong><br /><br />Możesz kontynuować załadunek — operacja zostanie zalogowana.</p></div>
        <div className="ldw-dialog__footer"><Button variant="outline" onClick={() => setRipeConfirm(null)}>Anuluj</Button><Button onClick={() => { set(ripeConfirm, 'in_route', 'Towar załadowany na auto'); setRipeConfirm(null); }}>Załaduj mimo to</Button></div>
      </div></>}
      {toast}
    </DashboardLayout>
  );
}
window.LogisticsDashboard = LogisticsDashboard;

})();
