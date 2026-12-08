(() => {
const { Card, Button, Input, Label, Icon } = window.LodowatoDesignSystem_3fea07;

function LoginScreen({ onLogin }) {
  const [mode, setMode] = React.useState('login');
  const [show, setShow] = React.useState(false);
  const [email, setEmail] = React.useState('');
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const submit = (e) => {
    e.preventDefault();
    if (!email.includes('@')) { setError('Nieprawidłowy email lub hasło'); return; }
    setError(''); setLoading(true);
    setTimeout(() => { setLoading(false); const e = email.toLowerCase(); const map = [['b2b','b2b'],['admin','admin'],['prezes','admin'],['prod','production'],['magazyn','warehouse'],['kierowca','driver'],['logist','logistics'],['nowy','pending']]; const hit = map.find(([k]) => e.includes(k)); onLogin(hit ? hit[1] : 'pos'); }, 700);
  };
  const eye = <button type="button" className="ldw-input-trail" onClick={() => setShow(!show)}><Icon name={show ? 'EyeOff' : 'Eye'} size={20} /></button>;
  const back = <button type="button" onClick={() => { setMode('login'); setError(''); }} style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 500, color: 'hsl(var(--muted-foreground))', marginBottom: 16 }}><Icon name="ArrowLeft" size={16} />Powrót do logowania</button>;
  const field = (id, label, props, trailing) => (
    <div className="ldw-field"><Label caps htmlFor={id}>{label}</Label><Input id={id} size="lg" trailing={trailing} {...props} /></div>
  );
  return (
    <div style={{ minHeight: '100vh', background: 'hsl(var(--brand-peach))', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, position: 'relative', overflow: 'hidden' }}>
      <div className="polka-dots" style={{ position: 'absolute', inset: 0 }} />
      <Card variant="elevated" style={{ width: '100%', maxWidth: 448, position: 'relative', zIndex: 10 }}>
        <div style={{ textAlign: 'center', padding: '32px 24px 8px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}><Icon name="IceCream" size={40} strokeWidth={2.5} /></div>
          <h1 style={{ fontSize: 36, lineHeight: '40px', fontWeight: 900, letterSpacing: '-0.025em' }}>LODOWATO</h1>
          <p style={{ fontSize: 14, color: 'hsl(var(--muted-foreground))', marginTop: 8, fontWeight: 500 }}>System operacyjny produkcji lodów</p>
        </div>
        <div style={{ padding: '24px 32px 32px' }}>
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {mode !== 'login' && back}
            {mode === 'register' && <h2 style={{ fontSize: 20, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.05em' }}>Rejestracja</h2>}
            {mode === 'reset' && <><h2 style={{ fontSize: 20, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.05em' }}>Reset Hasła</h2>
              <p style={{ fontSize: 14, color: 'hsl(var(--muted-foreground))' }}>Wprowadź adres email powiązany z Twoim kontem. Wyślemy link do resetowania hasła.</p></>}
            {mode === 'register' && field('name', 'Imię i Nazwisko', { placeholder: 'Jan Kowalski' })}
            {field('email', 'Adres Email', { type: 'email', placeholder: 'twoj@email.pl', value: email, onChange: (e) => setEmail(e.target.value) })}
            {mode !== 'reset' && field('pw', 'Hasło', { type: show ? 'text' : 'password', placeholder: mode === 'register' ? 'Minimum 6 znaków' : '••••••' }, eye)}
            {mode === 'register' && field('pw2', 'Powtórz Hasło', { type: show ? 'text' : 'password', placeholder: 'Powtórz hasło' })}
            {error && <div style={{ background: 'hsl(var(--brand-red) / .1)', border: '1px solid hsl(var(--brand-red) / .2)', borderRadius: 12, padding: 12 }}>
              <p style={{ fontSize: 14, color: 'hsl(var(--brand-red))', fontWeight: 500, textAlign: 'center' }}>{error}</p></div>}
            <Button type="submit" variant="brand" size="lg" block disabled={loading}>
              {mode === 'login' ? (loading ? 'Logowanie...' : 'Zaloguj się') : mode === 'register' ? 'Zarejestruj się' : 'Wyślij link'}
            </Button>
            {mode === 'login' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 8 }}>
                <button type="button" onClick={() => setMode('reset')} style={{ all: 'unset', cursor: 'pointer', textAlign: 'center', fontSize: 14, fontWeight: 500, color: 'hsl(var(--muted-foreground))' }}>Zapomniałeś hasła?</button>
                <div style={{ height: 1, background: 'hsl(var(--border))', margin: '8px 0' }} />
                <p style={{ fontSize: 14, textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>Nie masz konta?{' '}
                  <button type="button" onClick={() => setMode('register')} style={{ all: 'unset', cursor: 'pointer', color: '#000', fontWeight: 700 }}>Zarejestruj się</button></p>
              </div>
            )}
            {mode === 'register' && <p style={{ fontSize: 12, textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>Po rejestracji sprawdź swoją skrzynkę email, aby potwierdzić konto.</p>}
          </form>
        </div>
      </Card>
    </div>
  );
}
window.LoginScreen = LoginScreen;

})();
