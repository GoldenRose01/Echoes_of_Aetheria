// Interfaccia: impostazioni, partita, scheda Regole. Tutta la logica sta in rules/.

import { NODES, CATALYSTS, DISTORTIONS, ELEMENTS } from './data.js';
import {
  createGame, applyAction, legalActions, cardPower, sumByElement,
  canDraw, currentPlayer, openNodes,
} from './rules/engine.js';
import { chooseAction, suggestMoves, describeAction } from './rules/bot.js';
import { BOT_STEP_MS } from './rules/constants.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const HEX = { Fuoco: '#c2410c', Acqua: '#0e7490', Vento: '#4d7c0f', Terra: '#78350f', Distorsione: '#6d28d9', Nodo: '#334155' };

let game = null;
let selectedId = null;
let botTimer = null;
let revealedTurn = -1;
let lastMessage = '';

// ---------- immagini: file in assets/, con riserva SVG se il file manca ----------

function placeholderUri(label, color, id) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="${color}"/><circle cx="150" cy="180" r="90" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="6"/><text x="150" y="370" font-size="30" fill="#fff" text-anchor="middle" font-family="sans-serif">${esc(id)} ${esc(label)}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function artHtml(card) {
  const isDist = card.type === 'distortion';
  const path = isDist
    ? `assets/distortions/${card.id.toLowerCase()}.webp`
    : `assets/catalysts/${card.element.toLowerCase()}/${card.id.toLowerCase()}.webp`;
  const fallback = placeholderUri(isDist ? 'Distorsione' : card.element, isDist ? HEX.Distorsione : HEX[card.element], card.id);
  return `<img alt="" loading="lazy" src="${path}" data-fallback="${fallback}" onerror="this.onerror=null;this.src=this.dataset.fallback">`;
}

function nodeArtHtml(node) {
  const path = `assets/nodes/${node.id.toLowerCase()}.webp`;
  const fallback = placeholderUri('Nodo', HEX.Nodo, node.id);
  return `<img alt="" loading="lazy" src="${path}" data-fallback="${fallback}" onerror="this.onerror=null;this.src=this.dataset.fallback">`;
}

// ---------- impostazioni ----------

const DEFAULT_NAMES = ['Arcanista', 'Bot', 'Bot', 'Bot'];

function buildSeats() {
  const count = Number($('count').value);
  const rows = [];
  for (let i = 0; i < 4; i++) {
    const hidden = i >= count ? 'hidden' : '';
    rows.push(`
      <div class="seat" ${hidden}>
        <input aria-label="Nome giocatore ${i + 1}" value="${i === 0 ? 'Arcanista' : `Bot ${i}`}" data-seat-name="${i}">
        <select aria-label="Tipo giocatore ${i + 1}" data-seat-type="${i}">
          <option value="human" ${i === 0 ? 'selected' : ''}>Giocatore</option>
          <option value="bot" ${i === 0 ? '' : 'selected'}>Bot</option>
        </select>
        <select aria-label="Difficoltà giocatore ${i + 1}" data-seat-level="${i}">
          <option value="easy">Facile</option>
          <option value="normal" selected>Normale</option>
          <option value="hard">Difficile</option>
        </select>
      </div>`);
  }
  $('seats').innerHTML = rows.join('');
}

function readPlayers() {
  const count = Number($('count').value);
  const players = [];
  for (let i = 0; i < count; i++) {
    players.push({
      name: document.querySelector(`[data-seat-name="${i}"]`).value.trim() || DEFAULT_NAMES[i],
      type: document.querySelector(`[data-seat-type="${i}"]`).value,
      difficulty: document.querySelector(`[data-seat-level="${i}"]`).value,
    });
  }
  return players;
}

function startGame() {
  game = createGame({ players: readPlayers(), quick: $('quick').checked && Number($('count').value) === 2 });
  selectedId = null;
  revealedTurn = -1;
  lastMessage = '';
  showView('game');
  renderAll();
}

// ---------- schermate ----------

function showView(name) {
  const isRules = name === 'rules';
  $('tab-game').setAttribute('aria-selected', String(!isRules));
  $('tab-rules').setAttribute('aria-selected', String(isRules));
  $('view-rules').hidden = !isRules;
  $('view-game').hidden = isRules || !game;
  $('view-setup').hidden = isRules || !!game;
}

// ---------- rendering ----------

function renderStatus() {
  const el = $('status');
  if (!game) { el.textContent = ''; return; }
  const cur = currentPlayer(game);
  const who = cur.type === 'human' ? 'tocca a te' : 'turno del bot';
  const parts = [
    `Turno ${game.turn + 1}`,
    `${cur.name} (${who})`,
    `Azioni ${game.actionsUsed}/2`,
    `Mazzo ${game.deck.length}`,
    `Scarti ${game.discard.length}`,
  ];
  let html = esc(parts.join(' · '));
  if (game.over) {
    const names = game.winners.map((i) => game.players[i].name).join(' e ');
    html = `<strong>Partita finita.</strong> ${game.winners.length > 1 ? 'Vittoria condivisa' : 'Vince'}: ${esc(names)}${game.fallback ? ' (chiusura per stallo o nodi finiti)' : ''}. <button type="button" id="new-game" data-focus="new-game">Nuova partita</button>`;
  }
  if (lastMessage) html += `<div role="status">${esc(lastMessage)}</div>`;
  el.innerHTML = html;
  const again = $('new-game');
  if (again) again.addEventListener('click', () => { game = null; showView('game'); $('view-setup').hidden = false; renderAll(); });
}

function renderNodes() {
  const human = currentPlayer(game).type === 'human' && !game.over;
  const selectedCard = human ? currentPlayer(game).hand.find((c) => c.id === selectedId) : null;
  $('nodes').innerHTML = game.nodes.map((node) => {
    const sums = sumByElement(game, node);
    const reqs = node.def.rule === 'prism'
      ? [['Prisma', ELEMENTS.filter((e) => sums[e] >= 2).length, 3, 'elementi con 2+']]
      : Object.entries(node.def.requires).map(([el, need]) => [el, Math.min(sums[el], need), need, '']);
    const bars = reqs.map(([label, have, need, note]) => `
      <div class="progress">
        <span>${esc(label)} ${have}/${need} ${esc(note)}</span>
        <div class="bar"><span style="width:${Math.round((have / need) * 100)}%"></span></div>
      </div>`).join('');
    const items = node.cards.map((c) => `<li>${esc(game.players[c.owner].name)}: ${esc(c.name)} (${esc(c.element)} ${cardPower(game, c)})</li>`).join('');
    let status = 'Aperto';
    if (node.closed) status = `Vinto da ${game.players[node.winner].name}`;
    else if (node.lockUntil > game.turn) status = 'Bloccato da Ancoraggio Comune';
    const canChannel = selectedCard && !node.closed && selectedCard.type === 'catalyst';
    const button = canChannel
      ? `<button type="button" data-focus="node-${node.id}">Incanala qui</button>`
      : '';
    return `
      <article class="node ${node.closed ? 'closed' : ''}" aria-label="${esc(node.name)}">
        <header><strong>${esc(node.id)} ${esc(node.name)}</strong><span class="chip" style="background:${HEX.Nodo}">${esc(node.def.element)}</span></header>
        ${nodeArtHtml(node)}
        <p class="flavour">${esc(node.def.flavour)}</p>
        ${bars}
        <div>${esc(status)} ${button}</div>
        <ul class="contributions">${items || '<li>Nessun Catalizzatore</li>'}</ul>
      </article>`;
  }).join('');
  $('nodes').querySelectorAll('[data-focus^="node-"]').forEach((b) => {
    b.addEventListener('click', () => runAction({ type: 'channel', cardId: selectedId, nodeId: b.dataset.focus.slice(5) }));
  });
}

function renderHand() {
  const el = $('hand');
  if (game.over) { el.innerHTML = ''; return; }
  const cur = currentPlayer(game);
  if (cur.type !== 'human') {
    el.innerHTML = `<p class="meta">Turno di ${esc(cur.name)}: ${cur.hand.length} carte in mano.</p>`;
    return;
  }
  if (revealedTurn !== game.turn) { el.innerHTML = ''; return; }
  el.innerHTML = cur.hand.map((c) => {
    const isDist = c.type === 'distortion';
    const meta = isDist ? `Distorsione · ${esc(c.kind)}` : `${esc(c.element)} · potenza ${c.base}`;
    return `
      <button type="button" class="card ${isDist ? 'distortion' : ''}" data-focus="hand-${c.id}" data-card-id="${c.id}" aria-pressed="${selectedId === c.id}" aria-label="${esc(c.id)} ${esc(c.name)}, ${isDist ? 'Distorsione' : 'Catalizzatore'}">
        ${artHtml(c)}
        <span class="name">${esc(c.id)} ${esc(c.name)}</span>
        <span class="meta">${meta}</span>
        <p class="text">${esc(c.text)}</p>
        <span class="meta">${isDist ? 'Premi per lanciarla' : (selectedId === c.id ? 'Scegli un Nodo aperto' : 'Premi per sceglierla')}</span>
      </button>`;
  }).join('') || '<p class="meta">Nessuna carta in mano.</p>';
  el.querySelectorAll('[data-card-id]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.cardId;
      const card = cur.hand.find((c) => c.id === id);
      if (card.type === 'distortion') runAction({ type: 'distortion', cardId: id });
      else { selectedId = selectedId === id ? null : id; renderAll(); }
    });
  });
}

function renderActions() {
  const el = $('actions');
  if (game.over) { el.innerHTML = ''; return; }
  const cur = currentPlayer(game);
  const human = cur.type === 'human';
  const legal = human ? legalActions(game) : [];
  const drawOk = human && canDraw(game);
  const passOk = human && legal.length === 0;
  el.innerHTML = `
    <button type="button" data-focus="draw" ${drawOk ? '' : 'disabled'}>Pesca 1 carta</button>
    <button type="button" data-focus="pass" ${passOk ? '' : 'disabled'}>Passa</button>
    ${selectedId ? '<button type="button" data-focus="deselect">Annulla scelta</button>' : ''}`;
  el.querySelector('[data-focus="draw"]').addEventListener('click', () => runAction({ type: 'draw' }));
  el.querySelector('[data-focus="pass"]').addEventListener('click', () => runAction({ type: 'pass' }));
  const des = el.querySelector('[data-focus="deselect"]');
  if (des) des.addEventListener('click', () => { selectedId = null; renderAll(); });
}

function renderAdvisor() {
  const el = $('advisor');
  const cur = currentPlayer(game);
  if (game.over || cur.type !== 'human' || revealedTurn !== game.turn) { el.innerHTML = ''; return; }
  const moves = suggestMoves(game, 3);
  if (!moves.length) { el.innerHTML = '<h2>Consiglio</h2><p>Nessuna mossa utile: puoi passare.</p>'; return; }
  el.innerHTML = `<h2>Consiglio</h2><ul>${moves.map((m, i) => `
    <li>${esc(describeAction(game, m.action))} <button type="button" data-focus="advice-${i}">Applica</button></li>`).join('')}</ul>`;
  moves.forEach((m, i) => {
    el.querySelector(`[data-focus="advice-${i}"]`).addEventListener('click', () => runAction(m.action));
  });
}

function renderLog() {
  const el = $('log');
  el.innerHTML = `<h2>Registro</h2>${game.log.slice(-40).map((l) => `<p>${esc(l)}</p>`).join('')}`;
  el.scrollTop = el.scrollHeight;
}

function renderReveal() {
  const el = $('reveal');
  const cur = currentPlayer(game);
  if (game.over || cur.type !== 'human' || revealedTurn === game.turn) {
    el.hidden = true;
    el.innerHTML = '';
    return;
  }
  el.hidden = false;
  el.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-labelledby="reveal-title">
    <h2 id="reveal-title">Passa il dispositivo a ${esc(cur.name)}</h2>
    <p>La mano resta nascosta finché non premi il pulsante.</p>
    <button type="button" class="primary" data-focus="reveal-btn">Mostra la mia mano</button></div>`;
  el.querySelector('[data-focus="reveal-btn"]').addEventListener('click', () => {
    revealedTurn = game.turn;
    renderAll();
    $('hand').querySelector('button')?.focus();
  });
}

function renderAll() {
  const focusKey = document.activeElement?.dataset?.focus;
  if (!game) { showView('game'); return; }
  renderStatus();
  renderNodes();
  renderHand();
  renderActions();
  renderAdvisor();
  renderLog();
  renderReveal();
  if (focusKey) {
    const target = document.querySelector(`[data-focus="${CSS.escape(focusKey)}"]`);
    if (target && !target.disabled) target.focus();
  }
  scheduleBot();
}

// ---------- azioni e bot ----------

function runAction(action) {
  const res = applyAction(game, action);
  lastMessage = res.ok ? '' : res.message;
  selectedId = null;
  renderAll();
  // Se l'elemento con il focus è sparito (carta giocata, Nodo chiuso), il focus torna su un punto sensato.
  if (!document.activeElement || document.activeElement === document.body) {
    const next = document.querySelector('#hand [data-card-id]')
      ?? document.querySelector('#actions [data-focus="draw"]:not([disabled])')
      ?? document.querySelector('#reveal:not([hidden]) button')
      ?? document.querySelector('#actions button:not([disabled])')
      ?? document.getElementById('status');
    next?.focus();
  }
}

function scheduleBot() {
  clearTimeout(botTimer);
  botTimer = null;
  if (!game || game.over) return;
  if (currentPlayer(game).type !== 'bot') return;
  botTimer = setTimeout(() => {
    botTimer = null;
    const action = chooseAction(game);
    applyAction(game, action);
    renderAll();
  }, BOT_STEP_MS);
}

// ---------- scheda Regole ----------

function buildRulesIndex() {
  const rows = [
    ...NODES.map((n) => ({ id: n.id, name: n.name, meta: `Nodo · ${n.element}`, text: n.rule === 'prism' ? '2 potenza in almeno 3 elementi diversi' : Object.entries(n.requires).map(([e, v]) => `${e} ${v}`).join(', ') })),
    ...CATALYSTS.map((c) => ({ id: c.id, name: c.name, meta: `Catalizzatore · ${c.element} · potenza ${c.power}`, text: c.text })),
    ...DISTORTIONS.map((d) => ({ id: d.id, name: d.name, meta: `Distorsione · ${d.kind}`, text: d.text })),
  ];
  const list = $('card-index');
  list.innerHTML = rows.map((r) => `<li data-search="${esc(`${r.id} ${r.name} ${r.meta} ${r.text}`.toLowerCase())}"><strong>${esc(r.id)} ${esc(r.name)}</strong><div class="meta">${esc(r.meta)}</div><div>${esc(r.text)}</div></li>`).join('');
  $('card-search').addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    list.querySelectorAll('li').forEach((li) => { li.hidden = q !== '' && !li.dataset.search.includes(q); });
  });
}

// ---------- avvio ----------

function init() {
  buildSeats();
  $('count').addEventListener('change', buildSeats);
  $('start').addEventListener('click', startGame);
  $('tab-game').addEventListener('click', () => showView('game'));
  $('tab-rules').addEventListener('click', () => showView('rules'));
  buildRulesIndex();
  showView('game');
}

init();
