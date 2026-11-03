// Estatísticas de ranked do ato atual (HenrikDev): K/D, KDA, WR, HS%, ACS, ADR e agente mais jogado.
// O histórico completo vem da v4 (paginada); as armazenadas pela HenrikDev só adiantam o primeiro número.
const { cached, peek, getJson } = require('./remote');
const { henrikGet, RankError } = require('./rank');

const TTL = 10 * 60 * 1000;
const MAX_STORED_PAGES = 4; // até ~100 partidas armazenadas por consulta
const PAGE_SIZE = 25;
const HISTORY_PAGE = 10; // partidas por página da v4
const PAGES_PER_LOAD = 2; // páginas da v4 por busca, para não estourar o limite
const RESUME_MS = 70 * 1000;

// Ato atual pelo calendário da valorant-api (ex.: "V26 · ATO V").
function currentAct() {
  return cached('valorant:current-act', 6 * 60 * 60 * 1000, async () => {
    const { data } = await getJson('https://valorant-api.com/v1/seasons');
    const now = Date.now();
    const act = data.find((s) => /Act/i.test(s.type) && Date.parse(s.startTime) <= now && now <= Date.parse(s.endTime));
    if (!act) throw new Error('Ato atual não encontrado');
    const episode = data.find((s) => s.uuid === act.parentUuid);
    return {
      id: act.uuid,
      name: `${episode ? `${episode.displayName} · ` : ''}${act.displayName.replace(/^ACT\b/i, 'ATO')}`,
      start: act.startTime,
      end: act.endTime,
    };
  });
}

const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();

// Os dois formatos da HenrikDev -> { id, seasonId, startedAt, map, agent, k, d, a, hs, bs, ls, dmg, score, rounds, won }
function fromRecent(m, name, tag) {
  const p = m.players?.find((x) => same(x.name, name) && same(x.tag, tag));
  if (!p) return null;
  const team = m.teams?.find((t) => same(t.team_id, p.team_id));
  const rounds = (team?.rounds?.won ?? 0) + (team?.rounds?.lost ?? 0) || m.rounds?.length || 0;
  return {
    id: m.metadata.match_id,
    seasonId: m.metadata.season?.id,
    startedAt: m.metadata.started_at,
    map: m.metadata.map?.name,
    agent: p.agent?.name,
    k: p.stats.kills, d: p.stats.deaths, a: p.stats.assists,
    hs: p.stats.headshots, bs: p.stats.bodyshots, ls: p.stats.legshots,
    dmg: p.stats.damage?.dealt ?? 0,
    score: p.stats.score,
    rounds,
    won: team ? team.won && team.rounds.won !== team.rounds.lost : null,
    draw: team ? team.rounds.won === team.rounds.lost : false,
  };
}

function fromStored(m) {
  const s = m.stats;
  const mine = s.team?.toLowerCase();
  const other = mine === 'red' ? 'blue' : 'red';
  const us = m.teams?.[mine] ?? 0;
  const them = m.teams?.[other] ?? 0;
  return {
    id: m.meta.id,
    seasonId: m.meta.season?.id,
    startedAt: m.meta.started_at,
    map: m.meta.map?.name,
    agent: s.character?.name,
    k: s.kills, d: s.deaths, a: s.assists,
    hs: s.shots?.head ?? 0, bs: s.shots?.body ?? 0, ls: s.shots?.leg ?? 0,
    dmg: s.damage?.made ?? 0,
    score: s.score,
    rounds: us + them,
    won: us > them,
    draw: us === them,
  };
}

// O histórico da v4 é o completo, mas cada página gasta cerca de 11 do limite de 30 por minuto da HenrikDev.
// As armazenadas são baratas, porém incompletas: dão só o número inicial, na primeira busca.
// Por isso a v4 é lida aos poucos e o que já veio fica guardado: partida encerrada não muda.
async function loadMatches(region, name, tag, act, prev) {
  const byId = new Map((prev?.list || []).map((x) => [x.id, x]));
  const n = encodeURIComponent(name);
  const t = encodeURIComponent(tag);

  const historyPage = async (start) => {
    const res = await henrikGet(`/v4/matches/${region}/pc/${n}/${t}?mode=competitive&size=${HISTORY_PAGE}&start=${start}`);
    const list = (res.data || []).map((m) => fromRecent(m, name, tag)).filter(Boolean);
    const fresh = list.filter((x) => !byId.has(x.id)).length;
    for (const x of list) byId.set(x.id, x); // a v4 tem o resultado oficial: substitui o que veio das armazenadas
    const oldest = res.data?.[res.data.length - 1]?.metadata?.started_at;
    return { size: res.data?.length || 0, fresh, reachedActStart: !res.data?.length || (oldest && oldest < act.start) };
  };

  if (!prev) {
    for (let page = 1; page <= MAX_STORED_PAGES; page++) {
      const res = await henrikGet(`/v1/stored-matches/${region}/${n}/${t}?mode=competitive&page=${page}&size=${PAGE_SIZE}`);
      const list = (res.data || []).map(fromStored);
      for (const x of list) if (!byId.has(x.id)) byId.set(x.id, x);
      const oldest = list[list.length - 1]?.startedAt;
      if (!list.length || !res.results?.after || (oldest && oldest < act.start)) break;
    }
  }

  const first = await historyPage(0);
  // Página inteira de partidas novas: pode haver um buraco até o que já estava guardado.
  let complete = !!prev?.complete && first.fresh < HISTORY_PAGE;
  let nextStart = complete ? 0 : prev?.nextStart || HISTORY_PAGE;
  if (first.reachedActStart || first.size < HISTORY_PAGE) complete = true;

  for (let page = 1; !complete && page < PAGES_PER_LOAD; page++) {
    let res;
    try {
      res = await historyPage(nextStart);
    } catch (e) {
      if (e instanceof RankError) break; // limite da API: continua na próxima busca
      throw e;
    }
    nextStart += HISTORY_PAGE;
    if (res.reachedActStart) complete = true;
  }

  return {
    fetchedAt: new Date().toISOString(),
    partial: !complete,
    complete,
    nextStart,
    list: [...byId.values()].filter((x) => x.seasonId === act.id),
  };
}

// Enquanto o histórico não termina de chegar, volta a buscar quando o limite da API libera.
const resuming = new Set();
function resumeLater(key, load) {
  if (resuming.has(key)) return;
  resuming.add(key);
  setTimeout(async () => {
    resuming.delete(key);
    try {
      const value = await cached(key, TTL, load, true);
      if (value.partial) resumeLater(key, load);
    } catch (e) {
      console.warn(`[act] ${key}: ${e.message}`);
    }
  }, RESUME_MS).unref();
}

function summarize(matches) {
  const sum = (f) => matches.reduce((acc, m) => acc + (f(m) || 0), 0);
  const k = sum((m) => m.k), d = sum((m) => m.d), a = sum((m) => m.a);
  const shots = sum((m) => m.hs + m.bs + m.ls);
  const rounds = sum((m) => m.rounds);
  const wins = matches.filter((m) => m.won).length;
  const draws = matches.filter((m) => m.draw).length;
  const losses = matches.length - wins - draws;
  const n = matches.length;
  const round2 = (x) => Math.round(x * 100) / 100;
  return {
    matches: n, wins, losses, draws,
    winRate: n ? Math.round((wins / n) * 100) : null,
    kills: k, deaths: d, assists: a,
    kd: d ? round2(k / d) : k,
    kda: d ? round2((k + a) / d) : k + a,
    perMatch: n ? { k: round2(k / n), d: round2(d / n), a: round2(a / n) } : null,
    hsPct: shots ? Math.round((sum((m) => m.hs) / shots) * 100) : null,
    acs: rounds ? Math.round(sum((m) => m.score) / rounds) : null,
    adr: rounds ? Math.round(sum((m) => m.dmg) / rounds) : null,
  };
}

// { act, ...resumo, topAgent: { name, ...resumo }, agents: [...top 3] } ou { error }
async function getActStats({ riotId, region }, force = false) {
  const [name, tag] = riotId.split('#');
  try {
    const act = await currentAct();
    const key = `act:${act.id}:${region}:${riotId.toLowerCase()}`;
    const load = () => loadMatches(region, name, tag, act, peek(key));
    const { fetchedAt, partial, list: matches } = await cached(key, TTL, load, force);
    if (partial) resumeLater(key, load);
    const byAgent = {};
    for (const m of matches) (byAgent[m.agent] ||= []).push(m);
    const agents = Object.entries(byAgent)
      .map(([agent, list]) => ({ name: agent, ...summarize(list) }))
      .sort((x, y) => y.matches - x.matches || y.kd - x.kd);
    return { act, ...summarize(matches), topAgent: agents[0] || null, agents: agents.slice(0, 3), partial: !!partial, updatedAt: fetchedAt };
  } catch (e) {
    return { error: e instanceof RankError ? e.message : 'Não foi possível buscar as estatísticas agora' };
  }
}

module.exports = { getActStats };
