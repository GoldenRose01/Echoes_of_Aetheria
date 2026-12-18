// Genera le carte da stampa dal contenuto del gioco (web-game/src/data.js).
// Ogni carta è un elemento 63 x 88 mm. Il testo si riduce fino a 1.9 mm, poi si tronca con avviso.

import { NODES, CATALYSTS, DISTORTIONS } from '../web-game/src/data.js';

const ACCENT = {
  Fuoco: '#ea580c',
  Acqua: '#0891b2',
  Vento: '#84cc16',
  Terra: '#a16207',
  Distorsione: '#c4b5fd',
};

// Palette dei Nodi, come da prompt (sezione 6.3)
const NODE_ACCENT = {
  N01: '#dc2626', // rosso e ocra
  N02: '#60a5fa', // blu e bianco
  N03: '#65a30d', // verde e ocra
  N04: '#f97316', // arancio e blu
  N05: '#f0abfc', // prisma: multicolore
};

const HEX_NODE = '#334155';
const MIN_FONT = 1.9;
const START_FONT = 2.6;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function placeholderUri(label, color, id) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 350"><rect width="300" height="350" fill="${color}"/><circle cx="150" cy="160" r="80" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="6"/><text x="150" y="330" font-size="26" fill="#fff" text-anchor="middle" font-family="sans-serif">${esc(id)} ${esc(label)}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// Stesse cartelle di web-game/assets: se il file manca, si usa la riserva SVG.
function artHtml(path, fallback) {
  return `<img alt="" src="${path}" data-fallback="${fallback}" onerror="this.onerror=null;this.src=this.dataset.fallback">`;
}

function nodeCard(node) {
  const req = node.rule === 'prism'
    ? 'Richiede almeno 2 potenza in tre elementi diversi.'
    : `Richiede ${Object.entries(node.requires).map(([e, v]) => `${e} ${v}`).join(' e ')}.`;
  const accent = NODE_ACCENT[node.id];
  return {
    id: node.id,
    accent,
    category: 'Nodo',
    badge: 'N',
    power: null,
    name: node.name,
    text: req,
    flavour: node.flavour,
    footer: `${node.id} · ${node.element}`,
    art: [`../web-game/assets/nodes/${node.id.toLowerCase()}.webp`, placeholderUri('Nodo', HEX_NODE, node.id)],
  };
}

function catalystCard(c) {
  return {
    id: c.id,
    accent: ACCENT[c.element],
    category: `Catalizzatore · ${c.element}`,
    badge: c.element[0],
    power: c.power,
    name: c.name,
    text: c.text,
    flavour: c.flavour,
    footer: `${c.id} · ${c.element}`,
    art: [`../web-game/assets/catalysts/${c.element.toLowerCase()}/${c.id.toLowerCase()}.webp`, placeholderUri(c.element, ACCENT[c.element], c.id)],
  };
}

function distortionCard(d) {
  return {
    id: d.id,
    accent: ACCENT.Distorsione,
    category: `Distorsione · ${d.kind}`,
    badge: 'D',
    power: null,
    name: d.name,
    text: d.text,
    flavour: d.flavour,
    footer: `${d.id} · ${d.kind}`,
    art: [`../web-game/assets/distortions/${d.id.toLowerCase()}.webp`, placeholderUri('Distorsione', ACCENT.Distorsione, d.id)],
  };
}

function cardHtml(c) {
  const power = c.power === null ? '' : `<div class="power" aria-label="Potenza ${c.power}">${c.power}</div>`;
  return `
  <article class="card" style="--accent:${c.accent}" aria-label="${esc(c.id)} ${esc(c.name)}">
    <div class="head">
      <div class="title"><div class="name">${esc(c.name)}</div><div class="cat">${esc(c.category)}</div></div>
      <div class="badge" aria-hidden="true">${esc(c.badge)}</div>
    </div>
    <div class="art">${artHtml(c.art[0], c.art[1])}${power}</div>
    <div class="body"><p>${esc(c.text)}</p></div>
    <p class="flavour">${esc(c.flavour)}</p>
    <div class="foot"><span>${esc(c.footer)}</span><span class="warn">testo troncato</span></div>
  </article>`;
}

// Riduce il testo finché entra nel riquadro. Se non entra neanche al minimo, tronca e segnala.
function fitCard(card) {
  const body = card.querySelector('.body');
  let size = START_FONT;
  body.style.fontSize = `${size}mm`;
  while (body.scrollHeight > body.clientHeight + 1 && size > MIN_FONT) {
    size = Math.round((size - 0.1) * 10) / 10;
    body.style.fontSize = `${Math.max(size, MIN_FONT)}mm`;
  }
  const clipped = body.scrollHeight > body.clientHeight + 1;
  card.classList.toggle('clipped', clipped);
  return clipped;
}

function build() {
  const cards = [
    ...NODES.map(nodeCard),
    ...CATALYSTS.map(catalystCard),
    ...DISTORTIONS.map(distortionCard),
  ];
  const sheet = document.getElementById('sheet');
  sheet.innerHTML = cards.map(cardHtml).join('');
  let clipped = 0;
  sheet.querySelectorAll('.card').forEach((el) => { if (fitCard(el)) clipped++; });
  const report = document.getElementById('report');
  report.textContent = `${cards.length} carte. Testo troncato su ${clipped} carte. Stampa con scala 100% e nessun margine.`;
  console.info(report.textContent);
}

// Attende i caratteri e le immagini prima di misurare il testo.
document.fonts?.ready.then(build) ?? build();
