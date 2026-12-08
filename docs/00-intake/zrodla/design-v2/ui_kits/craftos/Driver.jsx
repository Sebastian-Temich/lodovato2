(() => {
const { PageHero, Card, Badge, Button, Icon, AlertDialog } = window.LodowatoDesignSystem_3fea07;

const POINTS = [
  { id: 'p1', name: 'Lodziarnia Molo', address: 'ul. Bohaterów Monte Cassino 1, Sopot', items: [{ id: 'f1', name: 'Śmietanka', color: '#FEF3C7', qty: 4 }, { id: 'f2', name: 'Pistacja', color: '#D1FAE5', qty: 2, ripening: 9 }] },
  { id: 'p2', name: 'POS Rynek Sopot', address: 'Plac Przyjaciół Sopotu 3, Sopot', items: [{ id: 'f3', name: 'Truskawka', color: '#FECACA', qty: 3 }, { id: 'f4', name: 'Mango sorbet', color: '#6EE7B7', qty: 2 }] },
  { id: 'p3', name: 'Kawiarnia Port', address: 'ul. Portowa 8, Gdynia', items: [{ id: 'f5', name: 'Czekolada', color: '#92400E', qty: 3 }] },
];

function TruckInventory({ points }) {
  const map = {};
  points.filter((p) => p.status !== 'delivered').forEach((p) => p.items.forEach((i) => { map[i.name] = map[i.name] || { ...i, qty: 0 }; map[i.name].qty += i.qty; }));
  const list = Object.values(map); const total = list.reduce((s, i) => s + i.qty, 0);
  return (
    <div style={{ background: 'hsl(var(--brand-peach))', borderRadius: 12, padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: list.length ? 12 : 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><div style={{ width: 40, height: 40, background: '#000', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="Truck" size={20} color="#fff" /></div>
          <span style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.025em', fontSize: 14 }}>Na pace</span></div>
        <span style={{ fontSize: 24, fontWeight: 900 }}>{total} szt</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {list.map((i) => <div key={i.name} style={{ display: 'flex', alignItems: 'center', gap: 6, borderRadius: 9999, padding: '4px 10px', fontSize: 12, fontWeight: 600, background: i.color + '60' }}><span style={{ width: 12, height: 12, borderRadius: 9999, background: i.color }} />{i.name} ×{i.qty}</div>)}
      </div>
    </div>
  );
}

function DeliveryList({ points, onStart }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {points.map((p, i) => { const done = p.status === 'delivered'; return (
        <Card key={p.id} style={{ border: '2px solid ' + (done ? 'hsl(var(--muted))' : 'hsl(var(--brand-black) / .1)'), background: done ? 'hsl(var(--muted) / .5)' : undefined }}>
          <div style={{ padding: 16, display: 'flex', alignItems: 'flex-start', gap: 16 }}>
            <div style={{ width: 40, height: 40, borderRadius: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontWeight: 900, fontSize: 18, background: done ? '#DCFCE7' : 'hsl(var(--brand-peach))', color: done ? '#16A34A' : '#000' }}>{done ? <Icon name="Check" size={20} /> : i + 1}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3 style={{ fontWeight: 700, fontSize: 18, letterSpacing: 0, color: done ? 'hsl(var(--muted-foreground))' : '#000', textDecoration: done ? 'line-through' : 'none' }}>{p.name}</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 14, color: 'hsl(var(--muted-foreground))', marginTop: 4 }}><Icon name="MapPin" size={12} /><span>{p.address}</span></div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>{p.items.map((it) => <Badge key={it.id} variant="secondary" style={{ background: it.color + '40' }}>{it.name} ×{it.qty}</Badge>)}</div>
              {done && <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 8, fontSize: 14, color: '#059669' }}><Icon name="Clock" size={12} /><span>Dostarczono o {p.deliveredAt}</span></div>}
            </div>
            {!done && <Button variant="brand" size="lg" onClick={() => onStart(p.id)}>Rozpocznij</Button>}
          </div>
        </Card>); })}
    </div>
  );
}

function SignaturePad() {
  const ref = React.useRef(null); const drawing = React.useRef(false); const [has, setHas] = React.useState(false);
  const pos = (e) => { const r = ref.current.getBoundingClientRect(); const t = e.touches ? e.touches[0] : e; return [t.clientX - r.left, t.clientY - r.top]; };
  const down = (e) => { drawing.current = true; const c = ref.current.getContext('2d'); c.lineWidth = 2.5; c.lineCap = 'round'; c.strokeStyle = '#000'; c.beginPath(); c.moveTo(...pos(e)); };
  const move = (e) => { if (!drawing.current) return; const c = ref.current.getContext('2d'); c.lineTo(...pos(e)); c.stroke(); setHas(true); };
  React.useEffect(() => { const c = ref.current; c.width = c.offsetWidth; c.height = 160; }, []);
  return (
    <div style={{ position: 'relative' }}>
      <canvas ref={ref} onMouseDown={down} onMouseMove={move} onMouseUp={() => (drawing.current = false)} onMouseLeave={() => (drawing.current = false)}
        style={{ width: '100%', height: 160, border: '2px dashed hsl(var(--border))', borderRadius: 12, background: '#fff', cursor: 'crosshair', display: 'block' }} />
      {!has && <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'hsl(var(--muted-foreground))', fontSize: 14, pointerEvents: 'none' }}>Podpisz tutaj</span>}
      {has && <Button variant="ghost" size="sm" style={{ position: 'absolute', top: 8, right: 8 }} onClick={() => { const c = ref.current; c.getContext('2d').clearRect(0, 0, c.width, c.height); setHas(false); }}>Wyczyść</Button>}
    </div>
  );
}

function DeliveryDetail({ point, onBack, onConfirm }) {
  const [items, setItems] = React.useState(point.items);
  const ripe = point.items.filter((i) => i.ripening);
  const [ack, setAck] = React.useState(!ripe.length);
  const total = items.reduce((s, i) => s + i.qty, 0);
  const upd = (id, d) => setItems((x) => x.map((i) => i.id === id ? { ...i, qty: Math.max(0, Math.min(point.items.find((o) => o.id === id).qty, i.qty + d)) } : i));
  const cap = { fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: '.05em', color: 'hsl(var(--muted-foreground))' };
  const sq = { width: 56, height: 56, borderRadius: 12 };
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ marginBottom: 24 }}><BackTitle title={point.name} subtitle={point.address} onBack={onBack} /></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h3 style={cap}>Towar do wydania ({total} szt)</h3>
        {items.map((it) => (
          <Card key={it.id} variant="strong"><div style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><div style={{ width: 48, height: 48, borderRadius: 12, background: it.color }} />
              <div><span style={{ fontWeight: 700, fontSize: 18 }}>{it.name}</span><p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>Partia: 7f3a9c21…</p></div></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Button variant="outline" size="icon" style={sq} disabled={it.qty === 0} onClick={() => upd(it.id, -1)} icon={<Icon name="Minus" size={24} />} />
              <span style={{ width: 48, textAlign: 'center', fontSize: 24, fontWeight: 900 }}>{it.qty}</span>
              <Button variant="outline" size="icon" style={sq} disabled={it.qty >= point.items.find((o) => o.id === it.id).qty} onClick={() => upd(it.id, 1)} icon={<Icon name="Plus" size={24} />} />
            </div>
          </div></Card>
        ))}
        <div style={{ marginTop: 24 }}><h3 style={{ ...cap, marginBottom: 12 }}>Podpis Odbiorcy</h3><SignaturePad /></div>
      </div>
      <div style={{ position: 'sticky', bottom: 0, background: 'hsl(var(--background))', padding: '16px 0 24px', borderTop: '1px solid hsl(var(--border))', marginTop: 24 }}>
        <Button variant="brand" size="lg" block style={{ height: 56, fontSize: 18 }} onClick={() => onConfirm(point.id)}>Potwierdź dostawę</Button>
      </div>
      {!ack && <><div className="ldw-overlay" /><div role="alertdialog" className="ldw-dialog">
        <div className="ldw-dialog__header"><h2 className="ldw-dialog__title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Icon name="Clock" size={20} color="var(--status-amber)" />Produkt w fazie dojrzewania</h2>
          <div className="ldw-dialog__desc" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p>Niektóre partie w tym zamówieniu są <strong>świeże (&lt;18h od produkcji)</strong>:</p>
            <ul style={{ margin: 0, paddingLeft: 20 }}>{ripe.map((r) => <li key={r.id}><strong>{r.name}</strong> — {r.ripening}h od produkcji</li>)}</ul>
            <p>Potwierdź, aby kontynuować kompletację i dostawę. Klient został poinformowany o świeżości partii.</p></div></div>
        <div className="ldw-dialog__footer"><Button variant="outline" onClick={onBack}>Anuluj</Button><Button onClick={() => setAck(true)}>Potwierdzam — kontynuuj</Button></div>
      </div></>}
    </div>
  );
}

function MapPlaceholder({ points, onSelect }) {
  return (
    <div style={{ minHeight: 500, height: '100%', borderRadius: 12, border: '2px dashed hsl(var(--border))', background: 'hsl(var(--muted))', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24, textAlign: 'center' }}>
      <Icon name="Map" size={40} color="hsl(var(--muted-foreground))" />
      <p style={{ fontSize: 14, color: 'hsl(var(--muted-foreground))', maxWidth: 280 }}>Mapa trasy (DeliveryMap) — nie odtworzona w UI kit.</p>
    </div>
  );
}

function DriverRoute({ onLogout, role = 'KIEROWCA', embedded = false }) {
  const [points, setPoints] = React.useState(POINTS.map((p) => ({ ...p, status: 'pending' })));
  const [active, setActive] = React.useState(null);
  const [view, setView] = React.useState('route');
  const [toast, showToast] = useKitToast();
  const point = points.find((p) => p.id === active);
  const confirm = (id) => { const p = points.find((x) => x.id === id); setPoints((x) => x.map((q) => q.id === id ? { ...q, status: 'delivered', deliveredAt: '11:24' } : q)); setActive(null); showToast({ title: 'Dostawa potwierdzona!', description: p.name + ' - towar wydany' }); };
  const pending = points.filter((p) => p.status === 'pending').length;
  const body = point ? <DeliveryDetail key={point.id} point={point} onBack={() => setActive(null)} onConfirm={confirm} /> : view === 'returns' ? <NotRecreated name="Zwroty" /> : (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: 24, alignItems: 'start' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <TruckInventory points={points} />
        <div><h2 style={{ fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: '.05em', color: 'hsl(var(--muted-foreground))', marginBottom: 12 }}>Punkty Dostawy ({pending} pozostało)</h2>
          <DeliveryList points={points} onStart={setActive} /></div>
      </div>
      <div style={{ position: 'sticky', top: 96 }}><MapPlaceholder /></div>
    </div>
  );
  const content = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {!embedded && <PageHero title={view === 'route' ? 'Moja Trasa' : 'Zwroty'} description={<>sobota, 5 grudnia<span style={{ display: 'block', fontSize: 14, fontWeight: 400, color: 'hsl(var(--brand-black) / .6)', marginTop: 4 }}>Twoja dzienna trasa dostaw — przeglądaj punkty na mapie, realizuj dostawy z potwierdzeniem i podpisem, zgłaszaj zwroty niesprzedanego towaru.</span></>} />}
      {!point && !embedded && <SegBar track={false} value={view} onChange={setView} items={[{ value: 'route', label: 'Trasa', icon: 'MapPin' }, { value: 'returns', label: 'Zwroty', icon: 'RotateCcw' }]} />}
      {body}
      {toast}
    </div>
  );
  if (embedded) return content;
  return <DashboardLayout role={role} userName="Krzysztof Wójcik" onLogout={onLogout}>{content}</DashboardLayout>;
}
window.DriverRoute = DriverRoute;

})();
