(() => {
const { PageHero, Tabs, Input, Button, Card, Badge, Popover, Tooltip, Sheet, StatusBadge, Icon } = window.LodowatoDesignSystem_3fea07;

const PRODUCTS = [
  { id: 'a', name: 'Śmietanka', category: 'Klasyczne', color: '#FEF3C7', price: 95, avail: 14 },
  { id: 'b', name: 'Pistacja sycylijska', category: 'Orzechowe', color: '#D1FAE5', price: 140, avail: 6, ripening: true },
  { id: 'c', name: 'Truskawka', category: 'Owocowe', color: '#FECACA', price: 98, avail: 9 },
  { id: 'd', name: 'Czekolada belgijska', category: 'Czekoladowe', color: '#92400E', price: 110, avail: 0 },
  { id: 'e', name: 'Mango sorbet', category: 'Sorbety', color: '#6EE7B7', price: 92, avail: 11 },
  { id: 'f', name: 'Słony karmel', category: 'Premium', color: '#C4B5FD', price: 125, avail: 4 },
  { id: 'g', name: 'Dyniowe', category: 'Sezonowe', color: '#FDE68A', price: 105, avail: 3 },
  { id: 'h', name: 'Wanilia Bourbon', category: 'Klasyczne', color: '#FEF3C7', price: 99, avail: 12 },
];

function QtyPicker({ product, onConfirm }) {
  const [q, setQ] = React.useState(1);
  const round = { width: 48, height: 48, borderRadius: 9999 };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <p style={{ fontWeight: 700, textAlign: 'center', fontSize: 16 }}>Wybierz ilość</p>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <Button variant="outline" size="icon" style={round} disabled={q <= 1} onClick={() => setQ(q - 1)} icon={<Icon name="Minus" size={20} />} />
        <span style={{ fontSize: 30, fontWeight: 900, width: 48, textAlign: 'center' }}>{q}</span>
        <Button variant="outline" size="icon" style={round} disabled={q >= product.avail} onClick={() => setQ(q + 1)} icon={<Icon name="Plus" size={20} />} />
      </div>
      <p style={{ textAlign: 'center', fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>Dostępne: {product.avail} kuwet</p>
      <p style={{ textAlign: 'center', fontSize: 14, color: 'hsl(var(--muted-foreground))' }}>Suma: <b style={{ color: '#000' }}>{q * product.price} zł</b></p>
      <Button variant="brand" block onClick={() => onConfirm(q)}>Potwierdź</Button>
    </div>
  );
}

function ProductCard({ p, onAdd }) {
  const out = p.avail <= 0;
  return (
    <Card variant="strong" style={{ overflow: 'hidden', opacity: out ? .6 : 1 }}>
      <div style={{ height: 128, display: 'flex', alignItems: 'center', justifyContent: 'center', background: p.color }}>
        <div style={{ width: 80, height: 80, background: 'rgb(255 255 255 / .3)', borderRadius: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36 }}>🍦</div>
      </div>
      <div style={{ padding: 16 }}>
        <h3 style={{ fontWeight: 700, fontSize: 18, letterSpacing: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
          <Badge variant="secondary">{p.category}</Badge>
          {out ? <Badge variant="destructive">Brak</Badge> : <Badge style={{ background: 'var(--status-emerald)', color: '#fff' }}>{p.avail} szt</Badge>}
          {p.ripening && !out && <Tooltip content={<span style={{ fontSize: 12 }}>Część partii jest świeża (&lt;18h od produkcji). Możesz zamówić — dostawa wymaga świadomej akceptacji.</span>}>
            <Badge icon="Clock" style={{ background: 'var(--status-amber-100)', color: 'var(--status-amber-800)', borderColor: 'var(--status-amber-300)', fontSize: 10 }}>DOJRZEWA</Badge></Tooltip>}
        </div>
        <p style={{ fontSize: 20, fontWeight: 900, marginTop: 8 }}>{p.price} zł <span style={{ fontSize: 12, fontWeight: 400, color: 'hsl(var(--muted-foreground))' }}>/ kuweta</span></p>
        <div style={{ marginTop: 12 }}>
          {out ? <Button variant="brand" size="sm" block disabled icon="ShoppingCart">Dodaj do zamówienia</Button> :
          <Popover width={256} trigger={<Button variant="brand" size="sm" block icon="ShoppingCart">Dodaj do zamówienia</Button>}>
            {(close) => <QtyPicker product={p} onConfirm={(q) => { onAdd(p, q); close(); }} />}
          </Popover>}
        </div>
      </div>
    </Card>
  );
}

function Catalog({ onAdd }) {
  const [q, setQ] = React.useState('');
  const [cat, setCat] = React.useState(null);
  const cats = [...new Set(PRODUCTS.map((p) => p.category))].sort();
  const list = PRODUCTS.filter((p) => (!cat || p.category === cat) && p.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Input icon="Search" placeholder="Szukaj smaku..." value={q} onChange={(e) => setQ(e.target.value)} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <Button size="sm" variant={cat === null ? 'default' : 'outline'} style={{ fontSize: 12 }} onClick={() => setCat(null)}>Wszystkie</Button>
        {cats.map((c) => <Button key={c} size="sm" variant={cat === c ? 'default' : 'outline'} style={{ fontSize: 12 }} onClick={() => setCat(c)}>{c}</Button>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
        {list.map((p) => <ProductCard key={p.id} p={p} onAdd={onAdd} />)}
      </div>
      {list.length === 0 && <p style={{ textAlign: 'center', color: 'hsl(var(--muted-foreground))', padding: '32px 0' }}>Nie znaleziono smaków</p>}
    </div>
  );
}

function Orders({ extra }) {
  const rows = [...extra, { id: 'A3F1', date: '03.12.2026', status: 'in_route', total: 760 }, { id: '9C2E', date: '28.11.2026', status: 'delivered', total: 1240 }, { id: '71BD', date: '21.11.2026', status: 'partial', total: 480 }];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {rows.map((o) => (
        <Card key={o.id} variant="strong"><div style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div><p style={{ fontWeight: 900, fontSize: 16 }}>#{o.id}</p><p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>{o.date}</p></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><StatusBadge status={o.status} showIcon /><span style={{ fontWeight: 900, fontSize: 18 }}>{o.total} zł</span></div>
        </div></Card>
      ))}
    </div>
  );
}

function B2BDashboard({ onLogout }) {
  const [tab, setTab] = React.useState('catalog');
  const [cart, setCart] = React.useState([]);
  const [open, setOpen] = React.useState(false);
  const [placed, setPlaced] = React.useState([]);
  const add = (p, q) => setCart((c) => { const ex = c.find((x) => x.id === p.id); return ex ? c.map((x) => x.id === p.id ? { ...x, q: x.q + q } : x) : [...c, { id: p.id, name: p.name, price: p.price, q }]; });
  const count = cart.reduce((s, i) => s + i.q, 0);
  const total = cart.reduce((s, i) => s + i.q * i.price, 0);
  const place = () => { setPlaced((p) => [{ id: Math.random().toString(16).slice(2, 6).toUpperCase(), date: '05.12.2026', status: 'submitted', total }, ...p]); setCart([]); setOpen(false); setTab('orders'); };
  return (
    <DashboardLayout role="KLIENT B2B" userName="Lodziarnia Molo" onLogout={onLogout}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <PageHero title="Panel B2B" description="Przeglądaj katalog dostępnych smaków, składaj zamówienia hurtowe i śledź status dostaw.">
          <Button variant="brand" icon="ShoppingCart" onClick={() => setOpen(true)}>Koszyk{count > 0 ? ' (' + count + ')' : ''}</Button>
        </PageHero>
        <Tabs fullWidth value={tab} onValueChange={setTab} tabs={[{ value: 'catalog', label: 'Katalog', icon: 'ShoppingBag' }, { value: 'orders', label: 'Zamówienia', icon: 'ClipboardList' }]}>
          {(t) => t === 'catalog' ? <Catalog onAdd={add} /> : <Orders extra={placed} />}
        </Tabs>
      </div>
      <Sheet open={open} onOpenChange={setOpen} title="Koszyk" description={count ? count + ' kuwet' : 'Koszyk jest pusty'}
        footer={<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, fontSize: 18 }}><span>Suma</span><span>{total} zł</span></div>
          <Button variant="brand" size="lg" block disabled={!count} onClick={place}>Złóż zamówienie</Button></div>}>
        {cart.map((i) => <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, borderBottom: '1px solid hsl(var(--border))', paddingBottom: 8 }}><span><b>{i.name}</b> × {i.q}</span><span style={{ fontWeight: 700 }}>{i.q * i.price} zł</span></div>)}
      </Sheet>
    </DashboardLayout>
  );
}
window.B2BDashboard = B2BDashboard;

})();
