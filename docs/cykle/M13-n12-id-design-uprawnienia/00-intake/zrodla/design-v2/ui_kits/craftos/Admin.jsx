(() => {
const { PageHero, Tabs, KPICard, Card, CardHeader, CardTitle, CardContent, Badge, Button, Icon } = window.LodowatoDesignSystem_3fea07;

const ADMIN_TABS = [
  ['dashboard','Pulpit','LayoutDashboard'],['freezer','Mroźnia','Snowflake'],['b2b_orders','B2B','ShoppingCart'],['pos_orders','POS','ClipboardList'],
  ['pos_overview','Stan POS','Eye'],['products','Produkty','Package'],['locations','Lokalizacje','MapPin'],['matrix','Stan','Grid3X3'],
  ['dry_storage_admin','Mag. Suchy','Warehouse'],['ledger','Dziennik','BookOpen'],['adjustment','Korekty','Wrench'],['safety','Bezpieczeństwo','Shield'],
  ['users','Użytkownicy','Users'],['allocations','Alokacje','BarChart3'],['routes','Trasy','Route'],['cleanup','Porządkowanie','Sparkles'],['pos_config','Konfig. POS','Settings'],
].map(([value, label, icon]) => ({ value, label, icon }));

const KPIS = [
  ['Mroźnia PEŁNE','142 szt','Snowflake','default','freezer'],['Mroźnia RESZTKI','18 szt','Snowflake','default','freezer'],
  ['Całkowity Stan','231 szt','Package','default','matrix'],['Wartość Magazynu','24 860 PLN','Wallet','default','matrix'],
  ['B2B Złożone','5','ShoppingCart','amber','b2b_orders'],['B2B Przyjęte / W trasie','3 / 2','ShoppingCart','default','b2b_orders'],
  ['POS Aktywne','4','ClipboardList','blue','pos_orders'],['Dostawy w trasie','2','Truck','default','routes'],
  ['Braki Suche','1','Warehouse','red','dry_storage_admin'],['Alerty','3','AlertTriangle','red','dashboard'],
];

const ALERT_STYLE = {
  error: { border: 'hsl(var(--brand-red) / .3)', bg: 'hsl(var(--brand-red) / .05)', icon: 'AlertCircle', ic: 'hsl(var(--brand-red))', badge: ['Błąd', 'hsl(var(--brand-red))', '#fff'] },
  warning: { border: 'rgb(245 158 11 / .3)', bg: 'var(--status-amber-50)', icon: 'AlertTriangle', ic: 'var(--status-amber)', badge: ['Ostrzeżenie', 'var(--status-amber)', '#fff'] },
  info: { border: 'rgb(59 130 246 / .3)', bg: 'var(--status-blue-50)', icon: 'Info', ic: 'var(--status-blue)', badge: ['Informacja', 'hsl(var(--secondary))', '#000'] },
};
const INIT_ALERTS = [
  { id: 1, type: 'error', time: '09:42, 5 gru', msg: 'Niski stan: Pistacja (1 kuweta)', loc: 'POS Rynek Sopot' },
  { id: 2, type: 'warning', time: '08:15, 5 gru', msg: 'Dostawa częściowa — brak 2 szt. Mango sorbet', loc: 'Lodziarnia Molo' },
  { id: 3, type: 'info', time: '07:30, 5 gru', msg: 'Korekta stanu: +3 szt. Śmietanka', loc: 'Mroźnia Centralna' },
];

function AlertsList({ alerts, onResolve }) {
  return (
    <Card variant="strong">
      <CardHeader><CardTitle icon="AlertTriangle">Aktywne Alerty</CardTitle>
        <p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))', marginTop: 4 }}>Powiadomienia systemowe o niskich stanach, częściowych dostawach i korektach.</p></CardHeader>
      <CardContent>
        {alerts.length === 0 ? <p style={{ color: 'hsl(var(--muted-foreground))', textAlign: 'center', padding: '32px 0' }}>Brak aktywnych alertów</p> :
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {alerts.map((a) => { const s = ALERT_STYLE[a.type]; return (
            <div key={a.id} style={{ padding: 16, borderRadius: 12, border: '2px solid ' + s.border, background: s.bg, display: 'flex', alignItems: 'flex-start', gap: 16 }}>
              <div style={{ marginTop: 2 }}><Icon name={s.icon} size={20} color={s.ic} /></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <Badge style={{ background: s.badge[1], color: s.badge[2] }}>{s.badge[0]}</Badge>
                  <span style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>{a.time}</span>
                </div>
                <p style={{ fontWeight: 500, marginTop: 4, fontSize: 16 }}>{a.msg}</p>
                <p style={{ fontSize: 14, color: 'hsl(var(--muted-foreground))' }}>{a.loc}</p>
              </div>
              <Button variant="ghost" size="icon" style={{ width: 32, height: 32, color: 'hsl(var(--muted-foreground))' }} onClick={() => onResolve(a.id)} icon={<Icon name="X" size={16} />} />
            </div>); })}
        </div>}
      </CardContent>
    </Card>
  );
}

function AdminDashboard({ onLogout, role = 'ADMINISTRATOR' }) {
  const [tab, setTab] = React.useState('dashboard');
  const [alerts, setAlerts] = React.useState(INIT_ALERTS);
  const [toast, showToast] = useKitToast();
  const kpis = KPIS.map(([l, v, i, t, to]) => l === 'Alerty' ? [l, String(alerts.length), i, alerts.length ? 'red' : 'default', to] : [l, v, i, t, to]);
  const label = ADMIN_TABS.find((t) => t.value === tab).label;
  return (
    <DashboardLayout role={role} userName="Marta Wiśniewska" onLogout={onLogout}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <PageHero title="Panel Zarządzania" description="Pełny nadzór nad mroźnią, zamówieniami B2B/POS, logistyką, magazynem suchym, użytkownikami i operacjami magazynowymi. Kliknij kafelki KPI lub zakładki, aby przejść do szczegółów." />
        <Tabs value={tab} onValueChange={setTab} tabs={ADMIN_TABS}>
          {(t) => t === 'dashboard' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
                {kpis.map(([l, v, i, tone, to]) => <KPICard key={l} icon={i} label={l} value={v} tone={tone} onClick={() => setTab(to)} />)}
              </div>
              <AlertsList alerts={alerts} onResolve={(id) => { setAlerts((a) => a.filter((x) => x.id !== id)); showToast({ title: 'Alert usunięty' }); }} />
            </div>
          ) : <NotRecreated name={label} />}
        </Tabs>
      </div>
      {toast}
    </DashboardLayout>
  );
}
window.AdminDashboard = AdminDashboard;

})();
