// Motore di gioco: stato, azioni, effetti, stabilizzazione, vittoria.
// Nessun DOM qui: le funzioni modificano lo stato passato e restituiscono { ok, message }.

import { NODES, CATALYSTS, DISTORTIONS, ELEMENTS } from '../data.js';
import * as K from './constants.js';

// ---------- utilità ----------

export function shuffle(list, rng = Math.random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const pickMax = (list, score) => {
  let best = null;
  let bestScore = -Infinity;
  for (const item of list) {
    const s = score(item);
    if (s > bestScore) { best = item; bestScore = s; }
  }
  return best;
};

const log = (state, text) => state.log.push(text);

// ---------- carte ----------

function makeCard(def) {
  return {
    id: def.id,
    name: def.name,
    type: def.type,
    kind: def.kind ?? null,
    homeElement: def.element,
    element: def.element,
    base: def.power,
    effect: def.effect,
    text: def.text,
    flavour: def.flavour,
    owner: null,
    turnPlayed: -1,   // turno globale in cui è stata incanalata
    turnBonus: -1,    // turno in cui vale +1 (C10, C24)
    bonus: 0,         // +1 permanenti (D01)
    reduce: 0,        // riduzioni subite (D02, C27)
    majBonus: 0,      // +1 solo per la maggioranza (C17)
    guardUntil: -1,   // fino a quale turno globale è protetta
    guardOpponentsOnly: false,
  };
}

// Una carta che torna nel mazzo o negli scarti perde tutti gli effetti sul tavolo.
function resetCard(card) {
  card.element = card.homeElement;
  card.owner = null;
  card.turnPlayed = -1;
  card.turnBonus = -1;
  card.bonus = 0;
  card.reduce = 0;
  card.majBonus = 0;
  card.guardUntil = -1;
  card.guardOpponentsOnly = false;
  return card;
}

export function cardPower(state, card) {
  if (card.type !== 'catalyst') return 0;
  let p = card.base + card.bonus - card.reduce;
  if (card.turnBonus === state.turn) p += 1;
  return Math.max(1, p);
}

export function majorityValue(state, card) {
  let v = cardPower(state, card) + card.majBonus;
  if (card.effect === 'sealMajority' && card.turnPlayed === state.turn) v += 1;
  return v;
}

// Protezione: una carta bloccata non può essere spostata né ridotta da chi non la può toccare.
export function blockedFor(state, card, pid) {
  if (card.guardUntil <= state.turn) return false;
  return card.guardOpponentsOnly ? card.owner !== pid : true;
}

// ---------- nodi ----------

export const openNodes = (state) => state.nodes.filter((n) => !n.closed);
const nodeTotal = (state, node) => node.cards.reduce((s, c) => s + cardPower(state, c), 0);

export function sumByElement(state, node) {
  const s = Object.fromEntries(ELEMENTS.map((e) => [e, 0]));
  for (const c of node.cards) s[c.element] += cardPower(state, c);
  return s;
}

export function isSatisfied(node, sums) {
  if (node.def.rule === 'prism') return ELEMENTS.filter((e) => sums[e] >= 2).length >= 3;
  return Object.entries(node.def.requires).every(([el, need]) => sums[el] >= need);
}

// Quanta potenza utile la carta aggiunge verso i requisiti del Nodo.
export function progressGain(state, node, card) {
  const sums = sumByElement(state, node);
  const pow = cardPower(state, card);
  const el = card.element;
  if (node.def.rule === 'prism') return sums[el] < 2 ? Math.min(pow, 2 - sums[el]) : 0;
  const need = node.def.requires[el] ?? 0;
  return need ? Math.min(pow, Math.max(0, need - sums[el])) : 0;
}

export function completesWith(state, node, card) {
  const sums = sumByElement(state, node);
  const after = { ...sums, [card.element]: sums[card.element] + cardPower(state, card) };
  return isSatisfied(node, after);
}

function ensureOrder(node, pid) {
  if (!node.order.includes(pid)) node.order.push(pid);
}

function placeCard(state, card, node, pid) {
  card.owner = pid;
  card.turnPlayed = state.turn;
  node.cards.push(card);
  ensureOrder(node, pid);
  if (node.boostTurn === state.turn) { // D01: il prossimo Catalizzatore su quel Nodo vale +1
    card.bonus += 1;
    node.boostTurn = -1;
  }
}

function moveCard(card, from, to) {
  from.cards = from.cards.filter((c) => c !== card);
  to.cards.push(card);
  ensureOrder(to, card.owner);
}

function swapCards(a, na, b, nb) {
  na.cards = na.cards.map((c) => (c === a ? b : c));
  nb.cards = nb.cards.map((c) => (c === b ? a : c));
  ensureOrder(na, b.owner);
  ensureOrder(nb, a.owner);
}

// ---------- mazzo ----------

function ensureDeck(state) {
  if (state.deck.length === 0 && state.discard.length > 0) {
    state.deck = shuffle(state.discard, state.rng);
    state.discard = [];
  }
}

function drawOne(state, player) {
  ensureDeck(state);
  const card = state.deck.shift();
  if (!card) return false;
  player.hand.push(card);
  return true;
}

function discardCard(state, card) {
  state.discard.push(resetCard(card));
}

// Scarto automatico dalla mano: prima il Catalizzatore più debole, altrimenti la prima carta.
function discardFromHand(state, player) {
  const weakest = pickMax(
    player.hand.filter((c) => c.type === 'catalyst'),
    (c) => -c.base,
  );
  const target = weakest ?? player.hand[0];
  if (!target) return null;
  player.hand.splice(player.hand.indexOf(target), 1);
  discardCard(state, target);
  return target;
}

// ---------- partita ----------

export function targetFor(n, quick) {
  if (n === 2) return quick ? K.WIN_NODES_TWO_PLAYERS_QUICK : K.WIN_NODES_TWO_PLAYERS;
  return K.WIN_NODES_MULTI;
}

export function createGame({ players, quick = false, rng = Math.random }) {
  if (!Array.isArray(players) || players.length < 2 || players.length > 4) {
    throw new Error('Servono da 2 a 4 giocatori.');
  }
  const n = players.length;
  const state = {
    rng,
    n,
    quick,
    target: targetFor(n, quick),
    players: players.map((p, i) => ({
      id: i,
      name: p.name || `Giocatore ${i + 1}`,
      type: p.type,
      difficulty: p.difficulty || 'normal',
      hand: [],
      nodes: [],
      wonPower: 0,
      noDistortion: false,
      skipDraw: false,
      noDrawFirst: false,
    })),
    deck: shuffle([...CATALYSTS, ...DISTORTIONS].map(makeCard), rng),
    discard: [],
    nodes: NODES.map((def) => ({
      def,
      id: def.id,
      name: def.name,
      cards: [],
      order: [],
      lockUntil: -1,
      boostTurn: -1,
      closed: false,
      winner: null,
    })),
    turn: 0,
    current: Math.floor(rng() * n),
    actionsUsed: 0,
    over: false,
    winners: [],
    fallback: false,
    log: [],
  };
  for (let k = 0; k < K.HAND_START; k++) {
    for (const p of state.players) drawOne(state, p);
  }
  log(state, `Inizio partita. Primo giocatore: ${state.players[state.current].name}.`);
  return state;
}

export const currentPlayer = (state) => state.players[state.current];

// Fine partita: più giocatori alla soglia → vince chi ha più potenza sui Nodi; parità = vittoria condivisa.
function finish(state, pool, fallback) {
  const best = Math.max(...pool.map((p) => p.wonPower));
  const top = pool.filter((p) => p.wonPower === best);
  state.winners = top.map((p) => p.id);
  state.over = true;
  state.fallback = fallback;
  const names = top.map((p) => p.name).join(' e ');
  log(state, top.length > 1 ? `Vittoria condivisa: ${names}.` : `Vince ${names}.`);
}

export function checkVictory(state) {
  if (state.over) return;
  const reached = state.players.filter((p) => p.nodes.length >= state.target);
  if (reached.length) { finish(state, reached, false); return; }
  if (state.nodes.every((n) => n.closed)) {
    const most = Math.max(...state.players.map((p) => p.nodes.length));
    finish(state, state.players.filter((p) => p.nodes.length === most), true);
  }
}

function resolveNode(state, node) {
  const totals = new Map();
  for (const c of node.cards) {
    totals.set(c.owner, (totals.get(c.owner) ?? 0) + majorityValue(state, c));
  }
  const ranked = [...totals.entries()].sort(
    (a, b) => (b[1] - a[1]) || (node.order.indexOf(a[0]) - node.order.indexOf(b[0])),
  );
  const [winnerId, power] = ranked[0];
  const winner = state.players[winnerId];
  winner.nodes.push(node.id);
  winner.wonPower += power;
  node.closed = true;
  node.winner = winnerId;
  log(state, `${node.name} stabilizzato: va a ${winner.name} (maggioranza ${power}).`);
  for (const c of node.cards) discardCard(state, c);
  node.cards = [];
}

// Controlla tutti i Nodi aperti. Un Nodo bloccato (D09) non si stabilizza finché il blocco non scade.
export function settleNodes(state) {
  for (const node of state.nodes) {
    if (node.closed || node.lockUntil > state.turn) continue;
    if (isSatisfied(node, sumByElement(state, node))) resolveNode(state, node);
  }
  checkVictory(state);
}

// ---------- effetti dei Catalizzatori (automatici, senza scelta per il giocatore fisico) ----------

function applyCatalystEffect(state, card, node, p) {
  const others = state.players.filter((q) => q.id !== p.id);
  const otherOpen = (pred) => openNodes(state)
    .filter((nd) => nd !== node)
    .flatMap((nd) => nd.cards.map((c) => ({ c, nd })))
    .filter(({ c }) => pred(c));

  switch (card.effect) {
    case 'peek':
      log(state, `${p.name} guarda la prima carta del mazzo.`);
      break;
    case 'peek2':
      log(state, `${p.name} guarda le prime 2 carte del mazzo e le rimette nello stesso ordine.`);
      break;
    case 'braciDraw':
      if (node.cards.some((c) => c.element === 'Terra' && c !== card)) {
        drawOne(state, p);
        discardFromHand(state, p);
        log(state, `${p.name}: Braci Guidate pesca 1 e scarta 1.`);
      }
      break;
    case 'moveFire': {
      const cand = otherOpen((c) => c.owner === p.id && c.element === 'Fuoco' && cardPower(state, c) === 1 && !blockedFor(state, c, p.id))[0];
      if (cand) {
        moveCard(cand.c, cand.nd, node);
        log(state, `${p.name}: Lama Termica sposta ${cand.c.name}.`);
      }
      break;
    }
    case 'discardOne':
      discardFromHand(state, p);
      break;
    case 'recallOwn1': {
      const cand = otherOpen((c) => c.owner === p.id && cardPower(state, c) === 1)[0];
      if (cand) {
        cand.nd.cards = cand.nd.cards.filter((c) => c !== cand.c);
        p.hand.push(resetCard(cand.c));
        log(state, `${p.name} riprende in mano ${cand.c.name}.`);
      }
      break;
    }
    case 'bonusIfVento':
      if (node.cards.some((c) => c.element === 'Vento' && c !== card)) card.turnBonus = state.turn;
      break;
    case 'bonusIfAcqua':
      if (node.cards.some((c) => c.element === 'Acqua' && c !== card)) card.turnBonus = state.turn;
      break;
    case 'drawIfFewer':
      if (others.length && p.hand.length < Math.min(...others.map((q) => q.hand.length))) {
        drawOne(state, p);
      }
      break;
    case 'copyElement': {
      const src = node.cards.find((c) => c !== card && cardPower(state, c) === 1);
      if (src) card.element = src.element;
      break;
    }
    case 'noDistortions':
      p.noDistortion = true;
      break;
    case 'retarget':
      // Nel web la scelta del Nodo avviene sempre al momento dell'incanalamento,
      // quindi questo effetto non cambia nulla. È una lacuna nota, vedi docs/rulebook_it.md.
      break;
    case 'secondBonus':
      if (node.cards.some((c) => c !== card && c.owner === p.id && c.turnPlayed === state.turn)) {
        card.majBonus = 1;
      }
      break;
    case 'swapWithOwn1': {
      const cand = otherOpen((c) => c.owner === p.id && c.type === 'catalyst' && cardPower(state, c) === 1 && !blockedFor(state, c, p.id))[0];
      if (cand) {
        swapCards(card, node, cand.c, cand.nd);
        log(state, `${p.name}: Spirale di Quarzo scambia ${card.name} con ${cand.c.name}.`);
      }
      break;
    }
    case 'opponentDraws': {
      const next = state.players[(p.id + 1) % state.n];
      drawOne(state, next);
      log(state, `${next.name} pesca 1 carta per Ciclone Imbrigliato.`);
      break;
    }
    case 'shielded':
      card.guardUntil = Infinity;
      card.guardOpponentsOnly = true;
      break;
    case 'protectOther': {
      const own = node.cards.filter((c) => c !== card && c.owner === p.id && c.type === 'catalyst');
      const pick = pickMax(own, (c) => cardPower(state, c));
      if (pick) {
        pick.guardUntil = state.turn + state.n;
        pick.guardOpponentsOnly = true;
      }
      break;
    }
    case 'reduceOpp': {
      const pick = pickMax(
        node.cards.filter((c) => c.owner !== p.id && c.type === 'catalyst' && cardPower(state, c) >= 2 && !blockedFor(state, c, p.id)),
        (c) => cardPower(state, c),
      );
      if (pick) pick.reduce += 1;
      break;
    }
    case 'skipDraw':
      p.skipDraw = true;
      break;
    default:
      break; // 'none' e 'sealMajority' (gestito in risoluzione)
  }
}

// ---------- effetti delle Distorsioni ----------
// planDistortion sceglie il bersaglio e restituisce una funzione da eseguire, oppure null se non c'è bersaglio valido.

function planDistortion(state, card, p) {
  const open = openNodes(state);
  const n = state.n;
  const ownOnOpen = () => open.flatMap((nd) => nd.cards.map((c) => ({ c, nd }))).filter(({ c }) => c.owner === p.id && c.type === 'catalyst' && !blockedFor(state, c, p.id));

  switch (card.effect) {
    case 'boostNode': {
      const node = pickMax(open, (nd) => nodeTotal(state, nd));
      if (!node) return null;
      return () => {
        node.boostTurn = state.turn;
        log(state, `Sovraccarico Eterico su ${node.name}.`);
      };
    }
    case 'reduceCatalyst': {
      const target = pickMax(
        open.flatMap((nd) => nd.cards).filter((c) => c.type === 'catalyst' && cardPower(state, c) >= 2 && !blockedFor(state, c, p.id)),
        (c) => cardPower(state, c),
      );
      if (!target) return null;
      return () => { target.reduce += 1; log(state, `Frattura di Runa riduce ${target.name}.`); };
    }
    case 'moveOwn12': {
      if (open.length < 2) return null;
      const src = ownOnOpen().find(({ c }) => cardPower(state, c) <= 2);
      if (!src) return null;
      const dest = pickMax(open.filter((nd) => nd !== src.nd), (nd) => nodeTotal(state, nd));
      return () => { moveCard(src.c, src.nd, dest); log(state, `Rimbalzo Arcano sposta ${src.c.name} su ${dest.name}.`); };
    }
    case 'shieldOwn': {
      const pick = pickMax(ownOnOpen(), ({ c }) => cardPower(state, c));
      if (!pick) return null;
      return () => {
        pick.c.guardUntil = state.turn + n;
        pick.c.guardOpponentsOnly = false;
        log(state, `Velo di Stasi protegge ${pick.c.name}.`);
      };
    }
    case 'swapSameValue': {
      const cards = open.flatMap((nd) => nd.cards.map((c) => ({ c, nd }))).filter(({ c }) => c.type === 'catalyst' && !blockedFor(state, c, p.id));
      for (let i = 0; i < cards.length; i++) {
        for (let j = i + 1; j < cards.length; j++) {
          const a = cards[i];
          const b = cards[j];
          if (a.nd !== b.nd && cardPower(state, a.c) === cardPower(state, b.c)) {
            return () => { swapCards(a.c, a.nd, b.c, b.nd); log(state, `Scambio di Polarità: ${a.c.name} e ${b.c.name}.`); };
          }
        }
      }
      return null;
    }
    case 'peek3DrawOne': {
      if (state.deck.length + state.discard.length === 0) return null;
      return () => {
        ensureDeck(state);
        const drawn = state.deck.shift();
        if (drawn) p.hand.push(drawn);
        for (let k = 0; k < Math.min(2, state.deck.length); k++) state.deck.push(state.deck.shift());
        log(state, `${p.name} usa Eco Preveggente.`);
      };
    }
    case 'dischargeNode': {
      const counts = (nd) => {
        const byOwner = new Map();
        for (const c of nd.cards) byOwner.set(c.owner, (byOwner.get(c.owner) ?? 0) + 1);
        return [...byOwner.values()].filter((v) => v >= 2).length;
      };
      const node = pickMax(open.filter((nd) => counts(nd) > 0), counts);
      if (!node) return null;
      return () => {
        const owners = [...new Set(node.cards.map((c) => c.owner))];
        for (const oid of owners) {
          const mine = node.cards.filter((c) => c.owner === oid);
          if (mine.length < 2) continue;
          const weakest = pickMax(mine, (c) => -cardPower(state, c));
          node.cards = node.cards.filter((c) => c !== weakest);
          discardCard(state, weakest);
        }
        log(state, `Scarica di Dispersione su ${node.name}.`);
      };
    }
    case 'changeElement': {
      const pick = pickMax(ownOnOpen(), ({ c }) => cardPower(state, c));
      if (!pick) return null;
      const { c, nd } = pick;
      const sums = sumByElement(state, nd);
      const options = ELEMENTS.filter((e) => e !== c.element);
      const elem = pickMax(options, (e) => {
        if (nd.def.rule === 'prism') return -sums[e];
        return (nd.def.requires[e] ?? 0) - sums[e];
      });
      return () => { c.element = elem; log(state, `Ricalibrazione: ${c.name} diventa ${elem}.`); };
    }
    case 'lockNode': {
      const node = pickMax(open, (nd) => nodeTotal(state, nd));
      if (!node) return null;
      return () => {
        node.lockUntil = state.turn + n;
        log(state, `Ancoraggio Comune blocca ${node.name} fino al tuo prossimo turno.`);
      };
    }
    case 'freeChannel1': {
      const options = [];
      for (const c of p.hand) {
        if (c.type !== 'catalyst' || c.base !== 1) continue;
        for (const nd of open) options.push({ c, nd });
      }
      const best = pickMax(options, ({ c, nd }) => progressGain(state, nd, c) + (completesWith(state, nd, c) ? 2 : 0));
      if (!best) return null;
      return () => {
        p.hand.splice(p.hand.indexOf(best.c), 1);
        placeCard(state, best.c, best.nd, p.id);
        applyCatalystEffect(state, best.c, best.nd, p);
        log(state, `Impulso Gemello incanala ${best.c.name} su ${best.nd.name} come azione gratuita.`);
      };
    }
    case 'recoverCatalyst': {
      const pick = pickMax(state.discard.filter((c) => c.type === 'catalyst'), (c) => cardPower(state, c));
      if (!pick) return null;
      return () => {
        state.discard.splice(state.discard.indexOf(pick), 1);
        p.hand.push(pick);
        discardFromHand(state, p);
        log(state, `${p.name} recupera ${pick.name} dagli scarti.`);
      };
    }
    case 'opponentNoDrawFirst': {
      if (state.n < 2) return null;
      const opp = state.players[(p.id + 1) % state.n];
      return () => {
        opp.noDrawFirst = true;
        log(state, `${opp.name} non può pescare come prima azione del prossimo turno.`);
      };
    }
    default:
      return null;
  }
}

// ---------- azioni ----------

const fail = (message) => ({ ok: false, message });
const ok = (message = '') => ({ ok: true, message });

function spendAction(state) {
  state.actionsUsed += 1;
  if (state.actionsUsed >= K.ACTIONS_PER_TURN && !state.over) endTurn(state);
}

export function canDraw(state) {
  if (state.over) return false;
  const p = currentPlayer(state);
  if (p.skipDraw || (p.noDrawFirst && state.actionsUsed === 0)) return false;
  return state.deck.length > 0 || state.discard.length > 0;
}

export function drawAction(state) {
  if (!canDraw(state)) return fail('Non puoi pescare adesso.');
  const p = currentPlayer(state);
  drawOne(state, p);
  log(state, `${p.name} pesca 1 carta.`);
  settleNodes(state);
  spendAction(state);
  return ok();
}

export function channelAction(state, cardId, nodeId, { free = false } = {}) {
  if (state.over) return fail('La partita è finita.');
  const p = currentPlayer(state);
  const idx = p.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) return fail('Carta non in mano.');
  const card = p.hand[idx];
  if (card.type !== 'catalyst') return fail('Solo i Catalizzatori si incanalano.');
  const node = state.nodes.find((nd) => nd.id === nodeId);
  if (!node || node.closed) return fail('Nodo non disponibile.');

  p.hand.splice(idx, 1);
  placeCard(state, card, node, p.id);
  log(state, `${p.name} incanala ${card.name} (${card.element} ${cardPower(state, card)}) su ${node.name}.`);
  applyCatalystEffect(state, card, node, p);
  settleNodes(state);
  if (!free) spendAction(state);
  return ok();
}

export function distortionAction(state, cardId) {
  if (state.over) return fail('La partita è finita.');
  const p = currentPlayer(state);
  if (p.noDistortion) return fail('Non puoi lanciare Distorsioni in questo turno.');
  const idx = p.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) return fail('Carta non in mano.');
  const card = p.hand[idx];
  if (card.type !== 'distortion') return fail('Non è una Distorsione.');
  const apply = planDistortion(state, card, p);
  if (!apply) return fail('Nessun bersaglio valido per questa Distorsione.');

  p.hand.splice(idx, 1);
  discardCard(state, card);
  apply();
  settleNodes(state);
  spendAction(state);
  return ok();
}

// Il giocatore può passare solo se non ha azioni legali.
export function passTurn(state) {
  if (state.over) return fail('La partita è finita.');
  if (legalActions(state).length > 0) return fail('Hai ancora azioni disponibili.');
  log(state, `${currentPlayer(state).name} passa.`);
  endTurn(state);
  return ok();
}

export function legalActions(state) {
  if (state.over) return [];
  const p = currentPlayer(state);
  const out = [];
  if (canDraw(state)) out.push({ type: 'draw' });
  for (const c of p.hand) {
    if (c.type === 'catalyst') {
      for (const nd of openNodes(state)) out.push({ type: 'channel', cardId: c.id, nodeId: nd.id });
    } else if (!p.noDistortion && planDistortion(state, c, p)) {
      out.push({ type: 'distortion', cardId: c.id });
    }
  }
  return out;
}

export function applyAction(state, action) {
  switch (action.type) {
    case 'draw': return drawAction(state);
    case 'channel': return channelAction(state, action.cardId, action.nodeId);
    case 'distortion': return distortionAction(state, action.cardId);
    case 'pass': return passTurn(state);
    default: return fail('Azione sconosciuta.');
  }
}

export function endTurn(state) {
  const p = currentPlayer(state);
  while (p.hand.length > K.HAND_LIMIT) discardFromHand(state, p);
  p.noDistortion = false;
  p.skipDraw = false;
  p.noDrawFirst = false;
  state.actionsUsed = 0;
  if (state.over) return;
  state.current = (state.current + 1) % state.n;
  state.turn += 1;
  log(state, `Turno ${state.turn + 1}: tocca a ${currentPlayer(state).name}.`);
  settleNodes(state);
  if (!state.over && state.turn >= K.MAX_TURNS) {
    log(state, 'Limite di turni raggiunto: la partita si chiude per stallo.');
    const most = Math.max(...state.players.map((p) => p.nodes.length));
    finish(state, state.players.filter((p) => p.nodes.length === most), true);
  }
}

// Carte totali in gioco: mazzo, scarti, mani, carte sui Nodi aperti e i Nodi stessi (aperti o vinti).
// Deve restare uguale a ALL_CARD_COUNT in ogni momento.
export function countCards(state) {
  const onHands = state.players.reduce((s, p) => s + p.hand.length, 0);
  const onNodes = state.nodes.reduce((s, nd) => s + nd.cards.length + 1, 0);
  return state.deck.length + state.discard.length + onHands + onNodes;
}

export const ALL_CARD_COUNT = NODES.length + CATALYSTS.length + DISTORTIONS.length;
