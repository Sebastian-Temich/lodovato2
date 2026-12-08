(() => {
const { Card, Button, Icon } = window.LodowatoDesignSystem_3fea07;
function PendingApproval({ onLogout, onApproved }) {
  const [busy, setBusy] = React.useState(false);
  return (
    <div style={{ minHeight: '100vh', background: 'hsl(var(--brand-peach))', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, position: 'relative', overflow: 'hidden' }}>
      <div className="polka-dots" style={{ position: 'absolute', inset: 0 }} />
      <Card variant="elevated" style={{ width: '100%', maxWidth: 448, position: 'relative', zIndex: 10, textAlign: 'center' }}>
        <div style={{ padding: '32px 24px 8px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}><Icon name="IceCream" size={40} strokeWidth={2.5} /></div>
          <h1 style={{ fontSize: 30, lineHeight: '36px', fontWeight: 900, letterSpacing: '-0.025em', textTransform: 'uppercase' }}>Witaj, Jan!</h1>
        </div>
        <div style={{ padding: '16px 32px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
          <div style={{ width: 80, height: 80, background: 'hsl(var(--brand-peach))', borderRadius: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}><Icon name="Hourglass" size={40} strokeWidth={2.5} /></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <p style={{ fontSize: 18, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.025em' }}>Oczekiwanie na nadanie roli</p>
            <p style={{ fontSize: 14, color: 'hsl(var(--muted-foreground))', lineHeight: 1.625 }}>Administrator został powiadomiony o rejestracji, niezwłocznie zostanie Ci nadana rola.</p>
            <p style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))', paddingTop: 8 }}>Zalogowano jako: <span style={{ fontWeight: 600, color: '#000' }}>uzytkownik@example.com</span></p>
          </div>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 8 }}>
            <Button variant="brand" size="lg" block disabled={busy} icon={<Icon name="RefreshCw" size={16} className={busy ? 'ldw-spin' : ''} />}
              onClick={() => { setBusy(true); setTimeout(() => { setBusy(false); onApproved && onApproved(); }, 900); }}>{busy ? 'Sprawdzanie...' : 'Sprawdź status'}</Button>
            <Button variant="outline" size="lg" block icon="LogOut" onClick={onLogout}>Wyloguj się</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
window.PendingApproval = PendingApproval;

})();
