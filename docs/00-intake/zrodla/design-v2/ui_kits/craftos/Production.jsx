(() => {
const { PageHero, Tabs, Input, Select, FlavorTile, Card, CardHeader, CardTitle, CardContent, Badge, Button, Icon, Dialog, Textarea, Table } = window.LodowatoDesignSystem_3fea07;

const FLAVORS = [
  { id: 1, name: 'Śmietanka', color: '#FEF3C7', cat: 'Klasyczne', full: 24, left: 3 },
  { id: 2, name: 'Truskawka', color: '#FECACA', cat: 'Owocowe', full: 18, left: 2 },
  { id: 3, name: 'Czekolada', color: '#92400E', cat: 'Czekoladowe', full: 15, left: 4 },
  { id: 4, name: 'Pistacja', color: '#D1FAE5', cat: 'Orzechowe', full: 9, left: 1 },
  { id: 5, name: 'Słony karmel', color: '#FCD34D', cat: 'Specjalne', full: 12, left: 0 },
  { id: 6, name: 'Mango sorbet', color: '#6EE7B7', cat: 'Sorbety', full: 11, left: 2 },
  { id: 7, name: 'Tiramisu', color: '#C4B5FD', cat: 'Premium', full: 7, left: 1 },
  { id: 8, name: 'Dyniowe', color: '#FDE68A', cat: 'Sezonowe', full: 5, left: 0 },
];
const LIGHT = ['#FEF3C7', '#FECACA', '#FDE68A', '#D1FAE5'];
const tint = (bg, fg, bd) => ({ background: bg, color: fg, borderColor: bd });

function ProductionModal({ flavor, onClose, onSave }) {
  const [qty, setQty] = React.useState(1);
  const [type, setType] = React.useState('full');
  const [w, setW] = React.useState('');
  if (!flavor) return null;
  const light = LIGHT.includes(flavor.color);
  const capL = { fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'hsl(var(--muted-foreground))' };
  const big = { width: 64, height: 64, borderRadius: 12, border: '2px solid hsl(var(--input))' };
  const save = (close) => { onSave({ flavor, qty, type, weight: type === 'full' ? qty * 4000 : Number(w) || 0 }, close); setQty(1); setW(''); setType(close ? 'full' : type === 'full' ? 'leftover' : 'full'); };
  return (
    <>
      <div className="ldw-overlay" onClick={onClose} />
      <div role="dialog" className="ldw-dialog" style={{ maxWidth: 520, padding: 0, gap: 0, overflow: 'hidden', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ padding: '24px 24px 32px', background: flavor.color }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 64, height: 64, borderRadius: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: light ? 'hsl(var(--brand-black) / .1)' : 'rgb(255 255 255 / .2)' }}><Icon name="IceCream" size={40} color={light ? '#000' : '#fff'} /></div>
            <div><h2 style={{ fontSize: 24, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.025em', color: light ? '#000' : '#fff' }}>{flavor.name}</h2>
              <p style={{ fontSize: 14, marginTop: 4, color: light ? 'hsl(var(--brand-black) / .7)' : 'rgb(255 255 255 / .7)' }}>sobota, 5 grudnia 2026</p></div>
          </div>
        </div>
        <div style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><p style={capL}>Typ partii</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {[['full', 'Pełna'], ['leftover', 'Resztka']].map(([k, l]) => <Button key={k} variant={type === k ? 'default' : 'outline'} style={{ height: 64, fontSize: 18, fontWeight: 900, border: '2px solid ' + (type === k ? '#000' : 'hsl(var(--input))') }} onClick={() => setType(k)}>{l}</Button>)}
            </div></div>
          <div style={{ textAlign: 'center' }}><p style={{ ...capL, marginBottom: 16 }}>Ilość kuwet</p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
              <Button variant="outline" size="icon" style={big} disabled={qty <= 1} onClick={() => setQty(qty - 1)} icon={<Icon name="Minus" size={32} />} />
              <div style={{ width: 128, height: 96, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'hsl(var(--muted))', borderRadius: 12 }}><span style={{ fontSize: 48, fontWeight: 900 }}>{qty}</span></div>
              <Button variant="outline" size="icon" style={big} onClick={() => setQty(qty + 1)} icon={<Icon name="Plus" size={32} />} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 12 }}>
              <Button variant="secondary" style={{ padding: '8px 24px' }} onClick={() => setQty(qty + 5)}>+5</Button>
              <Button variant="secondary" style={{ padding: '8px 24px' }} onClick={() => setQty(qty + 10)}>+10</Button>
            </div></div>
          {type === 'full'
            ? <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><p style={capL}>Waga netto łączna</p><div style={{ height: 56, display: 'flex', alignItems: 'center', padding: '0 16px', background: 'hsl(var(--muted))', borderRadius: 12, fontSize: 18, fontWeight: 700 }}>{qty * 4000} g</div></div>
            : <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><p style={capL}>Waga netto łączna (g) *</p><Input size="xl" style={{ paddingLeft: 16 }} type="number" placeholder="np. 3500" value={w} onChange={(e) => setW(e.target.value)} /></div>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><p style={capL}>Notatka (opcjonalnie)</p><Textarea rows={2} placeholder="Dodatkowe informacje..." style={{ borderWidth: 2, borderRadius: 12, resize: 'none' }} /></div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Button variant="outline" size="lg" style={{ height: 56, border: '2px solid hsl(var(--input))' }} onClick={() => save(false)}>Zapisz i dodaj kolejną</Button>
            <Button variant="brand" size="lg" style={{ height: 56 }} onClick={() => save(true)}>Zapisz i zamknij</Button>
          </div>
        </div>
        <button type="button" className="ldw-dialog__close" onClick={onClose} aria-label="Zamknij"><Icon name="X" size={16} /></button>
      </div>
    </>
  );
}

function TodayProduction({ batches }) {
  const title = <CardTitle icon="Package">Dziś Wyprodukowano{batches.length > 0 && <Badge variant="secondary" style={{ marginLeft: 8, textTransform: 'none', letterSpacing: 0 }}>{batches.length} {batches.length === 1 ? 'partia' : 'partii'}</Badge>}</CardTitle>;
  if (!batches.length) return <Card variant="strong" style={{ borderStyle: 'dashed' }}><CardHeader>{title}</CardHeader><CardContent><p style={{ color: 'hsl(var(--muted-foreground))', textAlign: 'center', padding: '32px 0' }}>Brak zarejestrowanych partii. Kliknij smak aby rozpocząć.</p></CardContent></Card>;
  return (
    <Card variant="strong"><CardHeader>{title}</CardHeader><CardContent><div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {batches.map((b) => (
        <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 16, borderRadius: 12, border: '2px solid hsl(var(--border))', background: 'hsl(var(--card))' }}>
          <div style={{ width: 48, height: 48, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: b.flavor.color }}><span style={{ fontSize: 18, fontWeight: 900, color: '#000' }}>{b.qty}</span></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700 }}>{b.flavor.name}</span>
              <Badge style={tint('var(--status-amber-100)', 'var(--status-amber-800)', 'var(--status-amber-300)')}>DOJRZEWANIE</Badge>
              {b.type === 'leftover' ? <Badge style={tint('#DBEAFE', '#1E40AF', '#93C5FD')}>RESZTKA ({b.weight}g)</Badge> : <Badge style={tint('#D1FAE5', '#065F46', '#6EE7B7')}>PEŁNA</Badge>}
              <Badge style={tint('#D1FAE5', '#065F46', '#6EE7B7')}>✓ MROŹNIA OK</Badge>
            </div>
            <p style={{ fontSize: 14, color: 'hsl(var(--muted-foreground))' }}>{b.no} • {b.time}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 900 }}>{b.qty}</span><span style={{ fontSize: 14, color: 'hsl(var(--muted-foreground))' }}>szt.</span>
            <Button variant="ghost" size="icon" style={{ width: 32, height: 32, color: 'hsl(var(--muted-foreground))' }} icon={<Icon name="Pencil" size={16} />} />
          </div>
        </div>
      ))}
    </div></CardContent></Card>
  );
}

function FreezerDashboard() {
  const [q, setQ] = React.useState(''); const [cat, setCat] = React.useState('all');
  const rows = FLAVORS.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()) && (cat === 'all' || f.cat === cat));
  const th = (t) => <span style={{ fontWeight: 900, textTransform: 'uppercase', fontSize: 12, letterSpacing: '.05em', color: 'hsl(var(--muted-foreground))' }}>{t}</span>;
  const n = (v, c) => <span style={{ fontSize: 20, fontWeight: 900, color: c }}>{v}</span>;
  return (
    <Card variant="strong"><CardHeader><CardTitle icon="Snowflake">Stan Mroźni Centralnej</CardTitle></CardHeader>
      <CardContent><div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 260px' }}><Input icon="Search" size="lg" style={{ borderWidth: 2, borderRadius: 12 }} placeholder="Szukaj smaku..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div style={{ width: 192 }}><Select value={cat} onChange={(e) => setCat(e.target.value)} style={{ height: 48, borderWidth: 2, borderRadius: 12 }} options={[{ value: 'all', label: 'Wszystkie' }, ...[...new Set(FLAVORS.map((f) => f.cat))].sort().map((c) => ({ value: c, label: c }))]} /></div>
        </div>
        <div style={{ borderRadius: 12, border: '2px solid hsl(var(--border))', overflow: 'hidden' }}>
          <Table columns={[
            { key: 'name', label: th('Smak'), render: (r) => <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ width: 32, height: 32, borderRadius: 8, flexShrink: 0, background: r.color }} /><span style={{ fontWeight: 700 }}>{r.name}</span><Badge variant="outline">{r.cat}</Badge></div> },
            { key: 'full', label: th('Pełna'), align: 'center', render: (r) => n(r.full) },
            { key: 'left', label: th('Resztka'), align: 'center', render: (r) => n(r.left) },
            { key: 'sum', label: th('Razem'), align: 'center', render: (r) => n(r.full + r.left, 'hsl(var(--primary))') },
          ]} rows={rows} />
        </div>
      </div></CardContent></Card>
  );
}

function ProductionDashboard({ onLogout }) {
  const [tab, setTab] = React.useState('zasilenie');
  const [q, setQ] = React.useState('');
  const [sel, setSel] = React.useState(null);
  const [batches, setBatches] = React.useState([{ id: 0, flavor: FLAVORS[0], qty: 6, type: 'full', weight: 24000, no: 'P-20261205-01', time: '07:40' }]);
  const [toast, showToast] = useKitToast();
  const list = FLAVORS.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()));
  const onSave = (b, close) => {
    setBatches((x) => [...x, { id: Date.now(), flavor: b.flavor, qty: b.qty, type: b.type, weight: b.weight, no: 'P-20261205-0' + (x.length + 1), time: '10:1' + x.length }]);
    showToast({ title: 'Zarejestrowano ' + b.qty + ' szt. ' + (b.type === 'full' ? 'PEŁNA' : 'RESZTKA') + ' — ' + b.flavor.name, description: 'Waga netto: ' + b.weight + ' g · Zapisano w Mroźni Centralnej' });
    if (close) setSel(null);
  };
  return (
    <DashboardLayout role="PRODUKCJA" userName="Piotr Zieliński" onLogout={onLogout}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <PageHero size="lg" title="Produkcja" description="Rejestruj wyprodukowane partie lodów, przeglądaj stan mroźni, historię produkcji i zarządzaj smakami. Wybierz smak, aby dodać nową partię." />
        <Tabs variant="bold" fullWidth value={tab} onValueChange={setTab} tabs={[{ value: 'zasilenie', label: 'Zasilenie', icon: 'Plus' }, { value: 'mroznia', label: 'Mroźnia', icon: 'Snowflake' }, { value: 'historia', label: 'Historia', icon: 'History' }, { value: 'smaki', label: 'Smaki', icon: 'IceCream' }]}>
          {(t) => <div style={{ marginTop: 8 }}>{t === 'zasilenie' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <Input size="xl" icon="Search" placeholder="Znajdź smak..." value={q} onChange={(e) => setQ(e.target.value)} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
                {list.map((f) => <FlavorTile key={f.id} name={f.name} color={f.color} onClick={() => setSel(f)} />)}
              </div>
              {list.length === 0 && <p style={{ textAlign: 'center', padding: '48px 0', color: 'hsl(var(--muted-foreground))', fontSize: 18 }}>Nie znaleziono smaku "{q}"</p>}
              <TodayProduction batches={batches} />
            </div>
          ) : t === 'mroznia' ? <FreezerDashboard /> : <NotRecreated name={t === 'historia' ? 'Historia' : 'Smaki'} />}</div>}
        </Tabs>
      </div>
      <ProductionModal flavor={sel} onClose={() => setSel(null)} onSave={onSave} />
      {toast}
    </DashboardLayout>
  );
}
window.ProductionDashboard = ProductionDashboard;

})();
