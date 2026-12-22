import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Empty, ExtLink, Loading, PageHead, useFetch } from '../components/ui.jsx';
import { TournamentForm } from '../components/Forms.jsx';
import { fmtRange, record } from '../utils.js';

export default function Tournaments() {
  const navigate = useNavigate();
  const { data: list, loading } = useFetch('/api/tournaments');
  const [creating, setCreating] = useState(false);

  if (loading && !list) return <Loading />;
  const all = list.flatMap((t) => t.matches);
  const rec = record(all);

  return (
    <>
      <PageHead title="Campeonatos"
        action={<button className="btn-primary" onClick={() => setCreating(true)}>Novo campeonato</button>}>
        {rec.wr != null
          ? `${rec.w} ${rec.w === 1 ? 'vitória' : 'vitórias'} e ${rec.l} ${rec.l === 1 ? 'derrota' : 'derrotas'} em ${all.length} ${all.length === 1 ? 'mapa' : 'mapas'}, ${rec.wr}% de win rate.`
          : 'Todos os campeonatos que o time jogou.'}
      </PageHead>

      {!list.length ? <Empty>Nenhum campeonato cadastrado ainda. Clique em "Novo campeonato".</Empty> : (
        <div className="tour-list">
          {list.map((t) => {
            const r = record(t.matches);
            return (
              <div key={t.id} className="tour-row">
                <div className="tour-main">
                  <Link className="tour-name" to={`/campeonatos/${t.id}`}>{t.name}</Link>
                  <div className="muted">{[t.organizer, fmtRange(t.startDate, t.endDate)].filter(Boolean).join(', ')}</div>
                </div>
                <span className="tour-place">{t.placement}</span>
                <span className="tour-rec muted">{t.matches.length ? `${r.w} V, ${r.l} D` : 'Sem partidas'}</span>
                <span className="tour-link"><ExtLink href={t.link}>Página</ExtLink></span>
              </div>
            );
          })}
        </div>
      )}

      {creating && (
        <TournamentForm onClose={() => setCreating(false)} onSaved={(t) => navigate(`/campeonatos/${t.id}`)} />
      )}
    </>
  );
}
