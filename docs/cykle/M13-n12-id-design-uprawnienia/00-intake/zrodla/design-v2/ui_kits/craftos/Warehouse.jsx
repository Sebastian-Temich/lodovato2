(() => {
const { PageHero, Tabs, Card, CardHeader, CardTitle, CardContent, Badge, Button, Icon, Input, Label, Textarea, Select, Table } = window.LodowatoDesignSystem_3fea07;

const STOCK = [
  { id: 'b1', name: 'Śmietanka', color: '#FEF3C7', no: 'P-20261128-02', date: '28 listopada 2026', qty: 14, st: 'ok' },
  { id: 'b2', name: 'Pistacja', color: '#D1FAE5', no: 'P-20261205-01', date: '5 grudnia 2026', qty: 6, st: 'ripening' },
  { id: 'b3', name: 'Truskawka', color: '#FECACA', no: 'P-20261201-03', date: '1 grudnia 2026', qty: 9, st: 'ok' },
  { id: 'b4', name: 'Czekolada', color: '#92400E', no: 'P-20261015-01', date: '15 października 2026', qty: 3, st: 'stale' },
  { id: 'b5', name: 'Mango sorbet', color: '#6EE7B7', no: 'P-20261202-02', date: '2 grudnia 2026', qty: 11, st: 'ok' },
];
const ST = {
  ok: ['OK', 'CheckCircle', '#D1FAE5', '#065F46', '#6EE7B7'],
  ripening: ['DOJRZEWANIE', 'Clock', 'var(--status-amber-100)', 'var(--status-amber-800)', 'var(--status-amber-300)'],
  stale: ['ZALEGAJĄCE', 'AlertTriangle', 'hsl(var(--destructive) / .1)', 'hsl(var(--destructive))', 'hsl(var(--destructive) / .3)'],
};

function InventoryList({ stock }) {
  const total = stock.reduce((s, i) => s + i.qty, 0);
  const stale = stock.filter((i) => i.st === 'stale').length;
  const th = (t) => <span style={{ fontWeight: 700, textTransform: 'uppercase', fontSize: 12, letterSpacing: '.05em', color: 'hsl(var(--muted-foreground))' }}>{t}</span>;
  return (
    <Card variant="strong">
      <CardHeader><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <CardTitle icon="Package">Stan Magazynowy</CardTitle>
        <div style={{ display: 'flex', gap: 8 }}><Badge variant="secondary" style={{ fontSize: 14 }}>{total} szt. łącznie</Badge>
          {stale > 0 && <Badge style={{ fontSize: 14, background: 'hsl(var(--destructive) / .1)', color: 'hsl(var(--destructive))', borderColor: 'hsl(var(--destructive) / .3)' }}>{stale} zalegających</Badge>}</div>
      </div></CardHeader>
      <CardContent><div style={{ borderRadius: 12, border: '2px solid hsl(var(--border))', overflow: 'hidden' }}>
        <Table columns={[
          { key: 'name', label: th('Smak'), render: (r) => <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ width: 32, height: 32, borderRadius: 8, flexShrink: 0, background: r.color }} /><span style={{ fontWeight: 700 }}>{r.name}</span></div> },
          { key: 'no', label: th('Nr Partii'), render: (r) => <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: 14, color: 'hsl(var(--muted-foreground))' }}>{r.no}</span> },
          { key: 'date', label: th('Data Produkcji'), render: (r) => <span style={{ fontSize: 16 }}>{r.date}</span> },
          { key: 'qty', label: th('Ilość'), align: 'center', render: (r) => <><span style={{ fontSize: 20, fontWeight: 900 }}>{r.qty}</span><span style={{ fontSize: 14, color: 'hsl(var(--muted-foreground))', marginLeft: 4 }}>szt.</span></> },
          { key: 'st', label: th('Status'), align: 'center', render: (r) => { const s = ST[r.st]; return <Badge icon={s[1]} style={{ background: s[2], color: s[3], borderColor: s[4] }}>{s[0]}</Badge>; } },
        ]} rows={stock} />
      </div></CardContent>
    </Card>
  );
}

function ReportLossForm({ stock, onReport }) {
  const [b, setB] = React.useState(''); const [q, setQ] = React.useState(''); const [n, setN] = React.useState('');
  const item = stock.find((s) => s.id === b); const max = item ? item.qty : 0;
  const ok = b && Number(q) > 0 && Number(q) <= max && n.trim();
  return (
    <Card style={{ maxWidth: 640 }}><CardHeader><CardTitle icon={<Icon name="AlertTriangle" size={20} color="var(--status-orange)" />} style={{ fontSize: 16, textTransform: 'none', letterSpacing: 0, fontWeight: 600 }}>Zgłoś stratę towaru</CardTitle></CardHeader>
      <CardContent><div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="ldw-field"><Label>Partia *</Label><Select value={b} onChange={(e) => setB(e.target.value)} placeholder="Wybierz partię..." options={stock.map((s) => ({ value: s.id, label: s.name + ' — #' + s.no + ' (' + s.qty + ' szt)' }))} /></div>
        <div className="ldw-field"><Label>Ilość (max {max}) *</Label><Input type="number" min={1} max={max} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Podaj ilość..." /></div>
        <div className="ldw-field"><Label>Powód straty *</Label><Textarea value={n} onChange={(e) => setN(e.target.value)} placeholder="Opisz przyczynę straty..." /></div>
        <Button block disabled={!ok} onClick={() => { onReport(b, Number(q)); setB(''); setQ(''); setN(''); }}>Zgłoś stratę</Button>
      </div></CardContent></Card>
  );
}

function WarehouseDashboard({ onLogout }) {
  const [stock, setStock] = React.useState(STOCK);
  const [toast, showToast] = useKitToast();
  const report = (id, q) => { setStock((s) => s.map((x) => x.id === id ? { ...x, qty: x.qty - q } : x).filter((x) => x.qty > 0)); showToast({ title: 'Strata zgłoszona', description: 'Odnotowano stratę ' + q + ' szt.' }); };
  return (
    <DashboardLayout role="MAGAZYN" userName="Tomasz Lewandowski" onLogout={onLogout}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
        <PageHero size="lg" title="Mroźnia Centralna" description="Przeglądaj stan mroźni centralnej, realizuj wewnętrzne transfery do POS, przyjmuj zwroty oraz zgłaszaj straty. Zamówienia B2B obsługuje Logistyka." />
        <Tabs variant="bold" fullWidth defaultValue="inventory" tabs={[{ value: 'inventory', label: 'Stan Magazynu', icon: 'Package' }, { value: 'transfer', label: 'Wydanie Towaru', icon: 'Truck' }, { value: 'returns', label: 'Zwroty', icon: 'RotateCcw' }, { value: 'losses', label: 'Straty', icon: 'AlertTriangle' }]}>
          {(t) => <div style={{ marginTop: 8 }}>{t === 'inventory' ? <InventoryList stock={stock} /> : t === 'losses' ? <ReportLossForm stock={stock} onReport={report} /> : <NotRecreated name={t === 'transfer' ? 'Wydanie Towaru' : 'Zwroty'} />}</div>}
        </Tabs>
      </div>
      {toast}
    </DashboardLayout>
  );
}
window.WarehouseDashboard = WarehouseDashboard;

})();
