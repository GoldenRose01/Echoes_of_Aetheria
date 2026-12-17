// Runtime di gioco: stato, turni, esecuzione delle regole, bot, consiglio e rendering.
// Le costanti di regola vivono in ./rules/ e i contenuti delle carte in ./data.js.
import { NODES, CATALYSTS, DISTORTIONS, ELEMENTS, cssByElement } from "./data.js";
import {
  nodeTotals as sumByElement,
  isNodeComplete as meetsRequirements,
  completionRatio as progressOf,
  majorityScores,
  currentContributionValue as valueOf
} from "./rules/scoring-rules.js";
import { TURN_RULES, victoryTargetForPlayerCount, shouldBlockFirstDraw, shouldHidePhysicalHand } from "./rules/turn-rules.js";
import { distortionPriority } from "./rules/distortion-rules.js";
import { BOT_DIFFICULTIES, scoreCatalystForBot } from "./rules/bot-rules.js";
import { $, randomItem, shuffle } from "./utils.js";

const BOT_STEP_MS = 650;
const HELPFUL_DISTORTIONS = ["D01", "D02", "D06", "D10"];
const ALL_CARDS = [...CATALYSTS, ...DISTORTIONS];

let state = null;
let selectedCardId = null;
let waitingForNode = null;
let busyBot = false;
let suggestedMove = null;
let manualHint = "";
let coverButton = null;

// ---------- piccoli helper ----------
const totalsOf = (node) => sumByElement(node, ELEMENTS);
const isComplete = (node) => meetsRequirements(node, ELEMENTS);
const progress = (node) => progressOf(node, ELEMENTS);
const isOver = () => state !== null && state.winners.length > 0;
const currentPlayer = () => state.players[state.current];
const listOpenNodes = () => state.nodes.filter((node) => node.capturedBy === null);
const isCatalyst = (card) => card.category === "Catalizzatore";
const isDistortion = (card) => card.category === "Distorsione";
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]);

function log(message) {
  state.log.unshift(message);
  state.log = state.log.slice(0, 45);
}

function makeDeck() {
  return shuffle(ALL_CARDS.map((card, index) => ({ ...card, uid: `${card.id}-${index}-${Math.random().toString(16).slice(2)}` })));
}

// Copia "pulita" di una carta: toglie i campi che esistono solo mentre e su un Nodo.
function baseCard(entry) {
  const { owner, effectiveElement, effectivePower, mod, order, turnPlayed, protectedUntil, turnBonus, ...card } = entry;
  return card;
}

function ghostEntry(player, card) {
  return { ...card, owner: player.id, effectiveElement: card.element, effectivePower: card.power, mod: 0, turnBonus: 0, protectedUntil: -1, turnPlayed: state.turnNumber, order: Infinity };
}

// ---------- setup ----------
function renderPlayerConfigs() {
  const count = Number($("player-count").value);
  $("player-configs").innerHTML = Array.from({ length: count }, (_, index) => `
    <section class="player-config">
      <h3>Giocatore ${index + 1}</h3>
      <label class="name-field">Nome fisico
        <input name="name-${index}" type="text" maxlength="18" placeholder="Nome giocatore ${index + 1}">
      </label>
      <label class="type-field">Tipo
        <select name="type-${index}">
          <option value="human"${index === 0 ? " selected" : ""}>Fisico</option>
          <option value="bot"${index > 0 ? " selected" : ""}>Bot</option>
        </select>
      </label>
      <label class="difficulty-field">Difficolta bot
        <select name="difficulty-${index}">
          <option value="base">Base</option>
          <option value="strategic">Strategica</option>
        </select>
      </label>
    </section>
  `).join("");
  syncPlayerConfigVisibility();
}

function syncPlayerConfigVisibility() {
  document.querySelectorAll(".player-config").forEach((config, index) => {
    const type = config.querySelector(`select[name="type-${index}"]`)?.value;
    config.classList.toggle("is-human", type === "human");
    config.classList.toggle("is-bot", type === "bot");
    config.querySelector(".name-field")?.classList.toggle("hidden", type === "bot");
    config.querySelector(".difficulty-field")?.classList.toggle("hidden", type === "human");
    config.querySelector(".type-field")?.classList.toggle("hidden", index === 0);
  });
}

function readSetup() {
  const form = new FormData($("setup-form"));
  const count = Number(form.get("playerCount"));
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    type: form.get(`type-${index}`),
    name: form.get(`type-${index}`) === "bot"
      ? `Bot ${index + 1}`
      : (String(form.get(`name-${index}`) || "").trim() || `Giocatore ${index + 1}`),
    difficulty: form.get(`difficulty-${index}`),
    hand: [],
    captured: [],
    handRevealed: false,
    skipFirstDraw: false,
    cannotDistortThisTurn: false,
    skipDrawThisTurn: false
  }));
}

function startGuidedDemo() {
  $("player-count").value = "3";
  renderPlayerConfigs();
  document.querySelector('select[name="type-0"]').value = "human";
  document.querySelector('select[name="type-1"]').value = "bot";
  document.querySelector('select[name="type-2"]').value = "bot";
  document.querySelector('input[name="name-0"]').value = "Arcanista";
  document.querySelector('select[name="difficulty-1"]').value = Math.random() > .5 ? "base" : "strategic";
  document.querySelector('select[name="difficulty-2"]').value = "strategic";
  syncPlayerConfigVisibility();
  startGame(readSetup());
  log("Demo guidata: guarda il pannello Consiglio mosse per sapere dove cliccare.");
  render();
}

function startGame(players) {
  state = {
    players,
    deck: makeDeck(),
    discard: [],
    nodes: structuredClone(NODES).map((node) => ({ ...node, contributions: [], capturedBy: null, tempBoostNext: 0, lockedUntilTurn: -1 })),
    // Regolamento, punto 2: il primo giocatore e scelto a caso.
    current: Math.floor(Math.random() * players.length),
    actionsLeft: TURN_RULES.actionsPerTurn,
    turnNumber: 0,
    contributionOrder: 0,
    winners: [],
    victoryTarget: victoryTargetForPlayerCount(players.length),
    log: []
  };
  players.forEach((player) => drawCards(player, TURN_RULES.startingHandSize));
  $("setup").classList.add("hidden");
  $("game").classList.remove("hidden");
  log("La rete di Aetheria si risveglia.");
  log(`${currentPlayer().name} apre il primo turno.`);
  render();
  maybeRunBot();
}

// ---------- mazzo e mano ----------
function drawCards(player, count = 1) {
  for (let i = 0; i < count; i += 1) {
    if (state.deck.length === 0) {
      // Regolamento, punto 8: tutti gli scarti tornano nel mazzo. Le carte ancora sui Nodi non sono negli scarti.
      if (state.discard.length === 0) return;
      state.deck = shuffle(state.discard);
      state.discard = [];
      log("Gli scarti vengono rimescolati nel mazzo.");
    }
    player.hand.push(state.deck.pop());
  }
}

function discardFromHand(player, uid) {
  const index = player.hand.findIndex((card) => card.uid === uid);
  if (index < 0) return null;
  const [card] = player.hand.splice(index, 1);
  state.discard.push(card);
  return card;
}

function chooseDiscard(player) {
  return player.hand.find(isDistortion) || player.hand[0];
}

// ---------- azioni del giocatore fisico ----------
function canHumanAct() {
  return Boolean(state) && !isOver() && currentPlayer().type === "human" && currentPlayer().handRevealed && !busyBot;
}

function clearSelection() {
  selectedCardId = null;
  waitingForNode = null;
  suggestedMove = null;
  manualHint = "";
}

function humanDraw() {
  if (!canHumanAct()) return;
  const player = currentPlayer();
  if (shouldBlockFirstDraw(player, state.actionsLeft)) {
    manualHint = "La prima azione del turno non puo essere pescare.";
    log(`${player.name} non puo pescare come prima azione.`);
    render();
    return;
  }
  if (player.skipDrawThisTurn) {
    player.skipDrawThisTurn = false;
    log(`${player.name} salta la pesca per effetto di una carta.`);
  } else {
    drawCards(player, 1);
    log(`${player.name} pesca 1 carta.`);
  }
  consumeAction();
}

function spendAction(player) {
  if (state.actionsLeft === TURN_RULES.actionsPerTurn) player.skipFirstDraw = false;
  state.actionsLeft -= 1;
}

function consumeAction() {
  spendAction(currentPlayer());
  clearSelection();
  checkVictory();
  if (!isOver() && state.actionsLeft <= 0) endTurn();
  else {
    render();
    maybeRunBot();
  }
}

function playHandCard(uid) {
  if (!canHumanAct()) return;
  const player = currentPlayer();
  const card = player.hand.find((item) => item.uid === uid);
  if (!card) return;
  if (isCatalyst(card)) {
    selectedCardId = uid;
    waitingForNode = { mode: "channel", cardUid: uid };
    manualHint = "Scegli un Nodo non stabilizzato per incanalare il Catalizzatore.";
  } else if (isDistortion(card)) {
    if (player.cannotDistortThisTurn) {
      log(`${player.name} non puo lanciare Distorsioni in questo turno.`);
    } else {
      playDistortion(player, card);
      return;
    }
  }
  render();
}

function clickNode(nodeId) {
  if (!canHumanAct() || !waitingForNode) return;
  const player = currentPlayer();
  const node = state.nodes.find((item) => item.id === nodeId);
  if (!node || node.capturedBy !== null) return;
  const card = player.hand.find((item) => item.uid === waitingForNode.cardUid);
  if (!card) return;
  // La carta esce dalla mano prima degli effetti: cosi un effetto che scarta non puo ri-scartare la carta appena giocata.
  player.hand = player.hand.filter((item) => item.uid !== card.uid);
  channelCard(player, card, node);
  consumeAction();
}

function playDistortion(player, card) {
  if (!resolveDistortion(player, card)) {
    log(`${player.name} non ha bersagli validi per ${card.name}.`);
    clearSelection();
    render();
    return;
  }
  discardFromHand(player, card.uid);
  log(`${player.name} lancia ${card.name}.`);
  checkAllNodes();
  consumeAction();
}

function revealCurrentHand() {
  if (!state || currentPlayer().type !== "human") return;
  currentPlayer().handRevealed = true;
  render();
}

function coverCurrentHand() {
  if (!state || currentPlayer().type !== "human" || busyBot) return;
  currentPlayer().handRevealed = false;
  clearSelection();
  render();
}

// ---------- incanalamento ----------
function channelCard(player, card, node, free = false) {
  retargetSoffio(player);
  let value = card.power;
  if (node.tempBoostNext > 0) {
    value += node.tempBoostNext;
    node.tempBoostNext = 0;
  }
  if (card.id === "C17" && node.contributions.some((entry) => entry.owner === player.id && entry.turnPlayed === state.turnNumber)) {
    value += 1;
  }
  // C10 e C24 valgono +1 solo fino alla fine del turno: il bonus e` tenuto a parte e rimosso in endTurn().
  let turnBonus = 0;
  if (card.id === "C10" && totalsOf(node).Vento > 0) turnBonus = 1;
  if (card.id === "C24" && totalsOf(node).Acqua > 0) turnBonus = 1;
  node.contributions.push({
    ...card,
    owner: player.id,
    effectiveElement: card.element,
    effectivePower: value,
    mod: turnBonus,
    turnBonus,
    order: (state.contributionOrder += 1),
    turnPlayed: state.turnNumber,
    protectedUntil: -1
  });
  log(`${player.name} incanala ${card.name} su ${node.name}${free ? " come azione gratuita" : ""}.`);
  applyCatalystSideEffect(player, card, node);
  checkNodeStabilization(node);
}

function applyCatalystSideEffect(player, card, node) {
  if (card.id === "C01" && state.deck.length) log(`${player.name} intravede: ${state.deck[state.deck.length - 1].name}.`);
  if (card.id === "C02" && totalsOf(node).Terra > 0) {
    drawCards(player, 1);
    if (player.hand.length) {
      const discarded = chooseDiscard(player);
      discardFromHand(player, discarded.uid);
      log(`${player.name} pesca e scarta ${discarded.name}.`);
    }
  }
  if (card.id === "C07" && player.hand.length) {
    const discarded = chooseDiscard(player);
    discardFromHand(player, discarded.uid);
    log(`${player.name} scarta ${discarded.name}.`);
  }
  if (card.id === "C11" && state.players.every((other) => other.id === player.id || player.hand.length < other.hand.length)) {
    drawCards(player, 1);
    log(`${player.name} pesca con Canale Cristallino.`);
  }
  if (card.id === "C14") player.cannotDistortThisTurn = true;
  if (card.id === "C21") {
    const opponents = state.players.filter((item) => item.id !== player.id);
    drawCards(randomItem(opponents), 1);
    log("Un avversario pesca per l'effetto del Ciclone Imbrigliato.");
  }
  if (card.id === "C28") player.skipDrawThisTurn = true;

  // Effetti di Catalizzatore che lavorano sul Nodo o sulle carte del giocatore.
  const self = node.contributions.find((entry) => entry.uid === card.uid);
  if (card.id === "C04") transferOwnFire(player, node, self);
  if (card.id === "C08") recoverOwnValueOne(player, node);
  if (card.id === "C12") copyElementFromValueOne(node, self);
  if (card.id === "C15") player.retargetUid = card.uid;
  if (card.id === "C18") swapWithOwnValueOne(player, node, self);
  if (card.id === "C20") orderTopTwo(player);
  if (card.id === "C26") protectOwnOnNode(player, node, self);
  if (card.id === "C27") reduceOpponentOnNode(player, node);
}

// C04 Lama Termica: sposta 1 potenza Fuoco da una tua carta su un altro Nodo a questa.
function transferOwnFire(player, node, self) {
  const source = ownContributions(player)
    .filter(({ node: other, entry }) => other.id !== node.id && entry.effectiveElement === "Fuoco" && valueOf(entry) > 0 && !isProtected(entry, player.id))
    .sort((a, b) => valueOf(b.entry) - valueOf(a.entry))[0];
  if (!source || !self) return;
  source.entry.mod -= 1;
  self.mod += 1;
  log(`${player.name} sposta 1 potenza Fuoco da ${source.node.name} a ${node.name}.`);
}

// C08 Goccia Memoria: riprende in mano una tua carta di valore 1 da un altro Nodo.
function recoverOwnValueOne(player, node) {
  const target = ownContributions(player)
    .find(({ node: other, entry }) => other.id !== node.id && valueOf(entry) === 1 && !isProtected(entry, player.id));
  if (!target) return;
  target.node.contributions = target.node.contributions.filter((entry) => entry.uid !== target.entry.uid);
  player.hand.push(baseCard(target.entry));
  log(`${player.name} riprende ${target.entry.name} da ${target.node.name}.`);
}

// C12 Specchio Fluente: copia l'elemento di una carta di valore 1 sullo stesso Nodo, scegliendo quello piu utile.
function copyElementFromValueOne(node, self) {
  if (!self) return;
  const candidates = node.contributions.filter((entry) => entry.uid !== self.uid && valueOf(entry) === 1);
  if (candidates.length === 0) return;
  const totals = totalsOf(node);
  const need = (element) => (node.universal
    ? (totals[element] < 2 ? 1 : 0)
    : Math.max(0, (node.requirements[element] || 0) - totals[element]));
  const element = candidates
    .map((entry) => entry.effectiveElement)
    .sort((a, b) => need(b) - need(a) || totals[a] - totals[b])[0];
  self.effectiveElement = element;
  log(`${node.name}: ${self.name} copia l'elemento ${element}.`);
}

// C18 Spirale di Quarzo: scambia questa carta con una tua carta di valore 1 su un altro Nodo, se il cambio migliora la posizione.
function swapWithOwnValueOne(player, node, self) {
  if (!self) return;
  const mine = { ...baseCard(self), element: self.effectiveElement };
  let best = null;
  let bestGain = 0;
  listOpenNodes().filter((other) => other.id !== node.id).forEach((other) => {
    other.contributions.forEach((target) => {
      if (target.owner !== player.id || valueOf(target) !== 1 || isProtected(target, player.id)) return;
      const theirs = { ...baseCard(target), element: target.effectiveElement };
      const gain = scoreChannel(player, mine, other) - scoreChannel(player, theirs, node);
      if (gain > bestGain) {
        bestGain = gain;
        best = { other, target };
      }
    });
  });
  if (!best) return;
  node.contributions = node.contributions.filter((entry) => entry.uid !== self.uid);
  best.other.contributions = best.other.contributions.filter((entry) => entry.uid !== best.target.uid);
  best.other.contributions.push(self);
  node.contributions.push(best.target);
  log(`${player.name} scambia ${self.name} con ${best.target.name} tra ${node.name} e ${best.other.name}.`);
  checkNodeStabilization(best.other);
}

// C20 Oracolo del Cielo: guarda le prime 2 carte e le rimette; la piu utile sopra. Il contenuto non viene scritto nel registro.
function orderTopTwo(player) {
  if (state.deck.length < 2) return;
  const top = state.deck.slice(-2);
  const rank = (card) => (isCatalyst(card) ? card.power : 0);
  const ordered = [...top].sort((a, b) => rank(a) - rank(b));
  state.deck.splice(state.deck.length - 2, 2, ...ordered);
  log(`${player.name} guarda le prime 2 carte del mazzo e le riordina.`);
}

// C26 Geode Senziente: protegge un'altra tua carta su questo Nodo fino al tuo prossimo turno.
function protectOwnOnNode(player, node, self) {
  const target = node.contributions
    .filter((entry) => entry.owner === player.id && entry !== self && entry.protectedUntil <= state.turnNumber)
    .sort((a, b) => valueOf(b) - valueOf(a))[0];
  if (!target) return;
  target.protectedUntil = state.turnNumber + state.players.length;
  log(`${target.name} viene protetta fino al tuo prossimo turno.`);
}

// C27 Martello Tellurico: riduce di 1 la carta avversaria piu forte su questo Nodo.
function reduceOpponentOnNode(player, node) {
  const target = node.contributions
    .filter((entry) => entry.owner !== player.id && valueOf(entry) > 0 && !isProtected(entry, player.id))
    .sort((a, b) => valueOf(b) - valueOf(a))[0];
  if (!target) return;
  target.mod -= 1;
  log(`${target.name} viene ridotta di 1 su ${node.name}.`);
}

// C15 Soffio Alto: alla prossima azione di incanalamento del turno, la carta Soffio puo cambiare Nodo se il cambio e` chiaramente migliore.
function retargetSoffio(player) {
  const uid = player.retargetUid;
  player.retargetUid = null;
  if (!uid) return;
  const home = listOpenNodes().find((node) => node.contributions.some((entry) => entry.uid === uid && entry.owner === player.id));
  if (!home) return;
  const entry = home.contributions.find((item) => item.uid === uid);
  if (isProtected(entry, player.id)) return;
  const card = { ...baseCard(entry), element: entry.effectiveElement };
  let best = null;
  let bestScore = scoreChannel(player, card, home) + 2;
  listOpenNodes().filter((node) => node.id !== home.id).forEach((node) => {
    const score = scoreChannel(player, card, node);
    if (score > bestScore) {
      bestScore = score;
      best = node;
    }
  });
  if (!best) return;
  home.contributions = home.contributions.filter((item) => item.uid !== uid);
  best.contributions.push(entry);
  log(`${entry.name} viene spostata da Soffio Alto su ${best.name}.`);
  checkNodeStabilization(best);
}

// ---------- regole delle Distorsioni ----------
// Ogni predicato e` usato sia per l'esecuzione sia per bot e consiglio: cosi non possono discordare.
function allOpenContributions() {
  return listOpenNodes().flatMap((node) => node.contributions.map((entry) => ({ node, entry })));
}

function ownContributions(player) {
  return allOpenContributions().filter(({ entry }) => entry.owner === player.id);
}

// Protezione: C23 non puo essere spostata da avversari; protectedUntil copre tutti.
function isProtected(entry, byPlayerId) {
  if (entry.protectedUntil > state.turnNumber) return true;
  return entry.id === "C23" && entry.owner !== byPlayerId;
}

function isShielded(entry) {
  return entry.protectedUntil > state.turnNumber || entry.id === "C23";
}

function findMovable(player) {
  return ownContributions(player).find(({ entry }) => valueOf(entry) <= 2 && !isProtected(entry, player.id));
}

function bestEnemyContribution(player) {
  return allOpenContributions()
    .filter(({ entry }) => entry.owner !== player.id && !isProtected(entry, player.id))
    .sort((a, b) => valueOf(b.entry) - valueOf(a.entry))[0];
}

function findSwapPair(items) {
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      if (items[i].node.id !== items[j].node.id && valueOf(items[i].entry) === valueOf(items[j].entry)) {
        return { a: items[i], b: items[j] };
      }
    }
  }
  return null;
}

function groupByOwner(entries) {
  return entries.reduce((acc, entry) => {
    acc[entry.owner] ||= [];
    acc[entry.owner].push(entry);
    return acc;
  }, {});
}

function findCrowdedNode() {
  return listOpenNodes().find((node) => Object.values(groupByOwner(node.contributions)).some((entries) => entries.length >= 2));
}

function bestElementForNode(node) {
  const totals = totalsOf(node);
  if (node.universal) return [...ELEMENTS].sort((a, b) => totals[a] - totals[b])[0];
  return Object.entries(node.requirements).sort((a, b) => (totals[a[0]] / a[1]) - (totals[b[0]] / b[1]))[0][0];
}

function chooseNodeForCard(player, nodes, card) {
  return bestCatalystPlay(player, [card], nodes)?.node || nodes[0] || null;
}

function removeContribution(node, entry) {
  node.contributions = node.contributions.filter((item) => item.uid !== entry.uid);
  state.discard.push(baseCard(entry));
}

function moveContribution(fromNode, toNode, entry) {
  fromNode.contributions = fromNode.contributions.filter((item) => item.uid !== entry.uid);
  toNode.contributions.push(entry);
}

function isDistortionPlayable(player, card) {
  const open = listOpenNodes();
  switch (card.id) {
    case "D01": return open.length > 0;
    case "D02": return Boolean(bestEnemyContribution(player));
    case "D03": return Boolean(findMovable(player)) && open.length > 1;
    case "D04": return ownContributions(player).length > 0;
    case "D05": return Boolean(findSwapPair(allOpenContributions().filter(({ entry }) => !isProtected(entry, player.id))));
    case "D06": return state.deck.length > 0;
    case "D07": return Boolean(findCrowdedNode());
    case "D08": return ownContributions(player).length > 0;
    case "D09": return open.length > 0;
    case "D10": return open.length > 0 && player.hand.some((item) => isCatalyst(item) && item.power === 1);
    case "D11": return state.discard.some(isCatalyst);
    case "D12": return state.players.length > 1;
    default: return false;
  }
}

function canPlayDistortion(player, card) {
  return !player.cannotDistortThisTurn && isDistortionPlayable(player, card);
}

// Applica l'effetto. Restituisce false (senza alterare nulla) se non ha bersagli validi.
function resolveDistortion(player, card) {
  if (!isDistortionPlayable(player, card)) return false;
  const open = listOpenNodes();
  if (card.id === "D01") {
    const node = open.slice().sort((a, b) => progress(b) - progress(a))[0];
    node.tempBoostNext = 1;
    log(`${node.name} riceve un sovraccarico temporaneo.`);
    return true;
  }
  if (card.id === "D02") {
    const target = bestEnemyContribution(player).entry;
    target.mod -= 1;
    log(`${target.name} viene ridotta di 1.`);
    return true;
  }
  if (card.id === "D03") {
    const movable = findMovable(player);
    const destination = open.find((node) => node.id !== movable.node.id);
    moveContribution(movable.node, destination, movable.entry);
    log(`${movable.entry.name} si sposta su ${destination.name}.`);
    return true;
  }
  if (card.id === "D04") {
    const target = ownContributions(player)[0];
    target.entry.protectedUntil = state.turnNumber + state.players.length;
    log(`${target.entry.name} viene protetta.`);
    return true;
  }
  if (card.id === "D05") {
    const pair = findSwapPair(allOpenContributions().filter(({ entry }) => !isProtected(entry, player.id)));
    moveContribution(pair.a.node, pair.b.node, pair.a.entry);
    moveContribution(pair.b.node, pair.a.node, pair.b.entry);
    log(`${pair.a.entry.name} e ${pair.b.entry.name} si scambiano posizione.`);
    return true;
  }
  if (card.id === "D06") {
    const seen = state.deck.splice(Math.max(0, state.deck.length - 3));
    const pick = bestCardForBot(seen);
    player.hand.push(pick);
    seen.filter((item) => item.uid !== pick.uid).forEach((item) => state.deck.unshift(item));
    log(`${player.name} sceglie una carta tra le prime tre.`);
    return true;
  }
  if (card.id === "D07") {
    const node = findCrowdedNode();
    Object.values(groupByOwner(node.contributions)).forEach((entries) => {
      if (entries.length >= 2) removeContribution(node, entries[0]);
    });
    log(`${node.name} disperde una carta dai giocatori piu investiti.`);
    return true;
  }
  if (card.id === "D08") {
    const target = ownContributions(player)[0];
    target.entry.effectiveElement = bestElementForNode(target.node);
    log(`${target.entry.name} viene ricalibrata in ${target.entry.effectiveElement}.`);
    return true;
  }
  if (card.id === "D09") {
    const node = open.slice().sort((a, b) => progress(b) - progress(a))[0];
    node.lockedUntilTurn = state.turnNumber + state.players.length;
    log(`${node.name} viene ancorato fino al prossimo giro.`);
    return true;
  }
  if (card.id === "D10") {
    const valueOne = player.hand.find((item) => isCatalyst(item) && item.power === 1);
    const node = chooseNodeForCard(player, open, valueOne);
    discardFromHand(player, card.uid);
    player.hand = player.hand.filter((item) => item.uid !== valueOne.uid);
    channelCard(player, valueOne, node, true);
    return true;
  }
  if (card.id === "D11") {
    const index = state.discard.findIndex(isCatalyst);
    discardFromHand(player, card.uid);
    const [recovered] = state.discard.splice(index, 1);
    player.hand.push(recovered);
    if (player.hand.length) discardFromHand(player, chooseDiscard(player).uid);
    log(`${player.name} recupera un Catalizzatore dagli scarti.`);
    return true;
  }
  if (card.id === "D12") {
    const target = state.players.find((item) => item.id !== player.id);
    target.skipFirstDraw = true;
    log(`${target.name} non potra pescare come prima azione.`);
    return true;
  }
  return false;
}

// ---------- stabilizzazione, punteggio e vittoria ----------
function checkAllNodes() {
  state.nodes.forEach(checkNodeStabilization);
}

function checkNodeStabilization(node) {
  if (node.capturedBy !== null || node.lockedUntilTurn > state.turnNumber) return;
  if (!isComplete(node)) return;
  const scores = majorityScores(node);
  const ranked = Object.entries(scores).map(([owner, power]) => [Number(owner), power]).sort((a, b) => b[1] - a[1]);
  const topPower = ranked[0][1];
  const tied = ranked.filter(([, power]) => power === topPower).map(([owner]) => owner);
  // Regolamento, punto 6: in pareggio vince chi ha contribuito per primo tra i pari.
  const winnerId = tied.length === 1
    ? tied[0]
    : node.contributions.filter((entry) => tied.includes(entry.owner)).sort((a, b) => a.order - b.order)[0].owner;
  const winner = state.players[winnerId];
  node.capturedBy = winnerId;
  winner.captured.push({ id: node.id, name: node.name, power: topPower });
  node.contributions.forEach((entry) => state.discard.push(baseCard(entry)));
  node.contributions = [];
  log(`${winner.name} stabilizza ${node.name}.`);
  checkVictory();
}

function winnerNames() {
  return state.winners.map((id) => state.players[id].name).join(" e ");
}

function checkVictory() {
  if (isOver()) return;
  const qualified = state.players.filter((player) => player.captured.length >= state.victoryTarget);
  if (qualified.length === 0) return;
  // Regolamento, punto 9: a parita di condizione vince chi ha piu potenza sui Nodi ottenuti; se resta parita, e condivisa.
  const powerOf = (player) => player.captured.reduce((sum, node) => sum + node.power, 0);
  const best = Math.max(...qualified.map(powerOf));
  state.winners = qualified.filter((player) => powerOf(player) === best).map((player) => player.id);
  log(state.winners.length === 1 ? `${winnerNames()} vince la partita.` : `Vittoria condivisa: ${winnerNames()}.`);
}

// ---------- fine turno ----------
function endTurn() {
  if (!state || isOver()) return;
  const player = currentPlayer();
  while (player.hand.length > TURN_RULES.maxHandSize) {
    const discarded = chooseDiscard(player);
    discardFromHand(player, discarded.uid);
    log(`${player.name} scarta ${discarded.name} per il limite mano.`);
  }
  expireTurnEffects();
  player.retargetUid = null;
  state.current = (state.current + 1) % state.players.length;
  state.turnNumber += 1;
  state.actionsLeft = TURN_RULES.actionsPerTurn;
  const next = currentPlayer();
  next.cannotDistortThisTurn = false;
  next.skipDrawThisTurn = false;
  if (next.type === "human") next.handRevealed = false;
  clearSelection();
  log(`Turno di ${esc(next.name)}.`);
  render();
  maybeRunBot();
}

function expireTurnEffects() {
  state.nodes.forEach((node) => {
    node.tempBoostNext = 0;
    node.contributions.forEach((entry) => {
      entry.mod -= entry.turnBonus || 0;
      entry.turnBonus = 0;
    });
  });
}

// ---------- bot ----------
function maybeRunBot() {
  if (!state || isOver() || busyBot || currentPlayer().type !== "bot") return;
  busyBot = true;
  render();
  window.setTimeout(botStep, BOT_STEP_MS);
}

// Un'azione del bot per passo, cosi il giocatore fisico segue cosa succede.
function botStep() {
  const player = currentPlayer();
  if (isOver()) {
    busyBot = false;
    render();
    return;
  }
  performBotAction(player, chooseBotAction(player));
  if (!isOver() && state.actionsLeft <= 0) endTurn();
  if (isOver() || currentPlayer() !== player) {
    busyBot = false;
    render();
    maybeRunBot();
    return;
  }
  render();
  window.setTimeout(botStep, BOT_STEP_MS);
}

function performBotAction(player, action) {
  if (action.type === "channel") {
    player.hand = player.hand.filter((card) => card.uid !== action.card.uid);
    channelCard(player, action.card, action.node);
    spendAction(player);
    checkVictory();
    return;
  }
  if (action.type === "distort" && resolveDistortion(player, action.card)) {
    discardFromHand(player, action.card.uid);
    log(`${player.name} lancia ${action.card.name}.`);
    checkAllNodes();
    spendAction(player);
    checkVictory();
    return;
  }
  botDraw(player);
}

function botDraw(player) {
  if (shouldBlockFirstDraw(player, state.actionsLeft)) {
    log(`${player.name} non puo pescare come prima azione.`);
  } else if (player.skipDrawThisTurn) {
    player.skipDrawThisTurn = false;
    log(`${player.name} salta una pesca.`);
  } else {
    drawCards(player, 1);
    log(`${player.name} pesca 1 carta.`);
  }
  spendAction(player);
}

function chooseBotAction(player) {
  const open = listOpenNodes();
  const catalysts = player.hand.filter(isCatalyst);
  const playable = player.hand.filter((card) => isDistortion(card) && canPlayDistortion(player, card));
  if (open.length === 0) return { type: "draw" };

  if (player.difficulty === "base") {
    const settings = BOT_DIFFICULTIES.base;
    if (catalysts.length && Math.random() < settings.randomCatalystChance) {
      return { type: "channel", card: randomItem(catalysts), node: randomItem(open) };
    }
    if (playable.length && Math.random() < settings.randomDistortionChance) {
      return { type: "distort", card: randomItem(playable) };
    }
    return { type: "draw" };
  }

  const winningPlay = bestImmediateNodeCompletion(player, catalysts, open);
  if (winningPlay) return winningPlay;
  const helpful = playable.find((card) => HELPFUL_DISTORTIONS.includes(card.id));
  if (helpful && player.hand.length >= 4) return { type: "distort", card: helpful };
  const bestCatalyst = bestCatalystPlay(player, catalysts, open);
  if (bestCatalyst) return bestCatalyst;
  const bestDistortion = playable.sort((a, b) => distortionPriority(b.id) - distortionPriority(a.id))[0];
  if (bestDistortion) return { type: "distort", card: bestDistortion };
  return { type: "draw" };
}

function bestCardForBot(cards) {
  const catalyst = cards.filter(isCatalyst).sort((a, b) => b.power - a.power)[0];
  return catalyst || cards[0];
}

function withGhost(node, player, card) {
  return { ...node, contributions: [...node.contributions, ghostEntry(player, card)] };
}

function bestImmediateNodeCompletion(player, catalysts, nodes) {
  for (const card of catalysts) {
    for (const node of nodes) {
      if (isComplete(withGhost(node, player, card))) return { type: "channel", card, node };
    }
  }
  return null;
}

function scoreChannel(player, card, node) {
  const ownPower = node.contributions
    .filter((entry) => entry.owner === player.id)
    .reduce((sum, entry) => sum + valueOf(entry), 0);
  return scoreCatalystForBot({ card, node, totals: totalsOf(node), ownPower });
}

function bestCatalystPlay(player, catalysts, nodes) {
  let best = null;
  let bestScore = -Infinity;
  for (const card of catalysts) {
    for (const node of nodes) {
      const score = scoreChannel(player, card, node);
      if (score > bestScore) {
        bestScore = score;
        best = { type: "channel", card, node };
      }
    }
  }
  return best;
}

// ---------- render ----------
function render() {
  if (!state) return;
  const focus = captureFocus();
  const player = currentPlayer();
  const over = isOver();
  $("current-player").textContent = over ? `${winnerNames()} ha vinto` : `${player.name}${player.type === "bot" ? " (bot)" : ""}`;
  $("actions-left").textContent = over ? "-" : state.actionsLeft;
  $("deck-count").textContent = state.deck.length;
  $("victory-target").textContent = `${state.victoryTarget} Nodi`;
  const actionable = canHumanAct();
  $("draw-button").disabled = !actionable;
  $("end-turn-button").disabled = !actionable;
  coverButton.hidden = over || player.type !== "human" || !player.handRevealed;
  $("selection-hint").textContent = selectionHint();
  renderPlayers();
  renderNodes();
  renderHand();
  renderAdvisor();
  renderLog();
  restoreFocus(focus);
}

function selectionHint() {
  if (isOver()) return "Partita conclusa.";
  if (manualHint) return manualHint;
  if (waitingForNode) return "Scegli un Nodo valido.";
  if (busyBot) return "Il bot sta ragionando...";
  return "Scegli una carta o pesca.";
}

// Il DOM viene ricostruito a ogni render: si ripristina il focus da tastiera sull'elemento equivalente.
function captureFocus() {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  if (el.dataset.cardUid) return `[data-card-uid="${el.dataset.cardUid}"]`;
  if (el.dataset.nodeId) return `[data-node-id="${el.dataset.nodeId}"]`;
  if (el.dataset.suggest) return `[data-suggest="${el.dataset.suggest}"]`;
  if (el.dataset.action) return `[data-action="${el.dataset.action}"]`;
  if (el.id) return `#${el.id}`;
  return null;
}

function restoreFocus(selector) {
  if (selector) document.querySelector(selector)?.focus({ preventScroll: true });
}

function renderPlayers() {
  $("players").innerHTML = state.players.map((player) => `
    <section class="player-card ${player.id === state.current ? "active" : ""} ${state.winners.includes(player.id) ? "winner" : ""}">
      <div class="player-name">
        <span>${esc(player.name)}</span>
        <span>${player.type === "bot" ? "Bot" : "Fisico"}</span>
      </div>
      <div class="player-stats">
        <span>${player.hand.length} carte</span>
        <span>${player.captured.length}/${state.victoryTarget} Nodi</span>
      </div>
      <div class="captured-nodes">${player.captured.map((node) => `<span class="token">${node.id}</span>`).join("") || "<span class=\"token\">-</span>"}</div>
    </section>
  `).join("");
}

function renderNodes() {
  const selecting = Boolean(waitingForNode) && canHumanAct();
  $("nodes").innerHTML = state.nodes.map((node) => {
    const totals = totalsOf(node);
    const captured = node.capturedBy !== null;
    const interactive = selecting && !captured;
    const reqs = node.universal
      ? `<span class="element-pill pill-universal">3 elementi a 2+</span>`
      : Object.entries(node.requirements).map(([element, value]) => `<span class="element-pill pill-${cssByElement[element]}">${element} ${value}</span>`).join("");
    const cornerBadges = ELEMENTS.map((element) => `
      <span class="corner-badge corner-${cssByElement[element]} pill-${cssByElement[element]}">
        <b>${element[0]}</b>${totals[element]}
      </span>
    `).join("");
    const a11y = interactive ? `role="button" tabindex="0" aria-label="Scegli ${esc(node.name)}"` : "";
    return `
      <article class="node-card node ${captured ? "captured" : ""} ${interactive ? "selectable" : ""} ${suggestedMove?.nodeId === node.id ? "suggested" : ""}" data-node-id="${node.id}" ${a11y}>
        <div class="corner-badges">${cornerBadges}</div>
        <div class="node-art"><img src="${nodeImagePath(node)}" onerror="this.onerror=null;this.src='${nodeTemplatePath()}'" alt=""></div>
        <div class="card-head">
          <div>
            <div class="card-title">${node.name}</div>
            <div class="card-type">${captured ? `Stabilizzato da ${esc(state.players[node.capturedBy].name)}` : node.element}</div>
          </div>
          <div class="orb">N</div>
        </div>
        <div class="requirements">${reqs}</div>
        <div class="contributions">${node.contributions.map(renderContribution).join("") || "<span class=\"card-type\">Nessuna energia incanalata</span>"}</div>
        <div class="flavour">${node.flavour}</div>
      </article>
    `;
  }).join("");
}

function renderContribution(entry) {
  return `
    <div class="mini-card ${cssByElement[entry.effectiveElement]}">
      <strong>${entry.name}</strong> - ${esc(state.players[entry.owner].name)}<br>
      ${entry.effectiveElement} ${valueOf(entry)}${isShielded(entry) ? " - protetta" : ""}
    </div>
  `;
}

function renderHand() {
  const player = currentPlayer();
  const hand = $("hand");
  $("hand-title").textContent = `Mano di ${player.name}`;
  if (shouldHidePhysicalHand(player)) {
    $("hand-help").textContent = "Conferma quando il dispositivo e davanti al giocatore corretto.";
    hand.innerHTML = `
      <section class="hand-privacy">
        <div class="privacy-mark">Aetheria</div>
        <h3>Turno di ${esc(player.name)}</h3>
        <p>La mano e coperta per evitare che gli altri giocatori vedano le carte.</p>
        <button type="button" data-action="reveal">Mostra mano</button>
      </section>
    `;
    return;
  }
  if (player.type === "bot") {
    $("hand-help").textContent = "Le carte del bot sono nascoste durante il suo turno.";
    hand.innerHTML = Array.from({ length: player.hand.length }, (_, index) => `
      <article class="hand-card card-back" style="--tilt:${handTilt(index, player.hand.length)}deg">
        <div class="card-title">Echoes</div>
        <div class="card-art"><div class="card-sigil"></div></div>
        <div class="effect">Carta coperta</div>
        <div class="card-foot"><span>Aetheria</span><span>?</span></div>
      </article>
    `).join("");
    return;
  }
  $("hand-help").textContent = "Clicca un Catalizzatore per incanalarlo o una Distorsione per lanciarla.";
  hand.innerHTML = player.hand.map((card, index) => {
    const catalyst = isCatalyst(card);
    const className = catalyst ? cssByElement[card.element] : "distortion";
    const badge = catalyst ? card.power : "D";
    const kind = catalyst ? card.element : card.type;
    const selected = selectedCardId === card.uid;
    const suggested = suggestedMove?.cardUid === card.uid;
    return `
      <article class="hand-card ${className} playable ${selected ? "selected" : ""} ${suggested ? "suggested" : ""}" role="button" tabindex="0" aria-label="${esc(card.name)}" data-card-uid="${card.uid}" style="--tilt:${handTilt(index, player.hand.length)}deg;--spin:${(index * 33) % 360}deg;--turn:${(index * 17) % 80}deg">
        <div class="card-head">
          <div>
            <div class="card-title">${card.name}</div>
            <div class="card-type">${card.category}</div>
          </div>
          <div class="orb">${badge}</div>
        </div>
        <div class="card-art"><img src="${cardImagePath(card)}" onerror="this.onerror=null;this.src='${cardTemplatePath(card)}'" alt=""></div>
        <div class="effect">${card.effect}</div>
        <div class="card-foot"><span>${kind}</span><span>${card.id}</span></div>
        <div class="flavour">${card.flavour}</div>
      </article>
    `;
  }).join("") || "<p class=\"selection-hint\">La mano e vuota. Pesca una carta.</p>";
}

function cardImagePath(card) {
  const id = card.id.toLowerCase();
  if (isDistortion(card)) return `assets/cards/distortions/${id}.webp`;
  return `assets/cards/catalysts/${card.element.toLowerCase()}/${id}.webp`;
}

function cardTemplatePath(card) {
  if (isDistortion(card)) return "assets/cards/templates/distortion.svg";
  return `assets/cards/templates/catalyst-${card.element.toLowerCase()}.svg`;
}

function nodeImagePath(node) {
  return `assets/cards/nodes/${node.id.toLowerCase()}.webp`;
}

function nodeTemplatePath() {
  return "assets/cards/templates/node.svg";
}

function handTilt(index, total) {
  if (total <= 1) return 0;
  const center = (total - 1) / 2;
  return Math.max(-10, Math.min(10, (index - center) * 3));
}

function renderAdvisor() {
  const advisor = $("advisor");
  $("draw-button").classList.toggle("suggested", suggestedMove?.type === "draw");
  if (isOver()) {
    advisor.innerHTML = `<div class="advisor-card"><strong>Partita conclusa</strong> Avvia una nuova partita per ricevere nuovi consigli.</div>`;
    return;
  }
  const player = currentPlayer();
  if (player.type !== "human" || busyBot) {
    advisor.innerHTML = `<div class="advisor-card"><strong>Attesa bot</strong> Il consiglio torna disponibile quando gioca un giocatore fisico.</div>`;
    return;
  }
  if (!player.handRevealed) {
    advisor.innerHTML = `<div class="advisor-card"><strong>Mano coperta</strong> Premi Mostra mano quando il dispositivo e davanti a ${esc(player.name)}. I consigli appariranno dopo la conferma.</div>`;
    return;
  }
  const moves = suggestMoves(player).slice(0, 3);
  advisor.innerHTML = moves.map((move, index) => `
    <div class="advisor-card">
      <strong>${index + 1}. ${move.title}</strong>
      ${move.reason}<br>
      <button type="button" data-suggest="${move.id}">${move.where}</button>
    </div>
  `).join("");
}

// ---------- consiglio mosse ----------
function suggestMoves(player) {
  const moves = [];
  const open = listOpenNodes();
  const catalysts = player.hand.filter(isCatalyst);
  const immediate = bestImmediateNodeCompletion(player, catalysts, open);
  if (immediate) {
    moves.push(channelMove("finish", "Chiudi un Nodo", `Gioca ${immediate.card.name} su ${immediate.node.name}: completa i requisiti e prova a vincere la maggioranza.`, immediate.card, immediate.node, 100));
  }
  const bestChannel = bestCatalystPlay(player, catalysts, open);
  if (bestChannel) {
    moves.push(channelMove("channel", "Costruisci il Nodo migliore", `Gioca ${bestChannel.card.name} su ${bestChannel.node.name}: e la combinazione piu utile per i requisiti attuali.`, bestChannel.card, bestChannel.node, 70));
  }
  const bestDistortion = player.hand
    .filter((card) => isDistortion(card) && canPlayDistortion(player, card))
    .sort((a, b) => distortionPriority(b.id) - distortionPriority(a.id))[0];
  if (bestDistortion) {
    moves.push({
      id: `distort:${bestDistortion.uid}`,
      type: "card",
      cardUid: bestDistortion.uid,
      score: 58,
      title: "Usa una Distorsione",
      reason: `${bestDistortion.name} puo cambiare il ritmo del turno senza investire potenza su un Nodo.`,
      where: `Premi la carta ${bestDistortion.name}`
    });
  }
  moves.push({
    id: "draw",
    type: "draw",
    score: player.hand.length <= 2 ? 65 : 28,
    title: "Pesca una carta",
    reason: player.hand.length <= 2 ? "Hai poche opzioni in mano: pescare aumenta le scelte disponibili." : "Mossa prudente se non vuoi esporti subito su un Nodo.",
    where: "Premi il pulsante Pesca"
  });
  return uniqueMoves(moves).sort((a, b) => b.score - a.score);
}

function channelMove(prefix, title, reason, card, node, score) {
  return {
    id: `${prefix}:${card.uid}:${node.id}`,
    type: "channel",
    cardUid: card.uid,
    nodeId: node.id,
    score,
    title,
    reason,
    where: `Premi ${card.name}, poi premi ${node.name}`
  };
}

function uniqueMoves(moves) {
  const seen = new Set();
  return moves.filter((move) => {
    const key = `${move.type}:${move.cardUid || ""}:${move.nodeId || ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function previewSuggestion(moveId) {
  const move = suggestMoves(currentPlayer()).find((item) => item.id === moveId);
  if (!move) return;
  clearSelection();
  suggestedMove = move;
  if (move.type === "channel") {
    selectedCardId = move.cardUid;
    waitingForNode = { mode: "channel", cardUid: move.cardUid };
  } else if (move.type === "card") {
    selectedCardId = move.cardUid;
  }
  manualHint = move.where;
  render();
  window.setTimeout(() => {
    const target = move.cardUid
      ? document.querySelector(`[data-card-uid="${move.cardUid}"]`)
      : $("draw-button");
    target?.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
  }, 40);
}

function renderLog() {
  $("log").innerHTML = state.log.map((entry) => `<li>${esc(entry)}</li>`).join("");
}

// ---------- avvio e gestione eventi ----------
function bindEvents() {
  $("player-count").addEventListener("change", renderPlayerConfigs);
  $("player-configs").addEventListener("change", (event) => {
    if (event.target.name?.startsWith("type-")) syncPlayerConfigVisibility();
  });
  $("setup-form").addEventListener("submit", (event) => {
    event.preventDefault();
    startGame(readSetup());
  });
  $("demo-button").addEventListener("click", startGuidedDemo);
  $("new-game-button").addEventListener("click", () => location.reload());
  $("rules-button").addEventListener("click", () => $("rules-dialog").showModal());
  $("draw-button").addEventListener("click", humanDraw);
  $("end-turn-button").addEventListener("click", endTurn);
  coverButton.addEventListener("click", coverCurrentHand);
  // Delegazione: il contenuto di #nodes, #hand e #advisor viene ricreato a ogni render.
  $("nodes").addEventListener("click", (event) => {
    const node = event.target.closest("[data-node-id]");
    if (node) clickNode(node.dataset.nodeId);
  });
  $("hand").addEventListener("click", (event) => {
    if (event.target.closest("[data-action='reveal']")) return revealCurrentHand();
    const card = event.target.closest("[data-card-uid]");
    if (card) playHandCard(card.dataset.cardUid);
  });
  $("advisor").addEventListener("click", (event) => {
    const button = event.target.closest("[data-suggest]");
    if (button) previewSuggestion(button.dataset.suggest);
  });
  // Tastiera: Invio/Spazio attivano le carte e i Nodi selezionabili.
  document.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && event.target.matches?.("[role='button'][data-card-uid], [role='button'][data-node-id]")) {
      event.preventDefault();
      event.target.click();
    }
  });
}

function initGame() {
  coverButton = document.createElement("button");
  coverButton.type = "button";
  coverButton.textContent = "Copri mano";
  coverButton.hidden = true;
  document.querySelector(".hand-actions").prepend(coverButton);
  bindEvents();
  renderPlayerConfigs();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initGame);
} else {
  initGame();
}
