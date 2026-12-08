(() => {
const { PageHero, Card, CardHeader, CardTitle, CardContent, Badge, Button, Icon, Input, Label, Textarea, Select, Progress, Table } = window.LodowatoDesignSystem_3fea07;

const FL = {
  sm: ['Śmietanka', '#FEF3C7'], pi: ['Pistacja', '#D1FAE5'], tr: ['Truskawka', '#FECACA'], cz: ['Czekolada', '#92400E'], ma: ['Mango sorbet', '#6EE7B7'], ti: ['Tiramisu', '#C4B5FD'], ka: ['Słony karmel', '#FCD34D'], wa: ['Wanilia Bourbon', '#FEF3C7'], dy: ['Dyniowe', '#FDE68A'],
};
const BATCHES = [
  { id: 'b1', f: 'sm', no: 'P-1128-02', age: '7 dni', days: 7, qty: 8, st: 'ok' }, { id: 'b2', f: 'sm', no: 'P-1203-01', age: '2 dni', days: 2, qty: 10, st: 'ok' },
  { id: 'b3', f: 'pi', no: 'P-1205-01', age: '9 h', days: 0, qty: 6, st: 'ripening' }, { id: 'b4', f: 'pi', no: 'P-1130-03', age: '5 dni', days: 5, qty: 3, st: 'ok' },
  { id: 'b5', f: 'tr', no: 'P-1201-03', age: '4 dni', days: 4, qty: 9, st: 'ok' },
  { id: 'b6', f: 'cz', no: 'P-1015-01', age: '51 dni', days: 51, qty: 3, st: 'stale' }, { id: 'b7', f: 'cz', no: 'P-1202-02', age: '3 dni', days: 3, qty: 12, st: 'ok' },
  { id: 'b8', f: 'ma', no: 'P-1202-02', age: '3 dni', days: 3, qty: 11, st: 'ok' },
  { id: 'b9', f: 'ti', no: 'P-1205-02', age: '6 h', days: 0, qty: 4, st: 'ripening' }, { id: 'b10', f: 'ti', no: 'P-1129-01', age: '6 dni', days: 6, qty: 2, st: 'ok' },
  { id: 'b11', f: 'ka', no: 'P-1127-01', age: '8 dni', days: 8, qty: 7, st: 'ok' }, { id: 'b12', f: 'ka', no: 'P-1204-03', age: '1 dzień', days: 1, qty: 5, st: 'ok' },
  { id: 'b13', f: 'wa', no: 'P-1203-02', age: '2 dni', days: 2, qty: 16, st: 'ok' },
  { id: 'b14', f: 'dy', no: 'P-1020-02', age: '46 dni', days: 46, qty: 2, st: 'stale' }, { id: 'b15', f: 'dy', no: 'P-1201-01', age: '4 dni', days: 4, qty: 3, st: 'ok' },
];
const RETURNS = [
  { id: 'r1', from: 'Auto 1', who: 'Krzysztof Wójcik', when: 'dziś 10:40', reason: 'Niesprzedane — klient zamknięty', items: [['tr', 2]], empty: 6 },
  { id: 'r2', from: 'POS Molo', who: 'Ola Mazur', when: 'dziś 08:15', reason: 'Koniec sezonu w punkcie', items: [['ma', 1], ['dy', 1]], empty: 4 },
  { id: 'r3', from: 'Auto 2', who: 'Michał Zając', when: 'wczoraj 17:50', reason: 'Uszkodzone opakowanie', items: [['sm', 1]], empty: 9, done: 'Do utylizacji' },
];
const LEDGER = [
  ['10:42', 'in', 'Produkcja', 'pi', 'P-1205-01', 6, 'Produkcja → Mroźnia', 'Piotr Zieliński'],
  ['10:15', 'out', 'Wydanie', 'sm', 'P-1128-02', -4, 'Mroźnia → Auto 1', 'Tomasz Lewandowski'],
  ['10:15', 'out', 'Wydanie', 'tr', 'P-1201-03', -2, 'Mroźnia → Auto 1', 'Tomasz Lewandowski'],
  ['09:30', 'in', 'Produkcja', 'ti', 'P-1205-02', 4, 'Produkcja → Mroźnia', 'Piotr Zieliński'],
  ['09:02', 'adj', 'Korekta', 'ka', 'P-1127-01', 1, 'Inwentaryzacja', 'Marta Wiśniewska'],
  ['08:40', 'out', 'Wydanie', 'ma', 'P-1202-02', -3, 'Mroźnia → POS Plac Kaszubski', 'Tomasz Lewandowski'],
  ['08:12', 'loss', 'Strata', 'cz', 'P-1015-01', -1, 'Rozmrożenie', 'Tomasz Lewandowski'],
  ['wcz. 17:55', 'ret', 'Zwrot', 'sm', 'P-1128-02', 1, 'Auto 2 → Mroźnia', 'Michał Zając'],
  ['wcz. 16:20', 'in', 'Produkcja', 'sm', 'P-1203-01', 10, 'Produkcja → Mroźnia', 'Piotr Zieliński'],
  ['wcz. 14:05', 'out', 'Wydanie', 'pi', 'P-1130-03', -3, 'Mroźnia → POS Rynek Sopot', 'Tomasz Lewandowski'],
];
const LT = { in: ['#D1FAE5', '#065F46'], out: ['var(--status-blue-100)', 'var(--status-blue-700)'], ret: ['hsl(var(--brand-peach))', '#000'], loss: ['hsl(var(--brand-red) / .1)', 'hsl(var(--brand-red))'], adj: ['hsl(var(--muted))', '#000'] };
const LOSSES = [['wczoraj', 'cz', 'P-1015-01', 1, 'Rozmrożenie'], ['3 gru', 'sm', 'P-1120-01', 2, 'Uszkodzona kuweta'], ['28 lis', 'dy', 'P-1020-02', 1, 'Przeterminowane']];
const ST = { ok: ['OK', '#059669', '#D1FAE5'], ripening: ['Dojrzewa', 'var(--status-amber-700)', 'var(--status-amber-100)'], stale: ['Zalega', 'hsl(var(--brand-red))', 'hsl(var(--brand-red) / .1)'] };
const TRANSFERS = [
  { id: 't1', to: 'POS Rynek Sopot', when: 'na 12:00', items: [['pi', 2], ['sm', 3], ['ma', 1]] },
  { id: 't2', to: 'POS Molo', when: 'na 14:00', items: [['cz', 2], ['tr', 2]] },
  { id: 't3', to: 'POS Plac Kaszubski', when: 'na 15:30', items: [['wa', 3], ['ka', 2], ['sm', 2]] },
  { id: 't4', to: 'POS Park Oliwski', when: 'jutro 09:00', items: [['ti', 1], ['tr', 2], ['ma', 2]] },
];

function BatchPill({ b, first }) {
  const s = ST[b.st];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderRadius: 10, background: s[2], border: first ? '2px solid #000' : '2px solid transparent' }}>
      <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>{b.no}</span>
      <span style={numS(14)}>{b.qty}</span>
      <span style={{ fontSize: 11, fontWeight: 700, color: s[1], textTransform: 'uppercase', letterSpacing: '.05em' }}>{b.st === 'ok' ? b.age : s[0] + ' · ' + b.age}</span>
    </div>
  );
}

function StockByFlavor({ batches, compact }) {
  const [q, setQ] = React.useState('');
  const keys = Object.keys(FL).filter((k) => FL[k][0].toLowerCase().includes(q.toLowerCase()));
  return (
    <Card variant="strong">
      <CardHeader style={{ paddingBottom: 12 }}><SectionTitle icon="Snowflake" right={!compact && <div style={{ width: 260 }}><Input icon="Search" placeholder="Szukaj smaku..." value={q} onChange={(e) => setQ(e.target.value)} /></div>}>Stan wg smaku</SectionTitle>
        <p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>Partie w kolejności wydawania (FIFO). Obramowana partia idzie pierwsza.</p></CardHeader>
      <CardContent><div style={{ display: 'flex', flexDirection: 'column' }}>
        {keys.map((k, i) => {
          const bs = batches.filter((b) => b.f === k && b.qty > 0).sort((a, b) => b.days - a.days);
          const ready = bs.filter((b) => b.st !== 'ripening');
          const total = bs.reduce((s, b) => s + b.qty, 0);
          return (
            <div key={k} style={{ display: 'grid', gridTemplateColumns: '200px 80px minmax(0,1fr)', gap: 16, alignItems: 'center', padding: '12px 0', borderTop: i ? '1px solid hsl(var(--border))' : 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ width: 28, height: 28, borderRadius: 8, background: FL[k][1], flexShrink: 0 }} /><span style={{ fontWeight: 700, fontSize: 14 }}>{FL[k][0]}</span></div>
              <span style={numS(20)}>{total} <span style={{ fontSize: 11, fontWeight: 700, color: 'hsl(var(--muted-foreground))' }}>szt</span></span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{bs.map((b) => <BatchPill key={b.id} b={b} first={ready[0] && ready[0].id === b.id} />)}</div>
            </div>);
        })}
      </div></CardContent>
    </Card>
  );
}

function AgeCard({ batches }) {
  const sum = (st) => batches.filter((b) => b.st === st).reduce((s, b) => s + b.qty, 0);
  const total = batches.reduce((s, b) => s + b.qty, 0);
  const seg = [['ok', sum('ok')], ['ripening', sum('ripening')], ['stale', sum('stale')]];
  return (
    <Card variant="strong"><CardHeader style={{ paddingBottom: 12 }}><SectionTitle icon="Gauge">Mroźnia</SectionTitle></CardHeader>
      <CardContent><div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div><div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span style={capS}>Zajętość</span><span style={numS(14)}>{total} / 220</span></div><Progress value={total / 220 * 100} height={8} /></div>
        <div><span style={capS}>Wiek partii</span>
          <div style={{ display: 'flex', height: 12, borderRadius: 9999, overflow: 'hidden', marginTop: 6 }}>{seg.map(([k, v]) => <div key={k} style={{ width: (v / total * 100) + '%', background: ST[k][1] }} />)}</div>
          <div style={{ display: 'flex', gap: 16, marginTop: 8, flexWrap: 'wrap' }}>{seg.map(([k, v]) => <span key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}><span style={{ width: 8, height: 8, borderRadius: 9999, background: ST[k][1] }} /><b>{v}</b> {ST[k][0].toLowerCase()}</span>)}</div>
        </div>
      </div></CardContent></Card>
  );
}

function TransferCard({ t, done, onIssue }) {
  return (
    <Card variant="strong" style={done ? { opacity: .6 } : null}><div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div><p style={{ fontWeight: 900, fontSize: 16, textTransform: 'uppercase' }}>{t.to}</p><p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>Zapotrzebowanie {t.when}</p></div>
        {done ? <Badge style={{ background: 'var(--status-emerald)', color: '#fff' }} icon="Check">Wydano</Badge> : <Badge style={{ background: 'var(--status-amber)', color: '#fff' }}>Do wydania</Badge>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {t.items.map(([k, q]) => { const b = BATCHES.filter((x) => x.f === k && x.st !== 'ripening').sort((a, c) => c.days - a.days)[0]; return (
          <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}>
            <span style={{ width: 14, height: 14, borderRadius: 9999, background: FL[k][1], border: '1px solid hsl(var(--border))' }} />
            <span style={{ flex: 1, fontWeight: 500 }}>{FL[k][0]}</span>
            <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>z {b ? b.no : '—'}</span>
            <span style={{ ...numS(14), width: 48, textAlign: 'right' }}>{q} szt</span>
          </div>); })}
      </div>
      {!done && <Button variant="brand" size="lg" block icon="Truck" onClick={() => onIssue(t)}>Wydaj towar</Button>}
    </div></Card>
  );
}

function LossForm({ batches, onReport }) {
  const [b, setB] = React.useState(''); const [q, setQ] = React.useState(''); const [n, setN] = React.useState('');
  const item = batches.find((x) => x.id === b); const max = item ? item.qty : 0;
  const ok = b && Number(q) > 0 && Number(q) <= max && n.trim();
  const reasons = ['Rozmrożenie', 'Uszkodzona kuweta', 'Przeterminowane', 'Inne'];
  return (
    <Card variant="strong" style={{ maxWidth: 640 }}><CardHeader><SectionTitle icon="AlertTriangle">Zgłoś stratę</SectionTitle></CardHeader>
      <CardContent><div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="ldw-field"><Label caps>Partia</Label><Select value={b} onChange={(e) => setB(e.target.value)} placeholder="Wybierz partię..." options={batches.map((x) => ({ value: x.id, label: FL[x.f][0] + ' — ' + x.no + ' (' + x.qty + ' szt)' }))} /></div>
        <div className="ldw-field"><Label caps>Ilość {max ? '(max ' + max + ')' : ''}</Label><Input type="number" value={q} onChange={(e) => setQ(e.target.value)} placeholder="0" /></div>
        <div className="ldw-field"><Label caps>Powód</Label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{reasons.map((r) => <Button key={r} size="sm" variant={n === r ? 'default' : 'outline'} style={{ textTransform: 'none', letterSpacing: 0 }} onClick={() => setN(r)}>{r}</Button>)}</div>
          {n === 'Inne' && <Textarea placeholder="Opisz przyczynę straty..." />}</div>
        <Button variant="brand" size="lg" block disabled={!ok} onClick={() => { onReport(b, Number(q)); setB(''); setQ(''); setN(''); }}>Zgłoś stratę</Button>
      </div></CardContent></Card>
  );
}

function ReturnCard({ r, onAccept }) {
  const [cond, setCond] = React.useState('sale');
  return (
    <Card variant="strong" style={r.done ? { opacity: .65 } : null}><div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div><p style={{ fontWeight: 900, fontSize: 16, textTransform: 'uppercase' }}>{r.from}</p><p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>{r.who} · {r.when}</p></div>
        {r.done ? <Badge style={{ background: 'var(--status-emerald)', color: '#fff' }} icon="Check">{r.done}</Badge> : <Badge style={{ background: 'var(--status-blue)', color: '#fff' }}>Do przyjęcia</Badge>}
      </div>
      <p style={{ fontSize: 13, fontStyle: 'italic', color: 'hsl(var(--muted-foreground))' }}>„{r.reason}”</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {r.items.map(([k, q]) => <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}><span style={{ width: 14, height: 14, borderRadius: 9999, background: FL[k][1], border: '1px solid hsl(var(--border))' }} /><span style={{ flex: 1, fontWeight: 500 }}>{FL[k][0]}</span><span style={numS(14)}>{q} szt</span></div>)}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: 'hsl(var(--muted-foreground))' }}><Icon name="Box" size={14} /><span style={{ flex: 1 }}>Puste kuwety</span><span style={{ ...numS(14), color: '#000' }}>{r.empty} szt</span></div>
      </div>
      {!r.done && <>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>{[['sale', 'Do sprzedaży'], ['waste', 'Do utylizacji']].map(([k, l]) => <Button key={k} size="sm" variant={cond === k ? 'default' : 'outline'} onClick={() => setCond(k)}>{l}</Button>)}</div>
        <Button variant="brand" size="lg" block icon="RotateCcw" onClick={() => onAccept(r, cond === 'sale' ? 'Do sprzedaży' : 'Do utylizacji')}>Przyjmij zwrot</Button>
      </>}
    </div></Card>
  );
}

function Ledger() {
  const [f, setF] = React.useState('all');
  const types = [['all', 'Wszystkie'], ['in', 'Produkcja'], ['out', 'Wydanie'], ['ret', 'Zwrot'], ['loss', 'Strata'], ['adj', 'Korekta']];
  const rows = LEDGER.filter((r) => f === 'all' || r[1] === f).map((r, i) => ({ id: i, r }));
  const th = (t) => <span style={{ fontWeight: 900, textTransform: 'uppercase', fontSize: 12, letterSpacing: '.05em', color: 'hsl(var(--muted-foreground))' }}>{t}</span>;
  return (
    <Card variant="strong"><CardHeader style={{ paddingBottom: 12 }}><SectionTitle icon="BookOpen" right={<Button variant="outline" size="sm" icon="Download">Eksport CSV</Button>}>Dziennik ruchów</SectionTitle>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>{types.map(([k, l]) => <Button key={k} size="sm" variant={f === k ? 'default' : 'outline'} onClick={() => setF(k)}>{l}</Button>)}</div></CardHeader>
      <CardContent><div style={{ borderRadius: 12, border: '2px solid hsl(var(--border))', overflow: 'hidden' }}>
        <Table compact columns={[
          { key: 't', label: th('Czas'), render: ({ r }) => <span style={{ fontSize: 13, color: 'hsl(var(--muted-foreground))', whiteSpace: 'nowrap' }}>{r[0]}</span> },
          { key: 'ty', label: th('Typ'), render: ({ r }) => <Badge style={{ background: LT[r[1]][0], color: LT[r[1]][1] }}>{r[2]}</Badge> },
          { key: 'f', label: th('Smak'), render: ({ r }) => <div style={{ display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}><span style={{ width: 14, height: 14, borderRadius: 9999, background: FL[r[3]][1], border: '1px solid hsl(var(--border))' }} /><b>{FL[r[3]][0]}</b></div> },
          { key: 'b', label: th('Partia'), render: ({ r }) => <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12, color: 'hsl(var(--muted-foreground))', whiteSpace: 'nowrap' }}>{r[4]}</span> },
          { key: 'q', label: th('Ilość'), align: 'right', render: ({ r }) => <span style={{ ...numS(16), color: r[5] > 0 ? '#059669' : 'hsl(var(--brand-red))' }}>{r[5] > 0 ? '+' : ''}{r[5]}</span> },
          { key: 'w', label: th('Ruch'), render: ({ r }) => <span style={{ fontSize: 13 }}>{r[6]}</span> },
          { key: 'u', label: th('Kto'), render: ({ r }) => <span style={{ fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>{r[7]}</span> },
        ]} rows={rows} />
      </div></CardContent></Card>
  );
}

function LossHistory() {
  return (
    <Card variant="strong"><CardHeader style={{ paddingBottom: 12 }}><SectionTitle icon="History">Ostatnie straty</SectionTitle></CardHeader>
      <CardContent><div style={{ display: 'flex', flexDirection: 'column' }}>
        {LOSSES.map(([d, k, no, q, why], i) => <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderTop: i ? '1px solid hsl(var(--border))' : 'none' }}>
          <span style={{ width: 28, height: 28, borderRadius: 8, background: FL[k][1], flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}><p style={{ fontWeight: 700, fontSize: 14 }}>{FL[k][0]} <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12, fontWeight: 400, color: 'hsl(var(--muted-foreground))' }}>{no}</span></p><p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>{d} · {why}</p></div>
          <span style={{ ...numS(16), color: 'hsl(var(--brand-red))' }}>−{q}</span></div>)}
      </div></CardContent></Card>
  );
}

function WarehouseV2() {
  const [active, setActive] = React.useState('dashboard');
  const [batches, setBatches] = React.useState(BATCHES);
  const [issued, setIssued] = React.useState([]);
  const [doneTasks, setDoneTasks] = React.useState([]);
  const [returns, setReturns] = React.useState(RETURNS);
  const pendingR = returns.filter((r) => !r.done);
  const [toast, showToast] = useKitToast();
  const pendingT = TRANSFERS.filter((t) => !issued.includes(t.id));
  const groups = [
    { group: 'Mroźnia', items: [{ value: 'dashboard', label: 'Pulpit', icon: 'LayoutDashboard' }, { value: 'stock', label: 'Stan magazynu', icon: 'Package' }] },
    { group: 'Ruchy', items: [{ value: 'transfer', label: 'Wydanie do POS', icon: 'Truck', count: pendingT.length }, { value: 'returns', label: 'Zwroty', icon: 'RotateCcw', count: pendingR.length }, { value: 'losses', label: 'Straty', icon: 'AlertTriangle' }] },
    { group: 'Historia', items: [{ value: 'ledger', label: 'Dziennik ruchów', icon: 'BookOpen' }] },
  ];
  const issue = (t) => { setIssued((x) => [...x, t.id]); showToast({ title: 'Wydano towar', description: t.to + ' — ' + t.items.reduce((s, i) => s + i[1], 0) + ' szt' }); };
  const tasks = [
    ...pendingT.map((t) => ({ id: t.id, tone: 'amber', icon: 'Truck', title: 'Wydanie do ' + t.to, sub: t.items.reduce((s, i) => s + i[1], 0) + ' kuwet · ' + t.when, action: 'Wydaj', onAction: () => setActive('transfer') })),
    ...pendingR.map((r) => ({ id: r.id, tone: 'blue', icon: 'RotateCcw', title: 'Zwrot z ' + r.from, sub: r.items.reduce((s, i) => s + i[1], 0) + ' kuwet + ' + r.empty + ' pustych · ' + r.who, action: 'Przyjmij', onAction: () => setActive('returns') })),
    { id: 's2', tone: 'red', icon: 'AlertTriangle', title: 'Partia zalega: Dyniowe P-1020-02', sub: '46 dni w mroźni · 2 szt', action: 'Zdecyduj', onAction: () => setActive('losses') },
    { id: 's1', tone: 'red', icon: 'AlertTriangle', title: 'Partia zalega: Czekolada P-1015-01', sub: '51 dni w mroźni · 3 szt', action: 'Zdecyduj', onAction: () => setActive('losses') },
  ].filter((t) => !doneTasks.includes(t.id));
  const label = groups.flatMap((g) => g.items).find((i) => i.value === active).label;
  const total = batches.reduce((s, b) => s + b.qty, 0);
  return (
    <SidebarShell role="MAGAZYN" userName="Tomasz Lewandowski" groups={groups} active={active} onNav={setActive}>
      {active === 'dashboard' && <>
        <PageHero title="Mroźnia Centralna" description={'sobota, 5 grudnia · ' + tasks.length + (tasks.length === 1 ? ' zadanie' : tasks.length < 5 && tasks.length > 1 ? ' zadania' : ' zadań') + ' na dziś'}>
          <Button variant="outline" icon="AlertTriangle" style={{ background: 'rgb(255 255 255 / .8)' }} onClick={() => setActive('losses')}>Strata</Button>
          <Button variant="brand" icon="Truck" onClick={() => setActive('transfer')}>Wydaj towar</Button>
        </PageHero>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          <StatTile label="Na stanie" value={total} unit="szt" icon="Package" />
          <StatTile label="Dojrzewa" value={batches.filter((b) => b.st === 'ripening').reduce((s, b) => s + b.qty, 0)} unit="szt" tone="amber" icon="Clock" />
          <StatTile label="Zalega" value={batches.filter((b) => b.st === 'stale').reduce((s, b) => s + b.qty, 0)} unit="szt" tone="red" icon="AlertTriangle" />
          <StatTile label="Do wydania dziś" value={pendingT.reduce((s, t) => s + t.items.reduce((a, i) => a + i[1], 0), 0)} unit="szt" icon="Truck" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.6fr) minmax(280px, 1fr)', gap: 24, alignItems: 'start' }}>
          <TaskCard items={tasks} onDone={(id) => setDoneTasks((x) => [...x, id])} />
          <AgeCard batches={batches} />
        </div>
        <StockByFlavor batches={batches} compact />
      </>}
      {active === 'stock' && <><PageHero title="Stan magazynu" description="Wszystkie partie w mroźni, pogrupowane wg smaku. Wydawaj od najstarszej gotowej partii." /><StockByFlavor batches={batches} /></>}
      {active === 'transfer' && <><PageHero title="Wydanie do POS" description="Zapotrzebowania z punktów sprzedaży na dziś. System podpowiada partię zgodnie z FIFO." />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>{TRANSFERS.map((t) => <TransferCard key={t.id} t={t} done={issued.includes(t.id)} onIssue={issue} />)}</div></>}
      {active === 'losses' && <><PageHero title="Straty" description="Zgłoś utratę towaru. Wybierz partię, ilość i powód." />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 24, alignItems: 'start' }}>
        <LossForm batches={batches} onReport={(id, q) => { setBatches((x) => x.map((b) => b.id === id ? { ...b, qty: b.qty - q } : b)); showToast({ title: 'Strata zgłoszona', description: 'Odnotowano stratę ' + q + ' szt.' }); }} /><LossHistory /></div></>}
      {active === 'returns' && <><PageHero title="Zwroty" description="Towar i puste kuwety wracające z aut i punktów sprzedaży. Oceń stan i przyjmij na magazyn." />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, alignItems: 'start' }}>{returns.map((r) => <ReturnCard key={r.id} r={r} onAccept={(x, c) => { setReturns((a) => a.map((y) => y.id === x.id ? { ...y, done: c } : y)); showToast({ title: 'Zwrot przyjęty', description: x.from + ' · ' + c }); }} />)}</div></>}
      {active === 'ledger' && <><PageHero title="Dziennik ruchów" description="Każde przyjęcie, wydanie, zwrot, strata i korekta w mroźni centralnej." /><Ledger /></>}
      {toast}
    </SidebarShell>
  );
}
window.WarehouseV2 = WarehouseV2;
})();
