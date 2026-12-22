import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useData } from '../data.jsx';
import { Empty, Loading, PageHead, shortDate, useFetch } from '../components/ui.jsx';
import { BoardCanvas } from '../components/Board.jsx';
import { SIDE_LABEL } from './StrategyEditor.jsx';

export default function Strategies() {
  const { id: mapId } = useParams();
  const { map: getMap, playerName } = useData();
  const map = getMap(mapId);
  const list = useFetch(`/api/maps/${mapId}/strategies`);
  const board = useFetch(`/api/maps/${mapId}/board`);
  const [side, setSide] = useState('all');
  const [picked, setPicked] = useState(null);

  if (!map) return <Empty>Mapa não encontrado. <Link to="/mapas">Voltar</Link></Empty>;

  const items = (list.data || []).filter((s) => side === 'all' || s.side === side);
  const official = items.filter((s) => s.official);
  const others = items.filter((s) => !s.official);

  const selected = items.find((s) => s.id === picked) || official[0] || others[0];

  const row = (s) => (
    <button key={s.id} type="button" className={`strat-row ${s === selected ? 'active' : ''}`} aria-pressed={s === selected} onClick={() => setPicked(s.id)}>
      <span className="strat-row-name">{s.name}</span>
      <span className="muted">{[SIDE_LABEL[s.side], ...s.tags, `${s.phases.length} ${s.phases.length > 1 ? 'fases' : 'fase'}`].join(', ')}</span>
    </button>
  );

  return (
    <>
      <Link className="back" to={`/mapas/${mapId}`}>{map.name}</Link>
      <PageHead title={`Estratégias de ${map.name}`}
        action={<Link className="btn btn-primary" to={`/mapas/${mapId}/estrategias/nova`}>Nova estratégia</Link>}>
        Escolha uma jogada para ver no minimapa.
      </PageHead>

      <div className="segmented" role="tablist">
        {[['all', 'Todas'], ['atk', 'Ataque'], ['def', 'Defesa']].map(([k, label]) => (
          <button key={k} role="tab" aria-selected={side === k} className={side === k ? 'active' : ''} onClick={() => setSide(k)}>
            {label}
          </button>
        ))}
      </div>

      {list.loading && !list.data ? <Loading /> : !items.length ? (
        <Empty>Nenhuma estratégia{side !== 'all' ? ` de ${SIDE_LABEL[side].toLowerCase()}` : ''} ainda. Crie a primeira em "Nova estratégia".</Empty>
      ) : (
        <div className="strat-browser">
          <div className="strat-list">
            {official.length > 0 && <><h2 className="list-label">Padrão do time</h2>{official.map(row)}</>}
            {others.length > 0 && <><h2 className="list-label">{official.length ? 'Outras' : 'Do time'}</h2>{others.map(row)}</>}
          </div>
          <div className="strat-view" aria-live="polite">
            <div className="board-wrap">
              {board.data && (
                <BoardCanvas key={selected.id} minimap={board.data.minimap} callouts={board.data.callouts} items={selected.phases[0]?.items || []}
                  rotated={selected.rotated} showCallouts={false} readOnly />
              )}
            </div>
            <div className="strat-view-foot">
              <div>
                {(selected.phases[0]?.note || selected.notes) && <p className="strat-note">{selected.phases[0]?.note || selected.notes}</p>}
                <div className="muted">Por {playerName(selected.createdBy)} em {shortDate(selected.updatedAt || selected.createdAt)}</div>
              </div>
              <Link className="btn btn-primary" to={`/mapas/${mapId}/estrategias/${selected.id}`}>Abrir jogada</Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
