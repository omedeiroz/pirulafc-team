import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data.jsx';
import { CompPodium, Loading, Scene, useFetch } from '../components/ui.jsx';
import { latestByMap, readLastMap, record } from '../utils.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Um mapa por vez ocupa a tela; a barra do topo troca o cenário e a comp.
export default function Maps() {
  const { maps } = useData();
  const { data: teamComps, loading } = useFetch('/api/team-comps');
  const tournaments = useFetch('/api/tournaments');
  const [picked, setPicked] = useState(readLastMap);
  const current = latestByMap(teamComps || []);

  const byName = (a, b) => a.name.localeCompare(b.name);
  const on = maps.filter((m) => m.inRotation).sort(byName);
  const off = maps.filter((m) => !m.inRotation).sort(byName);
  // Último mapa aberto; sem ele, o primeiro da rotação que já tem comp.
  const selected = on.find((m) => m.id === picked) || on.find((m) => current[m.id]) || on[0];

  // Partidas do time em cada mapa, para o win rate.
  const matchesOf = {};
  for (const t of tournaments.data || []) for (const m of t.matches) if (m.map) (matchesOf[m.map] ||= []).push(m);

  if (!selected) return <Loading />;
  const comp = current[selected.id];
  const rec = record(matchesOf[selected.id] || []);

  const hint = (m) => {
    if (loading) return '';
    if (!current[m.id]) return 'sem comp';
    const { wr } = record(matchesOf[m.id] || []);
    return wr != null ? `${wr}%` : '';
  };

  return (
    <div className="lobby">
      <Scene src={selected.splash} tall />
      <h1 className="sr-only">Mapas da rotação</h1>
      <div className="lobby-maps" role="group" aria-label="Mapas da rotação">
        {on.map((m) => (
          <button key={m.id} type="button" className={`lobby-map ${m === selected ? 'active' : ''}`}
            aria-pressed={m === selected} onClick={() => setPicked(m.id)}>
            <span>{m.name}</span>{m !== selected && <small>{hint(m)}</small>}
          </button>
        ))}
      </div>

      <section className="lobby-comp" aria-live="polite">
        {loading ? <Loading /> : comp ? (
          <CompPodium slots={comp.slots} mapId={selected.id} tournaments={tournaments.data} />
        ) : (
          <div className="lobby-empty">
            <p>{selected.name} ainda não tem comp. Veja o que os times pro usam e monte a do time.</p>
            <Link className="btn btn-primary" to={`/mapas/${selected.id}`}>Definir comp</Link>
          </div>
        )}
      </section>

      <div className="lobby-foot">
        {comp && (
          <div>
            <b>{comp.name || 'Comp padrão'}</b>
            <div className="muted">
              {rec.wr != null ? `${plural(rec.w, 'vitória', 'vitórias')} e ${plural(rec.l, 'derrota', 'derrotas')}` : 'Nenhuma partida registrada'}
            </div>
          </div>
        )}
        {off.length > 0 && (
          <p className="lobby-off">
            Fora da rotação: {off.map((m, i) => <span key={m.id}>{i > 0 && ', '}<Link to={`/mapas/${m.id}`}>{m.name}</Link></span>)}
          </p>
        )}
        {comp && <Link className="btn btn-primary" to={`/mapas/${selected.id}`}>Abrir {selected.name}</Link>}
      </div>
    </div>
  );
}
