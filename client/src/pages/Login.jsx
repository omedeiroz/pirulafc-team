import { useState } from 'react';
import { api } from '../api.js';
import { BrandMark } from '../components/ui.jsx';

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
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-brand">
          <BrandMark large />
          <div className="brand-text">
            <span className="brand-name">Pirula FC</span>
            <span className="eyebrow">Comps · área do time</span>
          </div>
        </div>
        <form className="login-panel" onSubmit={submit}>
          <div className="field">
            <label htmlFor="username">Usuário</label>
            <input id="username" autoComplete="username" required autoFocus value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="password">Senha</label>
            <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="error">{error}</div>
          <button className="btn-primary block" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        </form>
        <span className="login-note">SEM CADASTRO · LOGIN FIXO DO TIME</span>
      </div>
    </div>
  );
}
