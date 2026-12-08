(() => {
const { Button, Icon, Badge, Progress, Input, PinPad } = window.LodowatoDesignSystem_3fea07;

const STOCK = [
  { id: 1, name: 'Śmietanka', color: '#FEF3C7', top: 2450, bottom: 3100, units: 4 },
  { id: 2, name: 'Pistacja', color: '#D1FAE5', top: 1800, bottom: 0, units: 1 },
  { id: 3, name: 'Truskawka', color: '#FECACA', top: 2100, bottom: 2900, units: 3 },
  { id: 4, name: 'Czekolada', color: '#92400E', top: 900, bottom: 0, units: 1 },
  { id: 5, name: 'Mango sorbet', color: '#6EE7B7', top: 2600, bottom: 1500, units: 2 },
  { id: 6, name: 'Słony karmel', color: '#FCD34D', top: 1200, bottom: 2000, units: 2 },
];
const DELIVERIES = [
  { id: 'd1', from: 'Mroźnia Centralna · Auto 1', eta: 'dziś 12:20', items: [['Pistacja', '#D1FAE5', 3], ['Czekolada', '#92400E', 2], ['Śmietanka', '#FEF3C7', 2]] },
  { id: 'd2', from: 'Mroźnia Centralna · Auto 1', eta: 'jutro 09:00', items: [['Mango sorbet', '#6EE7B7', 2]] },
];
const isLow = (s) => s.units <= 1;
const box = { background: '#fff', borderRadius: 16, border: '2px solid hsl(var(--border))' };

function TaskRow({ icon, title, sub, done, hl, onClick }) {
  return (
    <button type="button" onClick={onClick} style={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', width: '100%', minHeight: 76, display: 'flex', alignItems: 'center', gap: 14, padding: 14, borderRadius: 16, border: '2px solid ' + (done ? 'hsl(var(--border))' : hl ? '#000' : 'hsl(var(--brand-black) / .1)'), background: done ? 'hsl(var(--muted))' : hl ? 'hsl(var(--brand-peach) / .2)' : '#fff' }}>
      <span style={{ width: 48, height: 48, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: done ? '#DCFCE7' : hl ? '#000' : 'hsl(var(--brand-peach))' }}><Icon name={done ? 'Check' : icon} size={24} color={done ? '#16A34A' : hl ? '#fff' : '#000'} /></span>
      <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontSize: 16, fontWeight: 900, textTransform: 'uppercase', color: done ? 'hsl(var(--muted-foreground))' : '#000' }}>{title}</span><span style={{ display: 'block', fontSize: 13, color: 'hsl(var(--muted-foreground))', marginTop: 2 }}>{sub}</span></span>
      {!done && <Icon name="ChevronRight" size={22} />}
    </button>
  );
}

function Containers({ tablet }) {
  const tile = (l, v, i, hl) => <div style={{ ...box, borderWidth: 1, padding: 12, background: hl ? 'hsl(var(--brand-peach) / .3)' : '#fff' }}><div style={{ display: 'flex', alignItems: 'center', gap: 6, ...mCap, fontSize: 10 }}><Icon name={i} size={14} />{l}</div><div style={{ fontSize: 24, fontWeight: 900 }}>{v}</div></div>;
  const bar = (l, o, c) => <div style={{ flex: 1 }}><div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span style={mCap}>{l}</span><span style={{ fontWeight: 900, fontSize: 14 }}>{o}/{c}</span></div><Progress value={o / c * 100} height={8} /></div>;
  return (
    <div style={{ ...box, padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <span style={{ ...mH(14), display: 'flex', alignItems: 'center', gap: 8, letterSpacing: '.05em' }}><Icon name="Package" size={18} />Kuwety</span>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>{tile('Pełne', 12, 'Snowflake')}{tile('Resztki', 5, 'Layers')}{tile('Puste', 7, 'Box', true)}</div>
      <div style={{ display: 'flex', gap: 16 }}>{bar('Witryna', 10, 12)}{bar('Szafa', 7, 16)}</div>
    </div>
  );
}

function StartView({ tablet, invDone, delivPending, go }) {
  const tasks = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <span style={mCap}>Dziś do zrobienia</span>
      <TaskRow icon="ClipboardCheck" title="Inwentaryzacja" sub={invDone ? 'Zrobione o 09:12' : 'Poranna — jeszcze nie zrobiona'} hl={!invDone} done={invDone} onClick={() => go('inv')} />
      <TaskRow icon="PackageCheck" title="Dostawy" sub={delivPending ? delivPending + ' do potwierdzenia' : 'Wszystko przyjęte'} hl={delivPending > 0} done={!delivPending} onClick={() => go('deliv')} />
      <TaskRow icon="AlertTriangle" title="Braki" sub="2 smaki z niskim stanem" onClick={() => go('stock')} />
    </div>
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div><p style={mH(tablet ? 28 : 24)}>Dzień dobry, Anna</p><p style={{ fontSize: 14, color: 'hsl(var(--muted-foreground))', fontWeight: 500 }}>sobota, 5 grudnia · POS Rynek Sopot</p></div>
      {tablet ? <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20, alignItems: 'start' }}>{tasks}<div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><span style={mCap}>Stan punktu</span><Containers tablet /></div></div>
        : <>{tasks}<Containers /></>}
    </div>
  );
}

function StockView({ tablet }) {
  const [q, setQ] = React.useState('');
  const list = STOCK.filter((s) => s.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.units - b.units);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <p style={mH(22)}>Stan punktu</p>
      <Input size="lg" icon="Search" placeholder="Szukaj smaku..." value={q} onChange={(e) => setQ(e.target.value)} />
      <div style={{ display: 'grid', gridTemplateColumns: tablet ? 'repeat(2, 1fr)' : '1fr', gap: 10 }}>
        {list.map((s) => (
          <div key={s.id} style={{ ...box, borderColor: isLow(s) ? 'hsl(var(--brand-red) / .4)' : 'hsl(var(--border))', padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ width: 44, height: 44, borderRadius: 12, background: s.color, flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}><p style={{ fontWeight: 700, fontSize: 16 }}>{s.name}</p><p style={{ fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>Witryna {((s.top + s.bottom) / 1000).toFixed(1).replace('.', ',')} kg</p></div>
            <div style={{ textAlign: 'right' }}><p style={{ fontSize: 24, fontWeight: 900, color: isLow(s) ? 'hsl(var(--brand-red))' : '#000' }}>{s.units}</p><p style={{ ...mCap, fontSize: 10 }}>w szafie</p></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function InvField({ label, value, onChange, unit }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><span style={mCap}>{label}</span>
      <div style={{ position: 'relative' }}><input inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, ''))} className="ldw-input ldw-input--xl" style={{ height: 64, fontSize: 28, fontWeight: 900, textAlign: 'center', paddingRight: 40 }} />
        <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', fontWeight: 700, color: 'hsl(var(--muted-foreground))' }}>{unit}</span></div>
    </label>
  );
}

function InventoryView({ tablet, step, setStep, vals, setVals, done, onFinish }) {
  if (done) return <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, paddingTop: 60, textAlign: 'center' }}>
    <span style={{ width: 88, height: 88, borderRadius: 9999, background: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="Check" size={44} color="#16A34A" strokeWidth={2.5} /></span>
    <p style={mH(22)}>Inwentaryzacja zapisana</p><p style={{ fontSize: 14, color: 'hsl(var(--muted-foreground))' }}>Stan punktu został zaktualizowany o 09:12.</p></div>;
  const s = STOCK[step]; const v = vals[s.id];
  const set = (k, x) => setVals({ ...vals, [s.id]: { ...v, [k]: x } });
  const form = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}><span style={{ width: 56, height: 56, borderRadius: 16, background: s.color }} /><div><p style={mCap}>Smak {step + 1} z {STOCK.length}</p><p style={mH(24)}>{s.name}</p></div></div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}><InvField label="Witryna góra" unit="g" value={v.top} onChange={(x) => set('top', x)} /><InvField label="Witryna dół" unit="g" value={v.bottom} onChange={(x) => set('bottom', x)} /></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><span style={mCap}>Szafa (kuwety)</span><div style={{ ...box, padding: 10, display: 'flex', justifyContent: 'center' }}><BigStepper value={v.units} onChange={(x) => set('units', x)} size={64} /></div></div>
    </div>
  );
  if (!tablet) return <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
    <div style={{ display: 'flex', gap: 4 }}>{STOCK.map((x, i) => <span key={x.id} style={{ flex: 1, height: 6, borderRadius: 9999, background: i <= step ? '#000' : 'hsl(var(--border))' }} />)}</div>
    {form}</div>;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 24, alignItems: 'start' }}>
      <div style={{ ...box, padding: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {STOCK.map((x, i) => <button key={x.id} type="button" onClick={() => setStep(i)} style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, minHeight: 56, padding: '0 12px', borderRadius: 12, background: i === step ? '#000' : 'transparent', color: i === step ? '#fff' : '#000' }}>
          <span style={{ width: 24, height: 24, borderRadius: 8, background: x.color, flexShrink: 0 }} /><span style={{ flex: 1, fontWeight: 700 }}>{x.name}</span>{i < step && <Icon name="Check" size={18} color={i === step ? '#fff' : '#16A34A'} />}</button>)}
      </div>
      <div style={{ ...box, padding: 24 }}>{form}</div>
    </div>
  );
}

function DeliveriesView({ tablet, received, onConfirm }) {
  const [qty, setQty] = React.useState(() => Object.fromEntries(DELIVERIES.map((d) => [d.id, d.items.map((i) => i[2])])));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <p style={mH(22)}>Dostawy</p>
      <div style={{ display: 'grid', gridTemplateColumns: tablet ? 'repeat(2, 1fr)' : '1fr', gap: 14, alignItems: 'start' }}>
        {DELIVERIES.map((d) => { const done = received[d.id]; const today = d.eta.startsWith('dziś'); return (
          <div key={d.id} style={{ ...box, borderColor: !done && today ? '#000' : 'hsl(var(--border))', padding: 16, display: 'flex', flexDirection: 'column', gap: 14, opacity: done ? .7 : 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}><div><p style={{ fontWeight: 900, fontSize: 16 }}>{d.eta}</p><p style={{ fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>{d.from}</p></div>
              {done ? <Badge style={{ background: 'var(--status-emerald)', color: '#fff' }} icon="Check">Przyjęto {done}</Badge> : <Badge style={{ background: today ? 'var(--status-violet)' : 'hsl(var(--muted))', color: today ? '#fff' : '#000' }}>{today ? 'W drodze' : 'Zaplanowana'}</Badge>}</div>
            {d.items.map(([n, c], i) => <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ width: 36, height: 36, borderRadius: 10, background: c, flexShrink: 0 }} /><span style={{ flex: 1, fontWeight: 700 }}>{n}</span>
              {done || !today ? <span style={{ fontWeight: 900, fontSize: 20 }}>{qty[d.id][i]}</span> : <BigStepper value={qty[d.id][i]} max={d.items[i][2]} size={48} onChange={(x) => setQty({ ...qty, [d.id]: qty[d.id].map((y, j) => j === i ? x : y) })} />}</div>)}
            {!done && today && <Button variant="brand" size="lg" block style={{ height: 56, fontSize: 16 }} icon="PackageCheck" onClick={() => onConfirm(d, qty[d.id])}>Potwierdź odbiór</Button>}
          </div>); })}
      </div>
    </div>
  );
}

function MoreView({ onLogout }) {
  const row = (i, l, danger, onClick) => <button key={l} type="button" onClick={onClick} style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14, minHeight: 60, padding: '0 16px', borderTop: '1px solid hsl(var(--border))', color: danger ? 'hsl(var(--brand-red))' : '#000' }}><Icon name={i} size={22} /><span style={{ flex: 1, fontWeight: 700, fontSize: 16 }}>{l}</span>{!danger && <Icon name="ChevronRight" size={20} color="hsl(var(--muted-foreground))" />}</button>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <p style={mH(22)}>Więcej</p>
      <div style={{ ...box, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {[['AlertTriangle', 'Zgłoś brak'], ['Warehouse', 'Magazyn suchy'], ['History', 'Historia']].map(([i, l]) => row(i, l))}
        {row('LogOut', 'Wyloguj', true, onLogout)}
      </div>
    </div>
  );
}

function POSV2({ device }) {
  const tablet = device === 'tablet';
  const [tab, setTab] = React.useState('start');
  const [step, setStep] = React.useState(0);
  const [vals, setVals] = React.useState(() => Object.fromEntries(STOCK.map((s) => [s.id, { top: String(s.top), bottom: String(s.bottom), units: s.units }])));
  const [invDone, setInvDone] = React.useState(false);
  const [pin, setPin] = React.useState(false);
  const [received, setReceived] = React.useState({});
  const [toast, setToast] = useMToast();
  const delivPending = DELIVERIES.filter((d) => d.eta.startsWith('dziś') && !received[d.id]).length;
  const items = [{ value: 'start', label: 'Start', icon: 'Home' }, { value: 'stock', label: 'Stan', icon: 'IceCream' }, { value: 'inv', label: 'Inwent.', icon: 'ClipboardCheck', badge: invDone ? 0 : 1 }, { value: 'deliv', label: 'Dostawy', icon: 'PackageCheck', badge: delivPending }, { value: 'more', label: 'Więcej', icon: 'Menu' }];
  const last = step === STOCK.length - 1;
  const bottom = tab === 'inv' && !invDone ? (
    <div style={{ display: 'flex', gap: 10 }}>
      <Button variant="outline" size="lg" style={{ height: 56, flex: 1 }} disabled={step === 0} icon="ChevronLeft" onClick={() => setStep(step - 1)}>Wstecz</Button>
      <Button variant="brand" size="lg" style={{ height: 56, flex: 2 }} iconRight={last ? null : 'ChevronRight'} icon={last ? 'Check' : null} onClick={() => last ? setPin(true) : setStep(step + 1)}>{last ? 'Zatwierdź' : 'Dalej'}</Button>
    </div>) : null;
  const overlay = <>
    <MSheet open={pin} tablet={tablet} onClose={() => setPin(false)} title="PIN pracownika">
      <PinPad onCancel={() => setPin(false)} onSubmit={(p) => { if (p !== '1234') return false; setPin(false); setInvDone(true); setToast({ title: 'Inwentaryzacja zapisana', description: 'Stan punktu zaktualizowany.' }); }} />
      <p style={{ fontSize: 12, textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>Demo PIN: 1234</p>
    </MSheet>
    <MToast toast={toast} onClose={() => setToast(null)} />
  </>;
  return (
    <MobileApp device={device} place="POS Rynek Sopot" items={items} value={tab} onChange={setTab} bottom={bottom} overlay={overlay}
      topRight={<Badge style={{ background: 'hsl(var(--brand-red))', color: '#fff' }}>2 niski</Badge>}>
      {tab === 'start' && <StartView tablet={tablet} invDone={invDone} delivPending={delivPending} go={setTab} />}
      {tab === 'stock' && <StockView tablet={tablet} />}
      {tab === 'inv' && <InventoryView tablet={tablet} step={step} setStep={setStep} vals={vals} setVals={setVals} done={invDone} />}
      {tab === 'deliv' && <DeliveriesView tablet={tablet} received={received} onConfirm={(d, q) => { setReceived({ ...received, [d.id]: '12:24' }); setToast({ title: 'Dostawa przyjęta', description: q.reduce((a, b) => a + b, 0) + ' kuwet na stanie punktu' }); }} />}
      {tab === 'more' && <MoreView />}
    </MobileApp>
  );
}
window.POSV2 = POSV2;
})();
