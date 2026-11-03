import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Empty, ExtLink, Loading, PageHead, useFetch } from '../components/ui.jsx';
import { TournamentForm } from '../components/Forms.jsx';
import { fmtRange, record } from '../utils.js';

// "1º lugar" em verde, "Top N" em azul e o resto neutro.
export const placementClass = (p) => (/^(1|campe)/i.test(p || '') ? 'on' : /^top/i.test(p || '') ? 'doing' : '');

export default function Tournaments() {
  const navigate = useNavigate();
  const { data: list, loading } = useFetch('/api/tournaments');
  const [creating, setCreating] = useState(false);

  if (loading && !list) return <Loading />;
  const all = list.flatMap((t) => t.matches);
  const rec = record(all);

  return (
    <>
      <PageHead eyebrow={`Histórico · ${new Date().getFullYear()}`} title="Campeonatos"
        action={<button className="btn-primary" onClick={() => setCreating(true)}>Novo campeonato</button>}>
        Todos os campeonatos que o time jogou.
      </PageHead>

      <div className="kpis">
        <div className="kpi"><b>{list.length}</b><span>Campeonatos</span></div>
        <div className="kpi"><b>{all.length}</b><span>Mapas jogados</span></div>
        <div className="kpi"><b>{rec.w}-{rec.l}</b><span>V – D</span></div>
        <div className="kpi"><b>{rec.wr != null ? `${rec.wr}%` : '—'}</b><span>Win rate</span></div>
      </div>

      {!list.length ? <Empty>Nenhum campeonato cadastrado ainda. Clique em "Novo campeonato".</Empty> : (
        <div className="table-wrap">
          <table className="tour-table">
            <colgroup><col style={{ width: '40%' }} /><col style={{ width: 130 }} /><col /><col style={{ width: 110 }} /><col style={{ width: 60 }} /><col style={{ width: 60 }} /><col style={{ width: 70 }} /></colgroup>
            <thead>
              <tr><th>Campeonato</th><th>Data</th><th>Organizador</th><th>Colocação</th><th className="num">Mapas</th><th className="num">V-D</th><th>Link</th></tr>
            </thead>
            <tbody>
              {list.map((t) => {
                const r = record(t.matches);
                return (
                  <tr key={t.id} className="clickable" onClick={(e) => !e.target.closest('a') && navigate(`/campeonatos/${t.id}`)}>
                    <td style={{ fontWeight: 500 }}>{t.name}</td>
                    <td className="date">{fmtRange(t.startDate, t.endDate)}</td>
                    <td className="muted">{t.organizer}</td>
                    <td>{t.placement && <span className={`badge ${placementClass(t.placement)}`}>{t.placement}</span>}</td>
                    <td className="num">{t.matches.length}</td>
                    <td className="num">{r.w}-{r.l}</td>
                    <td><ExtLink href={t.link}>Abrir ↗</ExtLink></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {creating && (
        <TournamentForm onClose={() => setCreating(false)} onSaved={(t) => navigate(`/campeonatos/${t.id}`)} />
      )}
    </>
  );
}
