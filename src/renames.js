// Aplica as trocas de username de users.js (RENAMED) nos dados já salvos.
// Roda ao subir o servidor e ao importar backup. Quando não há nada para trocar, não muda nada.
const { RENAMED } = require('./users');

const USER_FIELDS = ['player', 'createdBy', 'updatedBy', 'confirmedBy', 'officialBy'];

function walk(node) {
  if (Array.isArray(node)) return node.forEach(walk);
  if (!node || typeof node !== 'object') return;
  for (const k of USER_FIELDS) if (RENAMED[node[k]]) node[k] = RENAMED[node[k]];
  Object.values(node).forEach(walk);
}

function renameUsers(data) {
  for (const obj of [data.profiles, data.passwords, data.tempPasswords]) {
    for (const [from, to] of Object.entries(RENAMED)) {
      if (!obj || !(from in obj)) continue;
      if (!(to in obj)) obj[to] = obj[from];
      delete obj[from];
    }
  }
  walk([data.customComps, data.teamComps, data.tournaments, data.strategies]);
  return data;
}

module.exports = { renameUsers };
