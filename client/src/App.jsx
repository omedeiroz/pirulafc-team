import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LogOut, Map as MapIcon, Route as RouteIcon, Trophy, Users } from 'lucide-react';
import { api } from './api.js';
import { DataProvider, useData } from './data.jsx';
import { latestByMap } from './utils.js';
import { Avatar, BrandMark, Loading, useFetch } from './components/ui.jsx';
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

const ICON = { size: 16, strokeWidth: 1.8 };
const LAST_MAP_KEY = 'pirula:ultimo-mapa';
const readLastMap = () => {
  try { return localStorage.getItem(LAST_MAP_KEY); } catch { return null; }
};
const saveLastMap = (id) => {
  try { localStorage.setItem(LAST_MAP_KEY, id); } catch { /* sem storage: vale só a rotação */ }
};

function Sidebar({ me, onLogout }) {
  const { pathname } = useLocation();
  const { maps } = useData();
  const teamComps = useFetch('/api/team-comps', [pathname]);
  const current = latestByMap(teamComps.data || []);
  const rotation = maps.filter((m) => m.inRotation).sort((a, b) => a.name.localeCompare(b.name));

  // Mantém os pontinhos da rotação certos quando a comp muda na própria página do mapa.
  useEffect(() => {
    const reload = () => teamComps.reload();
    window.addEventListener('team-comps-changed', reload);
    return () => window.removeEventListener('team-comps-changed', reload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mapId = pathname.match(/^\/mapas\/([^/]+)/)?.[1];
  useEffect(() => {
    if (mapId) saveLastMap(mapId);
  }, [mapId]);
  const lastMap = mapId || readLastMap() || rotation[0]?.id;
  const inStrategies = /^\/mapas\/[^/]+\/estrategias/.test(pathname);
  const item = (active) => `nav-item ${active ? 'active' : ''}`;
  const roleLabel = me.admin ? 'ADMIN' : me.role === 'coach' ? 'COACH' : '';

  return (
    <aside className="sidebar">
      <Link className="brand" to="/mapas">
        <BrandMark />
        <span className="brand-text"><span className="brand-name">Pirula FC</span><span className="brand-sub">COMPS</span></span>
      </Link>
      <nav className="nav-group" aria-label="Time">
        <span className="eyebrow">Time</span>
        <Link className={item(pathname.startsWith('/mapas') && !inStrategies)} to="/mapas"><MapIcon {...ICON} />Mapas e comps</Link>
        <Link className={item(inStrategies)} to={lastMap ? `/mapas/${lastMap}/estrategias` : '/mapas'}><RouteIcon {...ICON} />Estratégias</Link>
        <Link className={item(pathname.startsWith('/campeonatos'))} to="/campeonatos"><Trophy {...ICON} />Campeonatos</Link>
        <Link className={item(pathname.startsWith('/jogadores'))} to="/jogadores"><Users {...ICON} />Jogadores</Link>
      </nav>
      <nav className="nav-group nav-rotation" aria-label="Rotação">
        <span className="eyebrow">Rotação</span>
        {rotation.map((m) => (
          <Link key={m.id} className={`nav-item nav-map ${mapId === m.id ? 'active' : ''}`} to={`/mapas/${m.id}`}>
            {m.name}<span className={`dot ${current[m.id] ? 'ok' : 'todo'}`} />
          </Link>
        ))}
      </nav>
      <div className="side-foot">
        <Link to="/perfil" className="side-user" title="Meu perfil">
          <Avatar username={me.username} size={30} />
          <span className="side-name">{me.name}{roleLabel && <span className="side-role">{roleLabel}</span>}</span>
        </Link>
        <button className="icon-btn" title="Sair" aria-label="Sair" onClick={onLogout}><LogOut {...ICON} /></button>
      </div>
    </aside>
  );
}

function Shell({ me, onLogout, children }) {
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  // A rolagem fica no <main>, não na janela.
  useEffect(() => {
    mainRef.current?.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="shell">
      <Sidebar me={me} onLogout={onLogout} />
      <main className="main" ref={mainRef}>
        {me.mustChangePassword && pathname !== '/perfil' && (
          <div className="warn-bar">
            Você ainda está usando a senha padrão. <Link to="/perfil#senha">Trocar agora</Link>
          </div>
        )}
        <div className="page">{children}</div>
      </main>
    </div>
  );
}
