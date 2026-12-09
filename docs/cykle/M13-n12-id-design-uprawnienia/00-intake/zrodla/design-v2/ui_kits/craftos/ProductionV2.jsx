(() => {
const { PageHero, Card, CardHeader, CardContent, Badge, Button, Icon, Input, Textarea, Table, Switch, Select, Label } = window.LodowatoDesignSystem_3fea07;

const FLAVORS = [
  { id: 1, name: 'Śmietanka', color: '#FEF3C7', cat: 'Klasyczne', stock: 24, demand: 12, price: 95, b2b: true },
  { id: 2, name: 'Truskawka', color: '#FECACA', cat: 'Owocowe', stock: 18, demand: 8, price: 98, b2b: true },
  { id: 3, name: 'Czekolada', color: '#92400E', cat: 'Czekoladowe', stock: 15, demand: 6, price: 110, b2b: true },
  { id: 4, name: 'Pistacja', color: '#D1FAE5', cat: 'Orzechowe', stock: 9, demand: 14, price: 140, b2b: true },
  { id: 5, name: 'Słony karmel', color: '#FCD34D', cat: 'Specjalne', stock: 12, demand: 4, price: 125, b2b: true },
  { id: 6, name: 'Mango sorbet', color: '#6EE7B7', cat: 'Sorbety', stock: 11, demand: 6, price: 92, b2b: true },
  { id: 7, name: 'Tiramisu', color: '#C4B5FD', cat: 'Premium', stock: 4, demand: 7, price: 135, b2b: false },
  { id: 8, name: 'Dyniowe', color: '#FDE68A', cat: 'Sezonowe', stock: 5, demand: 2, price: 105, b2b: true },
  { id: 9, name: 'Wanilia', color: '#FEF3C7', cat: 'Klasyczne', stock: 16, demand: 6, price: 99, b2b: true },
];
const HISTORY = [
  ['Dziś', [['Śmietanka', 6, 'full', '07:40', 'P-1205-01'], ['Pistacja', 6, 'full', '09:15', 'P-1205-02'], ['Tiramisu', 4, 'full', '09:30', 'P-1205-03']]],
  ['Wczoraj', [['Śmietanka', 10, 'full', '07:20', 'P-1204-01'], ['Słony karmel', 5, 'full', '08:50', 'P-1204-02'], ['Czekolada', 1, 'leftover', '11:05', 'P-1204-03', 2600], ['Mango sorbet', 4, 'full', '13:30', 'P-1204-04']]],
  ['czw., 3 gru', [['Wanilia', 8, 'full', '07:15', 'P-1203-01'], ['Truskawka', 6, 'full', '09:00', 'P-1203-02'], ['Wanilia', 8, 'full', '10:40', 'P-1203-03']]],
  ['śr., 2 gru', [['Czekolada', 12, 'full', '07:30', 'P-1202-01'], ['Mango sorbet', 11, 'full', '10:10', 'P-1202-02'], ['Pistacja', 1, 'leftover', '12:45', 'P-1202-03', 1900]]],
];
const CATS = ['Klasyczne', 'Owocowe', 'Czekoladowe', 'Orzechowe', 'Specjalne', 'Sorbety', 'Premium', 'Sezonowe'];
const CAT_COLOR = { Klasyczne: '#FEF3C7', Owocowe: '#FECACA', Czekoladowe: '#92400E', Orzechowe: '#D1FAE5', Specjalne: '#FCD34D', Sorbety: '#6EE7B7', Premium: '#C4B5FD', Sezonowe: '#FDE68A' };
const LIGHT = ['#FEF3C7', '#FECACA', '#FDE68A', '#D1FAE5', '#FCD34D', '#6EE7B7', '#C4B5FD'];
const low = (f) => f.stock < f.demand;

function Tile({ f, selected, onClick }) {
  const light = LIGHT.includes(f.color);
  const fg = light ? '#000' : '#fff';
  return (
    <div role="button" tabIndex={0} onClick={onClick} className="ldw-flavor" style={{ background: f.color, minHeight: 128, padding: 16, gap: 8, position: 'relative', borderColor: selected ? '#000' : undefined, boxShadow: selected ? '0 0 0 2px #000' : undefined }}>
      <span style={{ position: 'absolute', top: 10, right: 10, padding: '2px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 700, background: low(f) ? 'hsl(var(--brand-red))' : light ? 'rgb(255 255 255 / .7)' : 'rgb(0 0 0 / .25)', color: low(f) ? '#fff' : fg }}>{f.stock} szt</span>
      <div style={{ width: 48, height: 48, borderRadius: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: light ? 'hsl(var(--brand-black) / .1)' : 'rgb(255 255 255 / .2)' }}><Icon name="IceCream" size={26} color={fg} /></div>
      <span style={{ fontSize: 15, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.025em', textAlign: 'center', color: fg }}>{f.name}</span>
    </div>
  );
}

function Stepper({ value, set }) {
  const b = { width: 56, height: 56, borderRadius: 12, border: '2px solid hsl(var(--input))' };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <Button variant="outline" size="icon" style={b} disabled={value <= 1} onClick={() => set(value - 1)} icon={<Icon name="Minus" size={24} />} />
      <div style={{ flex: 1, height: 72, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'hsl(var(--muted))', borderRadius: 12 }}><span style={numS(40)}>{value}</span></div>
      <Button variant="outline" size="icon" style={b} onClick={() => set(value + 1)} icon={<Icon name="Plus" size={24} />} />
    </div>
  );
}

function RegisterPanel({ f, onClose, onSave }) {
  const [qty, setQty] = React.useState(Math.max(1, f.demand - f.stock));
  const [type, setType] = React.useState('full');
  const [w, setW] = React.useState('');
  const light = LIGHT.includes(f.color);
  const fg = light ? '#000' : '#fff';
  return (
    <Card style={{ border: '2px solid #000', overflow: 'hidden' }}>
      <div style={{ background: f.color, padding: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 48, height: 48, borderRadius: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: light ? 'hsl(var(--brand-black) / .1)' : 'rgb(255 255 255 / .2)' }}><Icon name="IceCream" size={28} color={fg} /></div>
        <div style={{ flex: 1 }}><p style={{ fontSize: 20, fontWeight: 900, textTransform: 'uppercase', color: fg }}>{f.name}</p><p style={{ fontSize: 12, color: light ? 'hsl(var(--brand-black) / .7)' : 'rgb(255 255 255 / .75)' }}>Stan {f.stock} · zamówione {f.demand}</p></div>
        <button type="button" onClick={onClose} style={{ all: 'unset', cursor: 'pointer', color: fg, display: 'flex' }} aria-label="Zamknij"><Icon name="X" size={20} /></button>
      </div>
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {[['full', 'Pełna'], ['leftover', 'Resztka']].map(([k, l]) => <Button key={k} variant={type === k ? 'default' : 'outline'} style={{ height: 52, fontWeight: 900, border: '2px solid ' + (type === k ? '#000' : 'hsl(var(--input))') }} onClick={() => setType(k)}>{l}</Button>)}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><span style={capS}>Ilość kuwet</span><Stepper value={qty} set={setQty} />
          <div style={{ display: 'flex', gap: 8 }}>{[5, 10].map((n) => <Button key={n} variant="secondary" size="sm" style={{ flex: 1 }} onClick={() => setQty(qty + n)}>+{n}</Button>)}</div></div>
        {type === 'full'
          ? <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: 'hsl(var(--muted))', borderRadius: 12 }}><span style={capS}>Waga netto</span><span style={numS(16)}>{qty * 4000} g</span></div>
          : <div className="ldw-field"><span style={capS}>Waga netto łączna (g)</span><Input size="lg" type="number" placeholder="np. 3500" value={w} onChange={(e) => setW(e.target.value)} /></div>}
        <Textarea rows={2} placeholder="Notatka (opcjonalnie)" style={{ borderRadius: 12, resize: 'none' }} />
        <Button variant="brand" size="lg" block style={{ height: 56 }} icon="Check" onClick={() => onSave({ f, qty, type, weight: type === 'full' ? qty * 4000 : Number(w) || 0 })}>Zapisz partię</Button>
      </div>
    </Card>
  );
}

function TodayList({ batches }) {
  const total = batches.reduce((s, b) => s + b.qty, 0);
  return (
    <Card variant="strong"><CardHeader style={{ paddingBottom: 12 }}><SectionTitle icon="Package" right={<span style={numS(18)}>{total} <span style={{ fontSize: 11, color: 'hsl(var(--muted-foreground))' }}>szt</span></span>}>Dziś wyprodukowano</SectionTitle></CardHeader>
      <CardContent><div style={{ display: 'flex', flexDirection: 'column' }}>
        {batches.length === 0 && <p style={{ fontSize: 14, color: 'hsl(var(--muted-foreground))', textAlign: 'center', padding: '16px 0' }}>Brak partii. Wybierz smak, aby zacząć.</p>}
        {batches.slice().reverse().map((b, i) => (
          <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderTop: i ? '1px solid hsl(var(--border))' : 'none' }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: b.f.color, display: 'flex', alignItems: 'center', justifyContent: 'center', ...numS(14), color: LIGHT.includes(b.f.color) ? '#000' : '#fff' }}>{b.qty}</div>
            <div style={{ flex: 1, minWidth: 0 }}><p style={{ fontWeight: 700, fontSize: 14 }}>{b.f.name}</p><p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>{b.no} · {b.time} · {b.type === 'full' ? 'pełna' : 'resztka ' + b.weight + ' g'}</p></div>
            <Badge style={{ background: 'var(--status-amber-100)', color: 'var(--status-amber-800)', fontSize: 10 }} icon="Clock">Dojrzewa</Badge>
          </div>
        ))}
      </div></CardContent></Card>
  );
}

function FlavorsView({ flavors, setFlavors, toast }) {
  const [name, setName] = React.useState(''); const [cat, setCat] = React.useState('Klasyczne'); const [price, setPrice] = React.useState('');
  const th = (t) => <span style={{ fontWeight: 900, textTransform: 'uppercase', fontSize: 12, letterSpacing: '.05em', color: 'hsl(var(--muted-foreground))' }}>{t}</span>;
  const add = () => { setFlavors((x) => [...x, { id: Date.now(), name, color: CAT_COLOR[cat], cat, stock: 0, demand: 0, price: Number(price) || 0, b2b: false }]); toast({ title: 'Dodano smak', description: name + ' · ' + cat }); setName(''); setPrice(''); };
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
      <Card variant="strong" style={{ flex: '999 1 520px', minWidth: 0 }}><CardHeader style={{ paddingBottom: 12 }}><SectionTitle icon="IceCream" right={<Badge variant="secondary">{flavors.length} smaków</Badge>}>Katalog smaków</SectionTitle></CardHeader>
        <CardContent><div style={{ borderRadius: 12, border: '2px solid hsl(var(--border))', overflow: 'hidden' }}>
          <Table columns={[
            { key: 'n', label: th('Smak'), render: (r) => <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ width: 28, height: 28, borderRadius: 8, background: r.color }} /><b>{r.name}</b></div> },
            { key: 'c', label: th('Kategoria'), render: (r) => <Badge variant="outline" style={{ whiteSpace: 'nowrap' }}>{r.cat}</Badge> },
            { key: 'p', label: th('Cena / kuw.'), align: 'right', render: (r) => <span style={numS(15)}>{r.price} zł</span> },
            { key: 's', label: th('Stan'), align: 'right', render: (r) => <span style={numS(15)}>{r.stock}</span> },
            { key: 'b', label: th('B2B'), align: 'center', render: (r) => <Switch checked={r.b2b} onCheckedChange={(v) => setFlavors((x) => x.map((f) => f.id === r.id ? { ...f, b2b: v } : f))} /> },
          ]} rows={flavors} />
        </div></CardContent></Card>
      <Card variant="strong" style={{ flex: '1 1 280px', position: 'sticky', top: 16 }}><CardHeader style={{ paddingBottom: 12 }}><SectionTitle icon="Plus">Nowy smak</SectionTitle></CardHeader>
        <CardContent><div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="ldw-field"><Label caps>Nazwa</Label><Input placeholder="np. Malina z bazylią" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="ldw-field"><Label caps>Kategoria</Label><Select value={cat} onChange={(e) => setCat(e.target.value)} options={CATS} /></div>
          <div className="ldw-field"><Label caps>Cena B2B (zł / kuweta)</Label><Input type="number" placeholder="0" value={price} onChange={(e) => setPrice(e.target.value)} /></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, background: CAT_COLOR[cat] }}><Icon name="IceCream" size={20} color={LIGHT.includes(CAT_COLOR[cat]) ? '#000' : '#fff'} /><span style={{ fontWeight: 900, textTransform: 'uppercase', fontSize: 14, color: LIGHT.includes(CAT_COLOR[cat]) ? '#000' : '#fff' }}>{name || 'Podgląd kafelka'}</span></div>
          <Button variant="brand" size="lg" block disabled={!name.trim()} onClick={add}>Dodaj smak</Button>
        </div></CardContent></Card>
    </div>
  );
}

function HistoryView({ flavors }) {
  const [f, setF] = React.useState('');
  const col = (n) => (flavors.find((x) => x.name === n) || {}).color || '#eee';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ width: 240 }}><Select value={f} onChange={(e) => setF(e.target.value)} options={[{ value: '', label: 'Wszystkie smaki' }, ...flavors.map((x) => ({ value: x.name, label: x.name }))]} /></div>
        <span style={{ fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>Ostatnie 4 dni produkcyjne</span>
      </div>
      {HISTORY.map(([day, rows]) => { const list = rows.filter((r) => !f || r[0] === f); if (!list.length) return null; const sum = list.reduce((s, r) => s + r[1], 0); return (
        <Card key={day} variant="strong"><div style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}><span style={{ fontWeight: 900, textTransform: 'uppercase', fontSize: 14, letterSpacing: '.05em' }}>{day}</span><span style={numS(16)}>{sum} <span style={{ fontSize: 11, color: 'hsl(var(--muted-foreground))' }}>kuwet</span></span></div>
          {list.map((r, i) => <div key={r[4]} style={{ display: 'grid', gridTemplateColumns: '36px minmax(0,1fr) auto auto', gap: 12, alignItems: 'center', padding: '8px 0', borderTop: '1px solid hsl(var(--border))' }}>
            <span style={{ width: 32, height: 32, borderRadius: 8, background: col(r[0]), display: 'flex', alignItems: 'center', justifyContent: 'center', ...numS(13), color: LIGHT.includes(col(r[0])) ? '#000' : '#fff' }}>{r[1]}</span>
            <div style={{ minWidth: 0 }}><p style={{ fontWeight: 700, fontSize: 14 }}>{r[0]}</p><p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}><span style={{ fontFamily: 'ui-monospace, monospace' }}>{r[4]}</span> · {r[3]}</p></div>
            {r[2] === 'full' ? <Badge style={{ background: '#D1FAE5', color: '#065F46' }}>PEŁNA</Badge> : <Badge style={{ background: '#DBEAFE', color: '#1E40AF' }}>RESZTKA {r[5]} g</Badge>}
            <span style={{ fontSize: 13, color: 'hsl(var(--muted-foreground))', width: 72, textAlign: 'right' }}>{r[2] === 'full' ? (r[1] * 4).toLocaleString('pl-PL') + ' kg' : ''}</span>
          </div>)}
        </div></Card>); })}
    </div>
  );
}

function ProductionV2() {
  const [active, setActive] = React.useState('feed');
  const [flavors, setFlavors] = React.useState(FLAVORS);
  const [sel, setSel] = React.useState(null);
  const [cat, setCat] = React.useState(null);
  const [q, setQ] = React.useState('');
  const [batches, setBatches] = React.useState([{ id: 0, f: FLAVORS[0], qty: 6, type: 'full', weight: 24000, no: 'P-1205-01', time: '07:40' }]);
  const [toast, showToast] = useKitToast();
  const suggested = flavors.filter(low);
  const groups = [
    { group: 'Produkcja', items: [{ value: 'feed', label: 'Zasilenie', icon: 'Plus' }, { value: 'freezer', label: 'Mroźnia', icon: 'Snowflake' }] },
    { group: 'Katalog', items: [{ value: 'flavors', label: 'Smaki', icon: 'IceCream' }] },
    { group: 'Historia', items: [{ value: 'history', label: 'Historia partii', icon: 'History' }] },
  ];
  const cats = [...new Set(flavors.map((f) => f.cat))];
  const list = flavors.filter((f) => (!cat || f.cat === cat) && f.name.toLowerCase().includes(q.toLowerCase()));
  const save = (b) => {
    setBatches((x) => [...x, { id: Date.now(), f: b.f, qty: b.qty, type: b.type, weight: b.weight, no: 'P-1205-0' + (x.length + 1), time: '10:' + String(10 + x.length * 7).padStart(2, '0') }]);
    setFlavors((x) => x.map((f) => f.id === b.f.id ? { ...f, stock: f.stock + b.qty } : f));
    showToast({ title: 'Zarejestrowano ' + b.qty + ' szt. ' + (b.type === 'full' ? 'PEŁNA' : 'RESZTKA') + ' — ' + b.f.name, description: 'Waga netto: ' + b.weight + ' g · Zapisano w Mroźni Centralnej' });
    setSel(null);
  };
  const selF = sel && flavors.find((f) => f.id === sel);
  const th = (t) => <span style={{ fontWeight: 900, textTransform: 'uppercase', fontSize: 12, letterSpacing: '.05em', color: 'hsl(var(--muted-foreground))' }}>{t}</span>;
  const label = groups.flatMap((g) => g.items).find((i) => i.value === active).label;
  return (
    <SidebarShell role="PRODUKCJA" userName="Piotr Zieliński" groups={groups} active={active} onNav={setActive}>
      {active === 'feed' && <>
        <PageHero title="Zasilenie" description={'sobota, 5 grudnia · ' + batches.reduce((s, b) => s + b.qty, 0) + ' kuwet wyprodukowano dziś · ' + suggested.length + ' smaki poniżej zamówień'} />
        {suggested.length > 0 && <Card style={{ border: '2px solid #000' }}><div style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: '.05em' }}><Icon name="Sparkles" size={18} />Do produkcji</span>
          {suggested.map((f) => <button key={f.id} type="button" onClick={() => setSel(f.id)} style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 10, border: '2px solid hsl(var(--border))', background: '#fff', fontSize: 14 }}>
            <span style={{ width: 14, height: 14, borderRadius: 9999, background: f.color, border: '1px solid hsl(var(--border))' }} /><b>{f.name}</b><span style={{ color: 'hsl(var(--brand-red))', fontWeight: 700 }}>brakuje {f.demand - f.stock}</span></button>)}
        </div></Card>}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 360px', gap: 24, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Input size="xl" icon="Search" placeholder="Znajdź smak..." value={q} onChange={(e) => setQ(e.target.value)} />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Button size="sm" variant={cat === null ? 'default' : 'outline'} onClick={() => setCat(null)}>Wszystkie</Button>
              {cats.map((c) => <Button key={c} size="sm" variant={cat === c ? 'default' : 'outline'} onClick={() => setCat(c)}>{c}</Button>)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12 }}>{list.map((f) => <Tile key={f.id} f={f} selected={sel === f.id} onClick={() => setSel(f.id)} />)}</div>
          </div>
          <div style={{ position: 'sticky', top: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {selF ? <RegisterPanel key={selF.id} f={selF} onClose={() => setSel(null)} onSave={save} />
              : <div style={{ borderRadius: 12, border: '2px dashed hsl(var(--border))', padding: 24, textAlign: 'center', color: 'hsl(var(--muted-foreground))', fontSize: 14 }}><Icon name="MousePointerClick" size={28} /><p style={{ marginTop: 8 }}>Wybierz smak, aby zarejestrować partię.</p></div>}
            <TodayList batches={batches} />
          </div>
        </div>
      </>}
      {active === 'freezer' && <><PageHero title="Mroźnia" description="Stan mroźni centralnej względem zamówień B2B i POS." />
        <Card variant="strong"><CardContent style={{ paddingTop: 24 }}><div style={{ borderRadius: 12, border: '2px solid hsl(var(--border))', overflow: 'hidden' }}>
          <Table columns={[
            { key: 'name', label: th('Smak'), render: (r) => <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ width: 28, height: 28, borderRadius: 8, background: r.color }} /><b>{r.name}</b><Badge variant="outline">{r.cat}</Badge></div> },
            { key: 'stock', label: th('Stan'), align: 'center', render: (r) => <span style={numS(18)}>{r.stock}</span> },
            { key: 'demand', label: th('Zamówione'), align: 'center', render: (r) => <span style={numS(18)}>{r.demand}</span> },
            { key: 'gap', label: th('Bilans'), align: 'center', render: (r) => <span style={{ ...numS(18), color: low(r) ? 'hsl(var(--brand-red))' : '#059669' }}>{r.stock - r.demand > 0 ? '+' : ''}{r.stock - r.demand}</span> },
            { key: 'act', label: '', align: 'right', render: (r) => low(r) ? <Button size="sm" variant="outline" icon="Plus" onClick={() => { setActive('feed'); setSel(r.id); }}>Produkuj</Button> : null },
          ]} rows={flavors} />
        </div></CardContent></Card></>}
      {active === 'flavors' && <><PageHero title="Smaki" description="Katalog smaków, ceny B2B i widoczność w katalogu dla klientów." /><FlavorsView flavors={flavors} setFlavors={setFlavors} toast={showToast} /></>}
      {active === 'history' && <><PageHero title="Historia partii" description="Wszystkie zarejestrowane partie, dzień po dniu." /><HistoryView flavors={flavors} /></>}
      {toast}
    </SidebarShell>
  );
}
window.ProductionV2 = ProductionV2;
})();
