(() => {
const { PageHero, Badge, ActionTile, Card, SummaryTile, Progress, Icon, Table, Button, Input, Dialog, PinPad, Toast } = window.LodowatoDesignSystem_3fea07;

const POS_STOCK = [
  { id: 1, name: 'Śmietanka', color: '#FEF3C7', top: 2450, bottom: 3100, units: 4 },
  { id: 2, name: 'Pistacja', color: '#D1FAE5', top: 1800, bottom: 0, units: 2 },
  { id: 3, name: 'Truskawka', color: '#FECACA', top: 2100, bottom: 2900, units: 3 },
  { id: 4, name: 'Czekolada belgijska', color: '#92400E', top: 900, bottom: 0, units: 1 },
  { id: 5, name: 'Mango sorbet', color: '#6EE7B7', top: 2600, bottom: 1500, units: 2 },
];

function SectionBar({ label, icon, occupied, capacity }) {
  const pct = Math.round((occupied / capacity) * 100);
  return (
    <div style={{ borderRadius: 12, border: '1px solid hsl(var(--brand-black) / .1)', padding: 10, background: 'hsl(var(--card))' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Icon name={icon} size={14} />
          <p style={{ fontSize: 10, textTransform: 'uppercase', fontWeight: 700, letterSpacing: '.05em' }}>{label}</p></div>
        <p style={{ fontSize: 14, fontWeight: 900, fontVariantNumeric: 'tabular-nums' }}>{occupied} / {capacity}</p>
      </div>
      <Progress value={pct} height={6} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
        <span style={{ fontSize: 10, color: 'hsl(var(--muted-foreground))' }}>{pct}%</span>
        <span style={{ fontSize: 10, fontWeight: 700, color: 'hsl(var(--muted-foreground))' }}>Wolne: <span style={{ color: '#000' }}>{capacity - occupied}</span></span>
      </div>
    </div>
  );
}

function ContainersSummary() {
  return (
    <Card variant="strong"><div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <h3 style={{ fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.05em', fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}><Icon name="Package" size={16} />Podsumowanie kuwet</h3>
        <Badge variant="outline" icon="CheckCircle2" style={{ fontSize: 10 }}>Stan bieżący od ostatniej inwentaryzacji</Badge>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
        <SummaryTile icon="Snowflake" label="Pełne kuwety" value={12} />
        <SummaryTile icon="Layers" label="Resztki" value={5} />
        <SummaryTile icon="Box" label="Puste kuwety" value={7} />
        <SummaryTile icon="Package" label="Łącznie z lodami" value={17} highlight />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 8 }}>
        <SectionBar label="Witryna" icon="Layers" occupied={10} capacity={12} />
        <SectionBar label="Szafa" icon="Snowflake" occupied={7} capacity={16} />
      </div>
    </div></Card>
  );
}

function POSMain({ onAction, delivered }) {
  const pending = delivered ? 0 : 2;
  const actions = [
    ['stock', 'STAN PUNKTU', 'IceCream', 'Sprawdź stany na punkcie', false],
    ['inventory', 'INWENTARYZACJA', 'ClipboardCheck', 'Wpisz stan faktyczny', true],
    ['shortages', 'BRAKI', 'AlertTriangle', '3 braków', true],
    ['deliveries', 'DOSTAWY', 'PackageCheck', pending ? pending + ' do potwierdzenia' : 'Potwierdź odbiór dostaw', pending > 0],
    ['dry', 'MAGAZYN SUCHY', 'Warehouse', 'Zgłoś stany produktów suchych', false],
    ['history', 'HISTORIA', 'History', 'Inwentaryzacje i dostawy', false],
  ];
  return (
    <>
      <ContainersSummary />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(max(150px, calc((100% - 32px) / 3)), 1fr))', gap: 16, maxWidth: 896, margin: '0 auto', width: '100%' }}>
        {actions.map(([id, l, i, d, h]) => <ActionTile key={id} icon={i} label={l} description={d} highlight={h} onClick={() => onAction(id)} />)}
      </div>
    </>
  );
}

function POSStock({ onBack }) {
  const grams = POS_STOCK.reduce((s, i) => s + i.top + i.bottom, 0);
  const units = POS_STOCK.reduce((s, i) => s + i.units, 0);
  const box = { borderRadius: 12, border: '2px solid hsl(var(--brand-black) / .1)', padding: 12, textAlign: 'center' };
  const th = (t) => <span style={{ fontWeight: 900, textTransform: 'uppercase', fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>{t}</span>;
  return (
    <div style={{ maxWidth: 768, margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <BackTitle title="Stan punktu" onBack={onBack} />
      <ContainersSummary />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div style={box}><p style={{ fontSize: 12, textTransform: 'uppercase', fontWeight: 700, color: 'hsl(var(--muted-foreground))' }}>Witryna</p><p style={{ fontSize: 24, fontWeight: 900 }}>{grams} <span style={{ fontSize: 14, fontWeight: 700 }}>g</span></p></div>
        <div style={box}><p style={{ fontSize: 12, textTransform: 'uppercase', fontWeight: 700, color: 'hsl(var(--muted-foreground))' }}>Szafa</p><p style={{ fontSize: 24, fontWeight: 900 }}>{units} <span style={{ fontSize: 14, fontWeight: 700 }}>kuw</span></p></div>
      </div>
      <div style={{ borderRadius: 12, border: '2px solid hsl(var(--brand-black) / .1)', overflow: 'hidden' }}>
        <Table columns={[
          { key: 'name', label: th('Smak'), render: (r) => <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ width: 16, height: 16, borderRadius: 9999, border: '1px solid hsl(var(--border))', background: r.color }} /><span style={{ fontWeight: 500 }}>{r.name}</span></div> },
          { key: 'top', label: th('Góra (g)'), align: 'right' },
          { key: 'bottom', label: th('Dół (g)'), align: 'right' },
          { key: 'units', label: th('Szafa (kuw)'), align: 'right', render: (r) => <b style={{ fontVariantNumeric: 'tabular-nums' }}>{r.units}</b> },
        ]} rows={POS_STOCK} />
      </div>
    </div>
  );
}

function POSInventory({ onBack, onDone }) {
  const [pinOpen, setPinOpen] = React.useState(false);
  return (
    <div style={{ maxWidth: 768, margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <BackTitle title="Inwentaryzacja" onBack={onBack} />
      <Card variant="strong"><div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {POS_STOCK.slice(0, 4).map((f) => (
          <div key={f.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) repeat(3, minmax(0,1fr))', gap: 8, alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}><span style={{ width: 16, height: 16, flexShrink: 0, borderRadius: 9999, border: '1px solid hsl(var(--border))', background: f.color }} /><span style={{ fontWeight: 700, fontSize: 14 }}>{f.name}</span></div>
            <Input type="number" placeholder="Góra g" defaultValue={f.top} />
            <Input type="number" placeholder="Dół g" defaultValue={f.bottom || ''} />
            <Input type="number" placeholder="Szafa" defaultValue={f.units} />
          </div>
        ))}
      </div></Card>
      <Button variant="brand" size="lg" block icon="ClipboardCheck" onClick={() => setPinOpen(true)}>Zatwierdź inwentaryzację</Button>
      <Dialog open={pinOpen} onOpenChange={setPinOpen} maxWidth={448} title="Podaj PIN pracownika" titleAlign="center" titleStyle={{ fontWeight: 900, textTransform: 'uppercase', fontSize: 20 }}>
        <PinPad onCancel={() => setPinOpen(false)} onSubmit={(p) => { if (p !== '1234') return false; setPinOpen(false); onDone(); }} />
        <p style={{ fontSize: 12, textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>Demo PIN: 1234</p>
      </Dialog>
    </div>
  );
}

function POSDashboard({ onLogout }) {
  const [view, setView] = React.useState('main');
  const [toast, setToast] = React.useState(null);
  const [delivered, setDelivered] = React.useState(false);
  React.useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3500); return () => clearTimeout(t); }, [toast]);
  const onAction = (id) => {
    if (id === 'stock' || id === 'inventory') setView(id);
    else if (id === 'deliveries' && !delivered) { setDelivered(true); setToast({ title: 'Dostawa potwierdzona', description: '2 dostawy przyjęte na stan punktu.' }); }
  };
  return (
    <DashboardLayout role="PUNKT SPRZEDAŻY" userName="Anna Nowak" onLogout={onLogout}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <PageHero title="POS Rynek Sopot" description="Panel Punktu Sprzedaży — aktualny stan, braki na żywo, dostawy i historia operacyjna.">
          <Badge variant="outline" style={{ background: 'rgb(255 255 255 / .8)', fontWeight: 700 }}>Stan: 17 szt</Badge>
          <Badge style={{ background: 'hsl(var(--brand-red))', color: '#fff', fontWeight: 700 }}>2 niski stan</Badge>
        </PageHero>
        {view === 'main' && <POSMain onAction={onAction} delivered={delivered} />}
        {view === 'stock' && <POSStock onBack={() => setView('main')} />}
        {view === 'inventory' && <POSInventory onBack={() => setView('main')} onDone={() => { setView('main'); setToast({ title: 'Inwentaryzacja zapisana', description: 'Stan punktu został zaktualizowany.' }); }} />}
      </div>
      {toast && <div style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 100, width: 'min(420px, calc(100% - 32px))' }}><Toast {...toast} onClose={() => setToast(null)} /></div>}
    </DashboardLayout>
  );
}
window.POSDashboard = POSDashboard;

})();
