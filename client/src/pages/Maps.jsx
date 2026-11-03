import { Link } from 'react-router-dom';
import { useData } from '../data.jsx';
import { AgentIcon, Loading, PageHead, shortDate, useFetch } from '../components/ui.jsx';
import { latestByMap, record } from '../utils.js';

export default function Maps() {
  const { maps } = useData();
  const { data: teamComps, loading } = useFetch('/api/team-comps');
  const tournaments = useFetch('/api/tournaments');
  const current = latestByMap(teamComps || []);

  const byName = (a, b) => a.name.localeCompare(b.name);
  const on = maps.filter((m) => m.inRotation).sort(byName);
  const off = maps.filter((m) => !m.inRotation).sort(byName);
  const defined = on.filter((m) => current[m.id]).length;

  // Partidas do time em cada mapa, para o WR e o total de jogos do card.
  const matchesOf = {};
  for (const t of tournaments.data || []) for (const m of t.matches) if (m.map) (matchesOf[m.map] ||= []).push(m);

  const card = (m) => {
    const comp = current[m.id];
    const games = matchesOf[m.id] || [];
    const { wr } = record(games);
    return (
      <Link key={m.id} to={`/mapas/${m.id}`} className="map-card">
        <div className="map-top">
          {m.splash && <div className="map-top-img" style={{ backgroundImage: `url('${m.splash}')` }} />}
          <h3>{m.name}</h3>
          {!loading && !comp && <span className="map-tag">NOVO</span>}
          {comp && wr != null && <span className="map-tag">WR {wr}%</span>}
        </div>
        <div className="map-body">
          {loading ? <span className="loading small">Carregando…</span> : comp ? (
            <>
              <span className="eyebrow">{['Comp', shortDate(comp.confirmedAt), `${games.length} ${games.length === 1 ? 'jogo' : 'jogos'}`].filter(Boolean).join(' · ')}</span>
              <div className="agents-row">{comp.slots.map((s) => <AgentIcon key={s.agent} name={s.agent} />)}</div>
            </>
          ) : (
            <>
              <span className="eyebrow">Sem comp definida</span>
              <span className="badge red">Definir comp →</span>
            </>
          )}
        </div>
      </Link>
    );
  };

  return (
    <>
      <PageHead eyebrow={`Map pool · ${on.length} mapas na rotação`} title="Mapas e comps"
        action={(
          <div className="pool-count">
            <b>{defined}<span>/{on.length}</span></b>
            <span className="eyebrow">Comps definidas</span>
          </div>
        )}>
        Escolha um mapa para ver o meta e definir a comp do time.
      </PageHead>
      {on.length ? <div className="maps-grid">{on.map(card)}</div> : <Loading />}
      {off.length > 0 && (
        <div className="maps-off">
          <span className="eyebrow">Fora da rotação</span>
          <div className="maps-off-list">
            {off.map((m) => (
              <Link key={m.id} to={`/mapas/${m.id}`} className="map-chip">
                <span style={m.splash ? { backgroundImage: `url('${m.splash}')` } : undefined} />
                <span>{m.name}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
