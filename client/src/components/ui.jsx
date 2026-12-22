import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Shuffle } from 'lucide-react';
import { api } from '../api.js';
import { useData } from '../data.jsx';
import { aggregateStats, isHttp, matchResult, ROLES } from '../utils.js';

// ---------- Ícone de agente ----------
export function AgentIcon({ name, size = '' }) {
  const { agent } = useData();
  const icon = agent(name)?.icon;
  return (
    <span className={`agent-icon ${size}`} title={name}>
      {icon ? <img src={icon} alt="" /> : (name || '?').slice(0, 2).toUpperCase()}
    </span>
  );
}

export function AgentsRow({ agents, size = '' }) {
  const { role } = useData();
  const sorted = [...agents].sort((a, b) => ROLES.indexOf(role(a)) - ROLES.indexOf(role(b)));
  return <div className="agents-row">{sorted.map((a) => <AgentIcon key={a} name={a} size={size} />)}</div>;
}

// Foto do usuário (ou iniciais) em círculo.
export function Avatar({ username, size = 32 }) {
  const { person, admins = [] } = useData();
  const p = person(username);
  const [broken, setBroken] = useState(null); // URL da imagem que falhou ao carregar
  const initials = (p?.name || username || '?').slice(0, 2).toUpperCase();
  const showImg = p?.avatar && broken !== p.avatar;
  return (
    <span className={`avatar ${admins.includes(username) ? 'admin' : ''}`} style={{ width: size, height: size, fontSize: size * 0.34 }} title={p?.name}>
      {showImg ? <img src={p.avatar} alt="" onError={() => setBroken(p.avatar)} /> : initials}
    </span>
  );
}

// Função do agente: bolinha de 6px na cor da função.
export function RoleDot({ role }) {
  return <span className={`role-dot role-${role}`} title={role} />;
}

// Logo da função: oficial (valorant-api) para Duelista/Controlador/Iniciador/Sentinela.
// Flex não tem logo oficial, então usamos um próprio (setas cruzadas = "joga de tudo").
export function RoleIcon({ role, size = 16 }) {
  const { roleIcons = {} } = useData();
  const style = { width: size, height: size };
  if (roleIcons[role]) return <img className="role-icon" src={roleIcons[role]} alt="" title={role} style={style} />;
  if (role === 'Flex') return <Shuffle className="role-icon" size={size} strokeWidth={1.8} aria-hidden="true" />;
  return <RoleDot role={role} />;
}

export function ExtLink({ href, children }) {
  if (!isHttp(href)) return null;
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

export function ResultBadge({ match }) {
  const r = matchResult(match);
  if (!r) return <span className="badge">—</span>;
  const cls = r === 'W' ? 'win' : r === 'L' ? 'loss' : '';
  return <span className={`badge ${cls}`}>{r === 'W' ? 'Vitória' : r === 'L' ? 'Derrota' : 'Empate'}</span>;
}

// Imagem do mapa atrás do topo da página, apagada para o texto ficar legível.
export function Scene({ src, tall = false }) {
  return (
    <div className={`scene ${tall ? 'tall' : ''}`} aria-hidden="true">
      {src && <div key={src} className="scene-img" style={{ backgroundImage: `url('${src}')` }} />}
    </div>
  );
}

// Arte do agente em pé. Sem arte (ou se ela falhar), cai no ícone.
export function AgentPortrait({ name, className = '' }) {
  const { agent } = useData();
  const src = agent(name)?.portrait;
  const [broken, setBroken] = useState(null);
  return (
    <span className={className || 'portrait'}>
      {src && broken !== src
        ? <img src={src} alt="" loading="lazy" onError={() => setBroken(src)} />
        : <AgentIcon name={name} size="xl" />}
    </span>
  );
}

// Comp do time: cinco colunas iguais, com o agente em cima e o jogador embaixo.
// Os números são as médias dos campeonatos naquele mapa; sem partidas no mapa, mostra só a função.
export function CompPodium({ slots, mapId, tournaments }) {
  const { playerName, role } = useData();
  const onMap = aggregateStats((tournaments || []).flatMap((t) => t.matches).filter((m) => m.map === mapId));
  const statsOf = (s) => onMap.find((x) => x.player === s.player);
  const topAcs = Math.max(...slots.map((s) => statsOf(s)?.acs ?? -1));

  return (
    <div className="podium">
      {slots.map((s) => {
        const st = statsOf(s);
        const avg = (n) => Math.round(n / st.maps);
        return (
          <Link key={s.agent} to={`/jogadores/${s.player}`} className="podium-person">
            <span className="podium-agent">{s.agent}</span>
            <AgentPortrait name={s.agent} className="podium-art" />
            <span className="podium-name">
              <b>{playerName(s.player)}</b>
              {topAcs >= 0 && st?.acs === topAcs && <span className="podium-mvp" title="Maior ACS neste mapa">MVP</span>}
            </span>
            {st ? (
              <span className="podium-stats">
                <span className="podium-kda" title="Média de abates, mortes e assistências por mapa">{avg(st.k)} / {avg(st.d)} / {avg(st.a)}</span>
                <span>{st.acs != null ? `${st.acs} ACS` : 'sem ACS'}</span>
              </span>
            ) : <span className="podium-stats">{role(s.agent)}</span>}
          </Link>
        );
      })}
    </div>
  );
}

// Cabeçalho padrão de página: título e descrição à esquerda, ação à direita.
export function PageHead({ title, children, action }) {
  return (
    <div className="page-head">
      <div className="page-title">
        <h1>{title}</h1>
        {children && <div className="muted">{children}</div>}
      </div>
      {action}
    </div>
  );
}

// Cabeçalho de seção: título e descrição opcional, com algo à direita.
export function SecHead({ title, sub, children }) {
  return (
    <div className="sec-head">
      <div className="sec-title">
        <h2>{title}</h2>
        {sub && <div className="muted">{sub}</div>}
      </div>
      {children}
    </div>
  );
}

// "2026-10-12" vira "12 out".
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export function shortDate(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${String(d.getDate()).padStart(2, '0')} ${MESES[d.getMonth()]}`;
}

export const Loading = ({ text = 'Carregando…' }) => <div className="loading">{text}</div>;
export const Empty = ({ children }) => <div className="empty">{children}</div>;

// ---------- Modal ----------
export function Modal({ onClose, children, wide }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    // Só na abertura: foca o primeiro campo e escuta o Esc (sem refazer a cada render).
    const onKey = (e) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    ref.current?.querySelector('input:not([type=range]), select, textarea')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" ref={ref} style={wide ? { maxWidth: 820 } : undefined}>
        {children}
      </div>
    </div>
  );
}

// ---------- Toast + confirmação (via contexto) ----------
const FeedbackContext = createContext(null);

export function FeedbackProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const timer = useRef();

  const notify = useCallback((msg, isError = false) => {
    setToast({ msg, isError, key: Date.now() });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const confirm = useCallback((message) => new Promise((resolve) => setConfirmState({ message, resolve })), []);
  const answer = (v) => { confirmState.resolve(v); setConfirmState(null); };

  return (
    <FeedbackContext.Provider value={{ notify, confirm }}>
      {children}
      <div className={`toast ${toast ? 'show' : ''} ${toast?.isError ? 'err' : ''}`} role="status" aria-live="polite">
        {toast?.msg}
      </div>
      {confirmState && (
        <Modal onClose={() => answer(false)}>
          <h3>{confirmState.message}</h3>
          <div className="modal-actions">
            <button className="btn-ghost" onClick={() => answer(false)}>Cancelar</button>
            {/* Excluir e apagar são destrutivos: o botão de confirmar fica em vermelho. */}
            <button className={`btn-primary ${/^(excluir|apagar)/i.test(confirmState.message) ? 'btn-danger-solid' : ''}`} onClick={() => answer(true)}>Confirmar</button>
          </div>
        </Modal>
      )}
    </FeedbackContext.Provider>
  );
}

export const useFeedback = () => useContext(FeedbackContext);

// ---------- Carregar dados de uma URL ----------
export function useFetch(url, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    api.get(url)
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState({ data: null, error, loading: false }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, tick, ...deps]);
  return { ...state, reload: () => setTick((t) => t + 1), setData: (data) => setState((s) => ({ ...s, data })) };
}
