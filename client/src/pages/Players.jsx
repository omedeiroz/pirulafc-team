import { Link } from 'react-router-dom';
import { useData } from '../data.jsx';
import { AgentIcon, AgentPortrait, Avatar, Empty, Loading, PageHead, SecHead, useFetch } from '../components/ui.jsx';
import StatsTable from '../components/StatsTable.jsx';
import { RankBadge } from '../components/Rank.jsx';
import { aggregateStats, latestByMap, record } from '../utils.js';

export default function Players() {
  const { players, staff = [], maps, mapName, playerName } = useData();
  const tournaments = useFetch('/api/tournaments');
  const teamComps = useFetch('/api/team-comps');

  if (!tournaments.data || !teamComps.data) return <Loading />;

  const matches = tournaments.data.flatMap((t) => t.matches);
  const current = latestByMap(teamComps.data);
  const rotation = maps.filter((m) => m.inRotation).sort((a, b) => a.name.localeCompare(b.name));

  const byMap = {};
  for (const m of matches) if (m.map) (byMap[m.map] ||= []).push(m);

  const stats = aggregateStats(matches);
  const statsOf = (u) => stats.find((x) => x.player === u);
  // Agentes do jogador: os mais jogados nos campeonatos; sem partidas, os das comps atuais; por fim, os favoritos.
  const agentsOf = (p) => {
    const played = statsOf(p.username)?.topAgents || [];
    if (played.length) return played.slice(0, 4);
    const inComps = rotation.map((m) => current[m.id]?.slots.find((s) => s.player === p.username)?.agent).filter(Boolean);
    return [...new Set(inComps.length ? inComps : p.favoriteAgents)].slice(0, 4);
  };

  const person = (p) => {
    const kd = statsOf(p.username)?.kd;
    const agents = agentsOf(p);
    return (
      <Link key={p.username} to={`/jogadores/${p.username}`} className="lineup-person">
        {agents.length ? <AgentPortrait name={agents[0]} /> : <span className="portrait"><Avatar username={p.username} size={112} /></span>}
        <span className="lineup-line"><b>{p.name}</b><b>{kd != null ? kd.toFixed(2) : '—'}</b></span>
        <span className="lineup-line muted"><span>{p.roles.join(', ') || 'Sem função'}</span><span>K/D</span></span>
        {p.riotId && <RankBadge username={p.username} compact />}
        {agents.length > 0 && <span className="agents-row">{agents.map((a) => <AgentIcon key={a} name={a} />)}</span>}
      </Link>
    );
  };

  return (
    <>
      <PageHead title="Jogadores">
        Números somados de {matches.length} {matches.length === 1 ? 'mapa' : 'mapas'} em {tournaments.data.length} {tournaments.data.length === 1 ? 'campeonato' : 'campeonatos'}.
      </PageHead>

      <div className="lineup">{players.map(person)}</div>
      {staff.length > 0 && (
        <div className="staff-row">
          {staff.map((s) => (
            <Link key={s.username} to={`/jogadores/${s.username}`}>
              <Avatar username={s.username} size={40} /><span><b>{s.name}</b><br /><span className="muted">{s.role === 'coach' ? 'Coach' : s.role}</span></span>
            </Link>
          ))}
        </div>
      )}

      <section className="section">
        <SecHead title="Quem joga de quê" sub="Comps atuais de cada mapa" />
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Mapa</th>{players.map((p) => <th key={p.username}>{p.name}</th>)}</tr>
            </thead>
            <tbody>
              {rotation.map((m) => {
                const comp = current[m.id];
                return (
                  <tr key={m.id}>
                    <td><Link className="strong-link" to={`/mapas/${m.id}`}>{m.name}</Link></td>
                    {players.map((p) => {
                      const slot = comp?.slots.find((s) => s.player === p.username);
                      if (!slot) return <td key={p.username} className="cell-off">{comp ? 'banco' : 'sem comp'}</td>;
                      return <td key={p.username}><div className="cell-agent"><AgentIcon name={slot.agent} />{slot.agent}</div></td>;
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <SecHead title="Números gerais" />
        <StatsTable rows={stats} />
      </section>

      <section className="section">
        <SecHead title="Desempenho por mapa" />
        {!Object.keys(byMap).length ? <Empty>Registre partidas nos campeonatos para ver os dados por mapa.</Empty> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Mapa</th><th className="num">Jogos</th><th className="num">V-D</th><th className="num">Win rate</th><th className="num">Saldo rounds</th><th>Melhor K/D</th></tr>
              </thead>
              <tbody>
                {Object.entries(byMap).map(([map, ms]) => {
                  const r = record(ms);
                  const best = aggregateStats(ms)[0];
                  return (
                    <tr key={map}>
                      <td style={{ fontWeight: 500 }}>{mapName(map)}</td>
                      <td className="num">{ms.length}</td>
                      <td className="num">{r.w}-{r.l}</td>
                      <td className="num">{r.wr != null ? `${r.wr}%` : '—'}</td>
                      <td className="num">{r.rounds > 0 ? '+' : ''}{r.rounds}</td>
                      <td>{best ? `${playerName(best.player)} (${best.kd.toFixed(2)})` : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
