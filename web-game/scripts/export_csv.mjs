// Esporta il database delle 45 carte in ../data/cards.csv, dalla stessa fonte del gioco (src/data.js).
// Esegui con: node scripts/export_csv.mjs   (dalla cartella web-game)

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NODES, CATALYSTS, DISTORTIONS } from '../src/data.js';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, '../../data/cards.csv');

const q = (v) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const header = ['ID Carta', 'Nome Carta', 'Categoria', 'Elemento/Tipo', 'Valore Potenza', 'Requisiti/Effetto speciale', 'Flavour Text'];

const rows = [
  ...NODES.map((n) => [
    n.id, n.name, 'Nodo', n.element, '',
    n.rule === 'prism'
      ? 'Richiede almeno 2 potenza in tre elementi diversi'
      : `Richiede ${Object.entries(n.requires).map(([e, v]) => `${e} ${v}`).join(' e ')}`,
    n.flavour,
  ]),
  ...CATALYSTS.map((c) => [c.id, c.name, 'Catalizzatore', c.element, c.power, c.text, c.flavour]),
  ...DISTORTIONS.map((d) => [d.id, d.name, 'Distorsione', d.kind, '', d.text, d.flavour]),
];

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, [header, ...rows].map((r) => r.map(q).join(',')).join('\n') + '\n', 'utf8');
console.log(`Scritte ${rows.length} carte in ${out}`);
