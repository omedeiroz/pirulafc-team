import { Link } from 'react-router-dom';
import { useData } from '../data.jsx';
import { AgentIcon, Avatar, Empty, Loading, PageHead, SecHead, useFetch } from '../components/ui.jsx';
import StatsTable from '../components/StatsTable.jsx';
import { RankBadge } from '../components/Rank.jsx';
import { aggregateStats, latestByMap, record } from '../utils.js';

export default function Players() {
  const { players, staff = [], admins = [], maps, mapName, playerName } = useData();
  const tournaments = useFetch('/api/tournaments');
  const teamComps = useFetch('/api/team-comps');

  if (!tournaments.data || !teamComps.data) return <Loading />;

  const matches = tournaments.data.flatMap((t) => t.matches);
  const current = latestByMap(teamComps.data);
  const rotation = maps.filter((m) => m.inRotation).sort((a, b) => a.name.localeCompare(b.name));

  const byMap = {};
  for (const m of matches) if (m.map) (byMap[m.map] ||= []).push(m);

  const stats = aggregateStats(matches);
  const kdOf = (u) => stats.find((x) => x.player === u)?.kd;
  const person = (p, pill) => {
    const kd = kdOf(p.username);
    return (
      <Link key={p.username} to={`/jogadores/${p.username}`} className="lineup-card">
        <div className="lineup-top">
          <Avatar username={p.username} size={40} />
          {pill || (admins.includes(p.username) && <span className="eyebrow">Admin</span>)}
        </div>
        <div>
          <div className="lineup-name">{p.name}</div>
          <div className="lineup-roles">{p.roles.join(', ')}</div>
        </div>
        <div className="lineup-foot">
          <b>{kd != null ? kd.toFixed(2) : '—'}</b>
          {!pill && <RankBadge username={p.username} compact />}
        </div>
      </Link>
    );
  };

  return (
    <>
      <PageHead eyebrow={`Line-up · ${players.length} players`} title="Jogadores">
        Quem joga o quê em cada mapa e as estatísticas somando todos os campeonatos.
      </PageHead>

      <div className="lineup">
        {players.map((p) => person(p))}
        {staff.map((s) => person(s, <span className="badge red">{s.role === 'coach' ? 'Coach' : s.role}</span>))}
      </div>

      <section className="section">
        <span className="eyebrow">Agentes por mapa · comps atuais</span>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th style={{ width: 140 }}>Player</th>{rotation.map((m) => <th key={m.id}><Link to={`/mapas/${m.id}`}>{m.name}</Link></th>)}</tr>
            </thead>
            <tbody>
              {players.map((p) => (
                <tr key={p.username}>
                  <td>
                    <Link to={`/jogadores/${p.username}`} className="row" style={{ flexWrap: 'nowrap', color: 'inherit', fontWeight: 500 }}>
                      <Avatar username={p.username} size={24} />{p.name}
                    </Link>
                  </td>
                  {rotation.map((m) => {
                    const comp = current[m.id];
                    const slot = comp?.slots.find((s) => s.player === p.username);
                    if (!comp) return <td key={m.id} className="cell-off">—</td>;
                    if (!slot) return <td key={m.id} className="cell-off">banco</td>;
                    return <td key={m.id}><div className="cell-agent"><AgentIcon name={slot.agent} size="sm" />{slot.agent}</div></td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <SecHead eyebrow="Estatísticas gerais">
          <span className="small muted">{matches.length} mapas em {tournaments.data.length} campeonatos</span>
        </SecHead>
        <StatsTable rows={stats} />
      </section>

      <section className="section">
        <span className="eyebrow">Desempenho por mapa</span>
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
