import { useState } from 'react';
import { api } from '../api.js';

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onLogin(await api.post('/api/login', { username, password }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="login-wrap login-split">
      <h1 className="login-name">Pirula FC</h1>
      <form className="login-panel" onSubmit={submit}>
        <h2>Entrar</h2>
        <div className="field">
          <label htmlFor="username">Usuário</label>
          <input id="username" autoComplete="username" required autoFocus value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="password">Senha</label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div className="error" role="alert">{error}</div>
        <button className="btn-primary block" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        <p className="muted">Sem cadastro. Cada um tem o seu login.</p>
      </form>
    </div>
  );
}
