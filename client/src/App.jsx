import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { api } from './api.js';
import { DataProvider, useData } from './data.jsx';
import { readLastMap, saveLastMap } from './utils.js';
import { Avatar, Loading } from './components/ui.jsx';
import Login from './pages/Login.jsx';
import Maps from './pages/Maps.jsx';
import MapDetail from './pages/MapDetail.jsx';
import Tournaments from './pages/Tournaments.jsx';
import TournamentDetail from './pages/TournamentDetail.jsx';
import Players from './pages/Players.jsx';
import Profile from './pages/Profile.jsx';
import Strategies from './pages/Strategies.jsx';
import StrategyEditor from './pages/StrategyEditor.jsx';

export default function App() {
  const [me, setMe] = useState(undefined); // undefined = verificando sessão
  const [boot, setBoot] = useState(null);
  const [bootError, setBootError] = useState(null);

  const loadBoot = useCallback(async () => {
    setBootError(null);
    try {
      setBoot(await api.get('/api/bootstrap'));
    } catch (e) {
      setBootError(e.message);
    }
  }, []);

  useEffect(() => {
    api.get('/api/me').then(setMe).catch(() => setMe(null));
    const onUnauthorized = () => setMe(null);
    window.addEventListener('unauthorized', onUnauthorized);
    return () => window.removeEventListener('unauthorized', onUnauthorized);
  }, []);

  useEffect(() => {
    if (me) loadBoot();
  }, [me, loadBoot]);

  if (me === undefined) return null;
  if (!me) return <Login onLogin={setMe} />;
  if (bootError) {
    return (
      <div className="login-wrap">
        <div className="login-card">
          <p className="error">{bootError}</p>
          <button className="btn-primary" onClick={loadBoot}>Tentar de novo</button>
        </div>
      </div>
    );
  }
  if (!boot) return <div className="login-wrap"><Loading text="Carregando mapas e agentes…" /></div>;

  const logout = async () => {
    await api.post('/api/logout').catch(() => {});
    setMe(null);
    setBoot(null);
  };

  return (
    <DataProvider value={{ ...boot, me, setMe, reloadBoot: loadBoot }}>
      <Shell me={me} onLogout={logout}>
        <Routes>
          <Route path="/" element={<Navigate to="/mapas" replace />} />
          <Route path="/mapas" element={<Maps />} />
          <Route path="/mapas/:id" element={<MapDetail />} />
          <Route path="/mapas/:id/estrategias" element={<Strategies />} />
          <Route path="/mapas/:id/estrategias/nova" element={<StrategyEditor />} />
          <Route path="/mapas/:id/estrategias/:sid" element={<StrategyEditor />} />
          <Route path="/campeonatos" element={<Tournaments />} />
          <Route path="/campeonatos/:id" element={<TournamentDetail />} />
          <Route path="/jogadores" element={<Players />} />
          <Route path="/jogadores/:username" element={<Profile />} />
          <Route path="/perfil" element={<Profile />} />
          <Route path="*" element={<Navigate to="/mapas" replace />} />
        </Routes>
      </Shell>
    </DataProvider>
  );
}

function Topbar({ me, onLogout }) {
  const { pathname } = useLocation();
  const { maps } = useData();
  const rotation = maps.filter((m) => m.inRotation).sort((a, b) => a.name.localeCompare(b.name));

  const mapId = pathname.match(/^\/mapas\/([^/]+)/)?.[1];
  useEffect(() => {
    if (mapId) saveLastMap(mapId);
  }, [mapId]);
  const lastMap = mapId || readLastMap() || rotation[0]?.id;
  const inStrategies = /^\/mapas\/[^/]+\/estrategias/.test(pathname);
  const item = (to, active, label) => (
    <Link className={`nav-item ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined} to={to}>{label}</Link>
  );

  return (
    <header className="topbar">
      <Link className="brand" to="/mapas">Pirula FC</Link>
      <nav className="nav" aria-label="Principal">
        {item('/mapas', pathname.startsWith('/mapas') && !inStrategies, 'Mapas')}
        {item(lastMap ? `/mapas/${lastMap}/estrategias` : '/mapas', inStrategies, 'Estratégias')}
        {item('/campeonatos', pathname.startsWith('/campeonatos'), 'Campeonatos')}
        {item('/jogadores', pathname.startsWith('/jogadores'), 'Jogadores')}
      </nav>
      <div className="top-user">
        <Link to="/perfil" title="Meu perfil"><Avatar username={me.username} size={32} /><span>{me.name}</span></Link>
        <button className="icon-btn" title="Sair" aria-label="Sair" onClick={onLogout}><LogOut size={18} strokeWidth={1.8} /></button>
      </div>
    </header>
  );
}

function Shell({ me, onLogout, children }) {
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  // A rolagem fica no .main, não na janela.
  useEffect(() => {
    mainRef.current?.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="main" ref={mainRef}>
      {me.mustChangePassword && pathname !== '/perfil' && (
        <div className="warn-bar">
          {me.passwordResetBy ? 'Sua senha foi redefinida pelo admin. Escolha uma só sua.' : 'Você ainda está usando a senha padrão.'} <Link to="/perfil#senha">Trocar agora</Link>
        </div>
      )}
      <Topbar me={me} onLogout={onLogout} />
      <main className="page">{children}</main>
    </div>
  );
}
