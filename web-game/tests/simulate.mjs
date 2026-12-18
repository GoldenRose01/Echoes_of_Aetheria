// Simula partite di soli bot e verifica due cose a ogni passo:
//  1. il numero totale di carte resta 45;
//  2. ogni partita finisce entro il limite di turni.
// Esegui con: npm test   (dalla cartella web-game)

import { createGame, applyAction, countCards, ALL_CARD_COUNT } from '../src/rules/engine.js';
import { chooseAction } from '../src/rules/bot.js';
import { MAX_TURNS } from '../src/rules/constants.js';

// Generatore pseudo-casuale con seme: così ogni esecuzione è ripetibile.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GAMES_PER_SIZE = 30;
let failures = 0;
const stats = { finished: 0, fallback: 0, shared: 0, effectsSeen: new Map() };

for (const size of [2, 3, 4]) {
  for (let g = 0; g < GAMES_PER_SIZE; g++) {
    const seed = size * 1000 + g;
    const rng = mulberry32(seed);
    const quick = g % 3 === 0 && size === 2;
    const state = createGame({
      players: Array.from({ length: size }, (_, i) => ({ name: `Bot ${i + 1}`, type: 'bot', difficulty: ['easy', 'normal', 'hard'][i % 3] })),
      quick,
      rng,
    });

    let steps = 0;
    while (!state.over && steps < 20000) {
      const before = countCards(state);
      if (before !== ALL_CARD_COUNT) {
        console.error(`FAIL size=${size} seed=${seed}: carte ${before} invece di ${ALL_CARD_COUNT} al passo ${steps}`);
        failures++;
        break;
      }
      const action = chooseAction(state, rng);
      const res = action.type === 'pass' ? applyAction(state, { type: 'pass' }) : applyAction(state, action);
      if (!res.ok) {
        // Un'azione scelta dal bot deve sempre essere legale: se non lo è, è un bug.
        console.error(`FAIL size=${size} seed=${seed}: azione non valida ${JSON.stringify(action)} → ${res.message}`);
        failures++;
        break;
      }
      for (const line of state.log.slice(-3)) {
        const key = line.split(':')[1]?.trim().split(' ')[0] ?? line;
        stats.effectsSeen.set(key, (stats.effectsSeen.get(key) ?? 0) + 1);
      }
      steps++;
    }

    if (countCards(state) !== ALL_CARD_COUNT) {
      console.error(`FAIL size=${size} seed=${seed}: carte finali ${countCards(state)}`);
      failures++;
    }
    if (!state.over) {
      console.error(`FAIL size=${size} seed=${seed}: partita non finita dopo ${steps} passi (turno ${state.turn}, limite ${MAX_TURNS})`);
      failures++;
      continue;
    }
    stats.finished++;
    if (state.fallback) stats.fallback++;
    if (state.winners.length > 1) stats.shared++;
  }
}

console.log(`Partite finite: ${stats.finished}`);
console.log(`Chiuse per fallback (tutti i Nodi o stallo): ${stats.fallback}`);
console.log(`Vittorie condivise: ${stats.shared}`);
if (failures) {
  console.error(`\n${failures} controlli falliti.`);
  process.exit(1);
}
console.log('Tutti i controlli sono passati: carte sempre 45, partite finite, azioni sempre legali.');
