// Test mirati sugli effetti dei Catalizzatori. Ogni scenario prepara il tavolo a mano
// e verifica l'esito. Esegui con: npm run test:effects   (dalla cartella web-game)

import assert from 'node:assert/strict';
import { createGame, channelAction, blockedFor, cardPower, majorityValue } from '../src/rules/engine.js';

function fresh() {
  const s = createGame({
    players: [{ name: 'A', type: 'human' }, { name: 'B', type: 'human' }],
    rng: () => 0.123,
  });
  for (const p of s.players) { s.discard.push(...p.hand); p.hand = []; }
  for (const n of s.nodes) { n.cards = []; n.order = []; }
  s.current = 0;
  return s;
}

// Rimuove una carta da dove si trova (mazzo, scarti o mano) e la restituisce.
function extract(s, id) {
  const pools = [s.deck, s.discard, ...s.players.map((p) => p.hand)];
  for (const pool of pools) {
    const i = pool.findIndex((c) => c.id === id);
    if (i >= 0) return pool.splice(i, 1)[0];
  }
  throw new Error(`Carta ${id} non trovata`);
}

// Mette una carta su un Nodo, con proprietario e turno di gioco.
function put(s, id, nodeIdx, pid, turn = s.turn) {
  const card = extract(s, id);
  card.owner = pid;
  card.turnPlayed = turn;
  const node = s.nodes[nodeIdx];
  node.cards.push(card);
  if (!node.order.includes(pid)) node.order.push(pid);
  return card;
}

// Mette una carta in mano al giocatore di turno (0 = A).
function giveHand(s, id, pid = 0) {
  const card = extract(s, id);
  s.players[pid].hand.push(card);
  return card;
}

const onNode = (s, nodeIdx, id) => s.nodes[nodeIdx].cards.find((c) => c.id === id);

const scenarios = [];
const test = (name, fn) => scenarios.push({ name, fn });

test('C02 Braci Guidate: con Terra sul Nodo pesca 1 e scarta 1', () => {
  const s = fresh();
  put(s, 'C22', 0, 1); // Terra di B sul Nodo
  giveHand(s, 'C02', 0);
  const deckBefore = s.deck.length;
  const r = channelAction(s, 'C02', s.nodes[0].id);
  assert.ok(r.ok);
  assert.equal(s.deck.length, deckBefore - 1, 'una carta pescata dal mazzo');
  assert.ok(s.log.some((l) => l.includes('Braci Guidate pesca 1 e scarta 1')));
});

test('C02 Braci Guidate: senza Terra non fa nulla', () => {
  const s = fresh();
  put(s, 'C04', 0, 1); // solo Fuoco
  giveHand(s, 'C02', 0);
  const deckBefore = s.deck.length;
  channelAction(s, 'C02', s.nodes[0].id);
  assert.equal(s.deck.length, deckBefore);
});

test('C04 Lama Termica: sposta un tuo Fuoco di valore 1 da un altro Nodo', () => {
  const s = fresh();
  put(s, 'C01', 1, 0); // mio Fuoco 1 sul Nodo 2
  giveHand(s, 'C04', 0);
  channelAction(s, 'C04', s.nodes[0].id);
  assert.ok(onNode(s, 0, 'C01'), 'C01 è passata sul Nodo scelto');
  assert.equal(onNode(s, 1, 'C01'), undefined);
});

test('C08 Goccia Memoria: riprende in mano un tuo valore 1 da un altro Nodo', () => {
  const s = fresh();
  put(s, 'C09', 1, 0);
  giveHand(s, 'C08', 0);
  channelAction(s, 'C08', s.nodes[0].id);
  assert.ok(s.players[0].hand.some((c) => c.id === 'C09'));
  assert.equal(onNode(s, 1, 'C09'), undefined);
});

test('C12 Specchio Fluente: copia l\'elemento di un valore 1 sullo stesso Nodo', () => {
  const s = fresh();
  put(s, 'C16', 0, 1); // Vento 1 di B
  giveHand(s, 'C12', 0);
  channelAction(s, 'C12', s.nodes[0].id);
  assert.equal(onNode(s, 0, 'C12').element, 'Vento');
});

test('C17 Runa del Maestrale: vale +1 per la maggioranza se è la seconda carta del giocatore', () => {
  const s = fresh();
  put(s, 'C03', 0, 0); // primo mio sul Nodo
  giveHand(s, 'C17', 0);
  channelAction(s, 'C17', s.nodes[0].id);
  const c17 = onNode(s, 0, 'C17');
  assert.equal(c17.majBonus, 1);
  assert.equal(cardPower(s, c17), 1, 'la potenza di gioco resta 1');
});

test('C18 Spirale di Quarzo: scambia sé stessa con un tuo valore 1 su un altro Nodo', () => {
  const s = fresh();
  put(s, 'C09', 1, 0);
  giveHand(s, 'C18', 0);
  channelAction(s, 'C18', s.nodes[0].id);
  assert.ok(onNode(s, 1, 'C18'), 'C18 finisce sul Nodo 2');
  assert.ok(onNode(s, 0, 'C09'), 'C09 finisce sul Nodo 1');
});

test('C20 Oracolo del Cielo: lascia l\'ordine delle prime 2 carte e lo scrive nel registro', () => {
  const s = fresh();
  const top2 = s.deck.slice(0, 2).map((c) => c.id);
  giveHand(s, 'C20', 0);
  channelAction(s, 'C20', s.nodes[0].id);
  assert.deepEqual(s.deck.slice(0, 2).map((c) => c.id), top2);
  assert.ok(s.log.some((l) => l.includes('guarda le prime 2 carte')));
});

test('C23 Radice di Ferro: non può essere spostata da avversari', () => {
  const s = fresh();
  giveHand(s, 'C23', 0);
  channelAction(s, 'C23', s.nodes[0].id);
  const root = onNode(s, 0, 'C23');
  assert.equal(blockedFor(s, root, 1), true, 'B non può toccarla');
  assert.equal(blockedFor(s, root, 0), false, 'A sì');
});

test('C26 Geode Senziente: protegge un altro tuo Catalizzatore sul Nodo', () => {
  const s = fresh();
  put(s, 'C03', 0, 0);
  giveHand(s, 'C26', 0);
  channelAction(s, 'C26', s.nodes[0].id);
  const protectedCard = onNode(s, 0, 'C03');
  assert.equal(blockedFor(s, protectedCard, 1), true);
});

test('C27 Martello Tellurico: riduce di 1 un Catalizzatore avversario di valore 2 sul Nodo', () => {
  const s = fresh();
  put(s, 'C04', 0, 1); // Fuoco 2 di B
  giveHand(s, 'C27', 0);
  channelAction(s, 'C27', s.nodes[0].id);
  assert.equal(cardPower(s, onNode(s, 0, 'C04')), 1);
});

test('Sigillo Vulcanico C05: +1 per la maggioranza solo nel turno in cui è stato giocato', () => {
  const s = fresh();
  const c05 = put(s, 'C05', 0, 0, s.turn);
  assert.equal(majorityValue(s, c05), cardPower(s, c05) + 1);
  c05.turnPlayed = s.turn - 1;
  assert.equal(majorityValue(s, c05), cardPower(s, c05));
});

let failed = 0;
for (const { name, fn } of scenarios) {
  try {
    fn();
    console.log(`ok   ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL ${name}\n     ${err.message}`);
  }
}
console.log(`\n${scenarios.length - failed}/${scenarios.length} scenari passati.`);
if (failed) process.exit(1);
