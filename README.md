# Echoes of Aetheria

Gioco di carte per 2-4 giocatori. Ogni giocatore stabilizza Nodi di una rete eterica incanalando Catalizzatori e lanciando Distorsioni. Vince chi ottiene più Nodi.

Questo branch (`0-to-finish`) è la ricostruzione del progetto partendo solo da [`prompts/prompt.md`](prompts/prompt.md). Il regolamento, il database delle carte e il gioco web sono stati rifatti da zero seguendo quel file.

## Contenuto

| Percorso | Cosa contiene |
|---|---|
| `prompts/prompt.md` | Guida con i prompt per ricreare il progetto e la sua coerenza |
| `docs/rulebook_it.md` | Regolamento completo in italiano |
| `data/cards.csv` | Database delle 45 carte (generato da `web-game/src/data.js`) |
| `web-game/` | Versione web giocabile, JavaScript puro, senza dipendenze |
| `print/` | Layout di stampa delle 45 carte, 63 x 88 mm |

## Avviare la versione web

Il gioco usa moduli ES, quindi serve un server HTTP. Non funziona aprendo `index.html` direttamente dal file system.

```bash
cd web-game
python3 -m http.server 8000
```

Poi apri `http://localhost:8000` nel browser.

Le immagini delle carte vanno in `web-game/assets/` (vedi `prompts/prompt.md`, sezione 6). Se un file manca, il gioco mostra una riserva SVG con il colore dell'elemento: il gioco funziona anche senza immagini.

## Stampare le carte

Con lo stesso server (dalla radice del repo):

```bash
python3 -m http.server 8000
```

Apri `http://localhost:8000/print/index.html` e stampa con scala 100% e senza margini. Ogni carta occupa una pagina da 63 x 88 mm. La pagina mostra in alto quante carte hanno il testo troncato.

## Test

```bash
cd web-game
npm test
```

- `tests/simulate.mjs` simula 90 partite di soli bot (2, 3 e 4 giocatori). Controlla che il numero di carte resti 45 a ogni passo, che ogni partita finisca e che ogni azione dei bot sia legale.
- `tests/effects.mjs` verifica con scenari mirati gli effetti dei Catalizzatori.

## Esportare il CSV

```bash
cd web-game
node scripts/export_csv.mjs
```

## Dove sta la logica

- `web-game/src/data.js`: contenuto delle carte e dei Nodi.
- `web-game/src/rules/constants.js`: numeri di regola (mano, limiti, vittoria, passo dei bot).
- `web-game/src/rules/engine.js`: stato di gioco, azioni, effetti, stabilizzazione, vittoria.
- `web-game/src/rules/bot.js`: bot e consiglio mosse.
- `web-game/src/main.js`: interfaccia, senza regole di gioco.

Le lacune note tra regolamento e implementazione web sono elencate in fondo a `docs/rulebook_it.md`.
