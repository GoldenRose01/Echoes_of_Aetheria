// Bot e consiglio mosse. Usa solo le azioni legali del motore: non può barare.

import { BOT_NOISE } from './constants.js';
import { legalActions, currentPlayer, cardPower, progressGain, completesWith } from './engine.js';

const DISTORTION_SCORE = {
  reduceCatalyst: 0.7,
  reduceOpp: 0.7,
  freeChannel1: 0.9,
  peek3DrawOne: 0.6,
};

export function scoreAction(state, action) {
  if (action.type === 'draw') {
    return currentPlayer(state).hand.length <= 2 ? 1.2 : 0.4;
  }
  if (action.type === 'distortion') {
    const card = currentPlayer(state).hand.find((c) => c.id === action.cardId);
    return DISTORTION_SCORE[card?.effect] ?? 0.5;
  }
  if (action.type === 'channel') {
    const card = currentPlayer(state).hand.find((c) => c.id === action.cardId);
    const node = state.nodes.find((nd) => nd.id === action.nodeId);
    if (!card || !node) return -Infinity;
    const gain = progressGain(state, node, card);
    if (gain === 0) return 0.15 + cardPower(state, card) * 0.01;
    return gain + (completesWith(state, node, card) ? 2.5 : 0) + cardPower(state, card) * 0.05;
  }
  return 0;
}

export function describeAction(state, action) {
  const p = currentPlayer(state);
  if (action.type === 'draw') return 'Pesca 1 carta';
  const card = p.hand.find((c) => c.id === action.cardId);
  if (action.type === 'distortion') return `Lancia ${card?.name}`;
  if (action.type === 'channel') {
    const node = state.nodes.find((nd) => nd.id === action.nodeId);
    return `Incanala ${card?.name} su ${node?.name}`;
  }
  return 'Passa';
}

// Ordina tutte le azioni legali dalla migliore. Il rumore sposta solo le scelte vicine.
export function rankActions(state, rng = Math.random, noise = 0) {
  return legalActions(state)
    .map((a) => ({ action: a, score: scoreAction(state, a) + rng() * noise }))
    .sort((a, b) => b.score - a.score);
}

export function chooseAction(state, rng = Math.random) {
  const p = currentPlayer(state);
  const ranked = rankActions(state, rng, BOT_NOISE[p.difficulty] ?? BOT_NOISE.normal);
  return ranked.length ? ranked[0].action : { type: 'pass' };
}

// Consiglio per il giocatore fisico: le prime tre mosse, senza rumore.
export function suggestMoves(state, count = 3) {
  return rankActions(state, Math.random, 0).slice(0, count);
}
