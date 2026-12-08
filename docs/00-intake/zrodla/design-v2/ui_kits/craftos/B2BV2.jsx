(() => {
const { Button, Icon, Badge, Input, Textarea, StatusBadge } = window.LodowatoDesignSystem_3fea07;

const PRODUCTS = [
  { id: 'a', name: 'Śmietanka', cat: 'Klasyczne', color: '#FEF3C7', price: 95, avail: 14 },
  { id: 'b', name: 'Pistacja sycylijska', cat: 'Orzechowe', color: '#D1FAE5', price: 140, avail: 6, ripening: true },
  { id: 'c', name: 'Truskawka', cat: 'Owocowe', color: '#FECACA', price: 98, avail: 9 },
  { id: 'd', name: 'Czekolada belgijska', cat: 'Czekoladowe', color: '#92400E', price: 110, avail: 0 },
  { id: 'e', name: 'Mango sorbet', cat: 'Sorbety', color: '#6EE7B7', price: 92, avail: 11 },
  { id: 'f', name: 'Słony karmel', cat: 'Premium', color: '#C4B5FD', price: 125, avail: 4 },
  { id: 'g', name: 'Dyniowe', cat: 'Sezonowe', color: '#FDE68A', price: 105, avail: 3 },
  { id: 'h', name: 'Wanilia Bourbon', cat: 'Klasyczne', color: '#FEF3C7', price: 99, avail: 12 },
];
const LAST = { id: '9C2E', items: { a: 4, c: 2 } };
const LIGHT = ['#FEF3C7', '#FECACA', '#FDE68A', '#D1FAE5', '#6EE7B7', '#C4B5FD'];
const FLOW = ['submitted', 'accepted', 'ready_for_dispatch', 'in_route', 'delivered'];
const FLOW_L = ['Złożone', 'Przyjęte', 'Spakowane', 'W drodze', 'Dostarczone'];
const DAYS = [['pon', '7 gru'], ['wt', '8 gru'], ['śr', '9 gru'], ['czw', '10 gru'], ['pt', '11 gru']];
const box = { background: '#fff', borderRadius: 16, border: '2px solid hsl(var(--border))' };
const zl = (n) => n.toLocaleString('pl-PL') + ' zł';

function Swatch({ p, size }) {
  const light = LIGHT.includes(p.color);
  return <span style={{ width: size, height: size, borderRadius: 14, background: p.color, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="IceCream" size={size * 0.45} color={light ? '#000' : '#fff'} /></span>;
}

function QtyControl({ p, q, set }) {
  if (p.avail <= 0) return <Badge variant="destructive">Brak</Badge>;
  if (!q) return <Button variant="brand" style={{ height: 48, padding: '0 16px' }} icon="Plus" onClick={() => set(1)}>Dodaj</Button>;
  return <BigStepper value={q} min={0} max={p.avail} size={48} onChange={set} />;
}

function ProductRow({ p, q, set }) {
  return (
    <div style={{ ...box, borderColor: q ? '#000' : 'hsl(var(--border))', padding: 12, display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0, opacity: p.avail ? 1 : .55 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
      <Swatch p={p} size={56} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontWeight: 700, fontSize: 16, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</p>
        <p style={{ fontSize: 13, color: 'hsl(var(--muted-foreground))' }}><b style={{ color: '#000', fontWeight: 900 }}>{p.price} zł</b> / kuweta</p>
        <div style={{ display: 'flex', gap: 4, marginTop: 4, flexWrap: 'wrap' }}>
          {p.avail > 0 && <span style={{ fontSize: 11, fontWeight: 700, color: p.avail <= 4 ? 'var(--status-amber-700)' : '#059669' }}>{p.avail <= 4 ? 'Zostało ' + p.avail : 'Dostępne ' + p.avail}</span>}
          {p.ripening && <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--status-amber-700)', display: 'flex', alignItems: 'center', gap: 2 }}>· <Icon name="Clock" size={11} />dojrzewa</span>}
        </div>
      </div>
      {p.avail <= 0 ? <Badge variant="destructive">Brak</Badge> : !q && <Button variant="brand" size="icon" style={{ width: 48, height: 48, flexShrink: 0, borderRadius: 14 }} aria-label="Dodaj" onClick={() => set(1)} icon={<Icon name="Plus" size={24} />} />}
    </div>
    {q > 0 && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 12, borderTop: '1px solid hsl(var(--border))' }}>
      <span style={{ fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>Razem <b style={{ color: '#000', fontWeight: 900 }}>{zl(q * p.price)}</b></span>
      <BigStepper value={q} min={0} max={p.avail} size={48} onChange={set} />
    </div>}
    </div>
  );
}

function ProductCard({ p, q, set }) {
  return (
    <div style={{ ...box, borderColor: q ? '#000' : 'hsl(var(--border))', overflow: 'hidden', display: 'flex', flexDirection: 'column', opacity: p.avail ? 1 : .55 }}>
      <div style={{ height: 96, background: p.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="IceCream" size={40} color={LIGHT.includes(p.color) ? '#000' : '#fff'} /></div>
      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
        <div><p style={{ fontWeight: 700, fontSize: 16 }}>{p.name}</p><p style={{ fontSize: 13, color: 'hsl(var(--muted-foreground))' }}><b style={{ color: '#000', fontWeight: 900, fontSize: 18 }}>{p.price} zł</b> / kuweta · {p.avail ? 'dostępne ' + p.avail : 'brak'}</p></div>
        <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'center' }}><QtyControl p={p} q={q} set={set} /></div>
      </div>
    </div>
  );
}

function Catalog({ tablet, cart, setQ, reorder }) {
  const [q, setQuery] = React.useState(''); const [cat, setCat] = React.useState(null);
  const cats = [...new Set(PRODUCTS.map((p) => p.cat))];
  const list = PRODUCTS.filter((p) => (!cat || p.cat === cat) && p.name.toLowerCase().includes(q.toLowerCase()));
  const chip = (v, l) => <button key={l} type="button" onClick={() => setCat(v)} style={{ all: 'unset', cursor: 'pointer', flexShrink: 0, height: 44, padding: '0 16px', borderRadius: 9999, display: 'flex', alignItems: 'center', fontSize: 14, fontWeight: 700, background: cat === v ? '#000' : '#fff', color: cat === v ? '#fff' : '#000', border: '2px solid ' + (cat === v ? '#000' : 'hsl(var(--border))') }}>{l}</button>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
      <button type="button" onClick={reorder} style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, background: 'hsl(var(--brand-peach))' }}>
        <span style={{ width: 44, height: 44, borderRadius: 12, background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="RotateCw" size={22} color="#fff" /></span>
        <span style={{ flex: 1 }}><span style={{ display: 'block', fontWeight: 900, textTransform: 'uppercase', fontSize: 14 }}>Zamów ponownie</span><span style={{ display: 'block', fontSize: 13, color: 'hsl(var(--brand-black) / .7)' }}>#{LAST.id} · Śmietanka ×4, Truskawka ×2</span></span>
        <Icon name="Plus" size={22} />
      </button>
      <Input size="lg" icon="Search" placeholder="Szukaj smaku..." value={q} onChange={(e) => setQuery(e.target.value)} />
      <div className="ldw-noscroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none', margin: tablet ? 0 : '0 -16px', padding: tablet ? 0 : '0 16px', flexWrap: tablet ? 'wrap' : 'nowrap' }}>{chip(null, 'Wszystkie')}{cats.map((c) => chip(c, c))}</div>
      <div style={{ display: 'grid', gridTemplateColumns: tablet ? 'repeat(auto-fill, minmax(200px, 1fr))' : 'minmax(0, 1fr)', gap: 10 }}>
        {list.map((p) => tablet ? <ProductCard key={p.id} p={p} q={cart[p.id] || 0} set={(n) => setQ(p.id, n)} /> : <ProductRow key={p.id} p={p} q={cart[p.id] || 0} set={(n) => setQ(p.id, n)} />)}
      </div>
    </div>
  );
}

function CartBody({ cart, setQ, day, setDay, onPlace, compact }) {
  const lines = PRODUCTS.filter((p) => cart[p.id]);
  const total = lines.reduce((s, p) => s + p.price * cart[p.id], 0);
  const count = lines.reduce((s, p) => s + cart[p.id], 0);
  if (!lines.length) return <div style={{ textAlign: 'center', padding: '40px 8px', color: 'hsl(var(--muted-foreground))' }}><Icon name="ShoppingCart" size={36} /><p style={{ marginTop: 8, fontSize: 14 }}>Koszyk jest pusty. Dodaj smaki z katalogu.</p></div>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {lines.map((p) => <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Swatch p={p} size={compact ? 40 : 48} />
          <div style={{ flex: 1, minWidth: 0 }}><p style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</p><p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>{zl(p.price * cart[p.id])}</p></div>
          <BigStepper value={cart[p.id]} max={p.avail} size={44} onChange={(n) => setQ(p.id, n)} /></div>)}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><span style={mCap}>Dzień dostawy</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>{DAYS.map(([d, dt], i) => <button key={d} type="button" onClick={() => setDay(i)} style={{ all: 'unset', cursor: 'pointer', minHeight: 56, borderRadius: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: day === i ? '#000' : '#fff', color: day === i ? '#fff' : '#000', border: '2px solid ' + (day === i ? '#000' : 'hsl(var(--border))') }}><span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>{d}</span><span style={{ fontSize: 13, fontWeight: 900 }}>{dt.split(' ')[0]}</span></button>)}</div></div>
      <Textarea rows={2} placeholder="Uwagi do zamówienia..." style={{ borderRadius: 12, resize: 'none' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><span style={mCap}>{count} kuwet</span><span style={{ fontSize: 24, fontWeight: 900 }}>{zl(total)}</span></div>
      <Button variant="brand" size="lg" block style={{ height: 56, fontSize: 16 }} onClick={onPlace}>Złóż zamówienie</Button>
    </div>
  );
}

function Orders({ orders, tablet, reorder }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <p style={mH(22)}>Zamówienia</p>
      <div style={{ display: 'grid', gridTemplateColumns: tablet ? 'repeat(2, 1fr)' : '1fr', gap: 12 }}>
        {orders.map((o) => { const idx = FLOW.indexOf(o.status); return (
          <div key={o.id} style={{ ...box, padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}><div><p style={{ fontWeight: 900, fontSize: 18 }}>#{o.id}</p><p style={{ fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>Dostawa {o.day} · {o.count} kuwet</p></div><span style={{ fontWeight: 900, fontSize: 18 }}>{zl(o.total)}</span></div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center' }}>{FLOW.map((f, i) => <React.Fragment key={f}>
                <span style={{ width: 20, height: 20, borderRadius: 9999, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: i <= idx ? '#000' : 'hsl(var(--border))' }}>{i <= idx && <Icon name="Check" size={12} color="#fff" strokeWidth={3} />}</span>
                {i < FLOW.length - 1 && <span style={{ flex: 1, height: 3, background: i < idx ? '#000' : 'hsl(var(--border))' }} />}</React.Fragment>)}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, alignItems: 'center' }}><StatusBadge status={o.status} showIcon /><span style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>{FLOW_L[Math.min(idx + 1, 4)] !== FLOW_L[idx] ? 'Dalej: ' + FLOW_L[idx + 1] : ''}</span></div>
            </div>
            {o.status === 'delivered' && <Button variant="outline" size="lg" block style={{ height: 48 }} icon="RotateCw" onClick={reorder}>Zamów ponownie</Button>}
          </div>); })}
      </div>
    </div>
  );
}

function B2BV2({ device }) {
  const tablet = device === 'tablet';
  const [tab, setTab] = React.useState('catalog');
  const [cart, setCart] = React.useState({ b: 2 });
  const [day, setDay] = React.useState(0);
  const [orders, setOrders] = React.useState([
    { id: 'A3F1', status: 'in_route', day: 'dziś', count: 8, total: 760 },
    { id: '9C2E', status: 'delivered', day: '28 lis', count: 6, total: 576 },
  ]);
  const [toast, setToast] = useMToast();
  const setQ = (id, n) => setCart((c) => { const x = { ...c }; if (n > 0) x[id] = n; else delete x[id]; return x; });
  const count = Object.values(cart).reduce((s, n) => s + n, 0);
  const total = PRODUCTS.reduce((s, p) => s + (cart[p.id] || 0) * p.price, 0);
  const reorder = () => { setCart((c) => { const x = { ...c }; Object.entries(LAST.items).forEach(([k, v]) => { x[k] = (x[k] || 0) + v; }); return x; }); setToast({ title: 'Dodano do koszyka', description: 'Pozycje z zamówienia #' + LAST.id }); if (!tablet) setTab('catalog'); };
  const place = () => { setOrders((o) => [{ id: Math.random().toString(16).slice(2, 6).toUpperCase(), status: 'submitted', day: DAYS[day][1], count, total }, ...o]); setCart({}); setTab('orders'); setToast({ title: 'Zamówienie złożone', description: 'Potwierdzimy je w ciągu godziny.' }); };
  const items = [{ value: 'catalog', label: 'Katalog', icon: 'ShoppingBag' }, ...(tablet ? [] : [{ value: 'cart', label: 'Koszyk', icon: 'ShoppingCart', badge: count }]), { value: 'orders', label: 'Zamówienia', icon: 'ClipboardList' }];
  const cartBar = !tablet && tab === 'catalog' && count > 0 ? (
    <button type="button" onClick={() => setTab('cart')} style={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', width: '100%', height: 56, borderRadius: 14, background: '#000', color: '#fff', display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px' }}>
      <span style={{ minWidth: 28, height: 28, borderRadius: 9999, background: 'hsl(var(--brand-peach))', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 14 }}>{count}</span>
      <span style={{ flex: 1, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', fontSize: 14 }}>Przejdź do koszyka</span><span style={{ fontWeight: 900 }}>{zl(total)}</span></button>) : null;
  const body = tab === 'orders' ? <Orders orders={orders} tablet={tablet} reorder={reorder} />
    : tab === 'cart' ? <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}><p style={mH(22)}>Koszyk</p><CartBody cart={cart} setQ={setQ} day={day} setDay={setDay} onPlace={place} /></div>
    : tablet ? <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 340px', gap: 24, alignItems: 'start' }}>
        <Catalog tablet cart={cart} setQ={setQ} reorder={reorder} />
        <div style={{ ...box, padding: 18, position: 'sticky', top: 0, display: 'flex', flexDirection: 'column', gap: 14 }}><p style={{ ...mH(18), display: 'flex', alignItems: 'center', gap: 8 }}><Icon name="ShoppingCart" size={20} />Koszyk</p><CartBody compact cart={cart} setQ={setQ} day={day} setDay={setDay} onPlace={place} /></div>
      </div>
    : <Catalog cart={cart} setQ={setQ} reorder={reorder} />;
  return (
    <MobileApp device={device} place="Lodziarnia Molo" items={items} value={tab} onChange={setTab} bottom={cartBar} overlay={<MToast toast={toast} onClose={() => setToast(null)} />}>
      {body}
    </MobileApp>
  );
}
window.B2BV2 = B2BV2;
})();
