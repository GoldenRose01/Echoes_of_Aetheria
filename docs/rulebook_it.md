# Echoes of Aetheria - Regolamento

Per 2-4 giocatori. Una partita dura circa 15-20 minuti.

## 1. Componenti

- 5 carte Nodo.
- 28 carte Catalizzatore: 4 elementi (Fuoco, Acqua, Vento, Terra), 7 carte per elemento con potenza 1, 1, 1, 2, 2, 2, 3.
- 12 carte Distorsione.

Totale: 45 carte. Gli ID sono N01-N05, C01-C28, D01-D12.

## 2. Preparazione

1. Mettete le 5 carte Nodo al centro del tavolo, tutte scoperte.
2. Mescolate insieme Catalizzatori e Distorsioni: è il mazzo principale.
3. Ogni giocatore pesca 4 carte.
4. Scegliete a caso il primo giocatore.
5. Lasciate spazio per una pila degli scarti.

## 3. Turno

Nel proprio turno si fanno esattamente 2 azioni. La stessa azione si può ripetere.

- **Pescare**: 1 carta dal mazzo.
- **Incanalare**: 1 Catalizzatore dalla mano su un Nodo non ancora stabilizzato.
- **Lanciare**: 1 Distorsione dalla mano. Se ne applica l'effetto e poi si scarta.

Se non si può fare nessuna azione, si passa il turno.

Alla fine del turno, se hai più di 7 carte in mano, scartane fino ad averne 7.

## 4. Incanalare

1. Scegli un Nodo aperto.
2. Metti il Catalizzatore davanti al Nodo, con la tua parte verso di te: indica il proprietario.
3. Aggiungi la sua potenza e il suo elemento al totale del Nodo.
4. Applica l'eventuale effetto.

## 5. Stabilizzazione

Ogni Nodo richiede una combinazione di elementi:

- N01 Fuoco 4 e Terra 2.
- N02 Acqua 4 e Vento 2.
- N03 Terra 3 e Vento 3.
- N04 Fuoco 3 e Acqua 3.
- N05 Prisma: almeno 2 di potenza in tre elementi diversi.

Un Nodo si stabilizza quando tutti i suoi requisiti sono raggiunti o superati. Esempio: se il Nodo richiede Fuoco 3 e Terra 2, si stabilizza con almeno 3 di Fuoco e 2 di Terra.

## 6. Assegnazione

Quando un Nodo si stabilizza:

1. Si somma la potenza dei Catalizzatori di ogni giocatore su quel Nodo.
2. Vince il Nodo il giocatore con la potenza più alta.
3. In parità vince chi ha incanalato per primo su quel Nodo, tra i giocatori in parità.
4. Tutti i Catalizzatori del Nodo vanno negli scarti.

Il Nodo vinto resta davanti a chi l'ha ottenuto e conta per la vittoria.

## 7. Distorsioni

- Si gioca una Distorsione dalla mano, si applica l'effetto, poi si scarta.
- Se l'effetto è parzialmente applicabile, si applica la parte possibile.
- Se non c'è nessun bersaglio valido, la carta non si può giocare.

## 8. Mazzo esaurito

Quando il mazzo finisce, si rimescolano gli scarti per formare un nuovo mazzo. I Catalizzatori ancora sui Nodi restano dove sono.

## 9. Vittoria

- 2 giocatori: vince chi stabilizza per primo 3 Nodi.
- 3-4 giocatori: vince chi stabilizza per primo 2 Nodi.
- Se più giocatori raggiungono la condizione nello stesso momento, vince chi ha più potenza sui Nodi ottenuti. In parità, la vittoria è condivisa.

## 10. Variante rapida

A 2 giocatori si gioca fino a 2 Nodi invece di 3.

## Lacune note dell'implementazione web

Questi punti sono scelti dal software e non sono scritti sopra. Il regolamento li lascia aperti.

- **Effetti automatici**: i Catalizzatori applicano il proprio effetto senza chiedere il bersaglio. I Catalizzatori che ne hanno bisogno (per esempio Lama Termica o Spirale di Quarzo) scelgono il primo bersaglio valido.
- **Distorsioni automatiche**: il bersaglio delle Distorsioni è scelto dal software con una regola semplice (il Nodo più avanzato, il Catalizzatore più forte, e così via).
- **Scarti dalla mano**: quando si deve scartare, il software sceglie il Catalizzatore più debole.
- **Soffio Alto (C15)**: nel web la scelta del Nodo avviene sempre al momento dell'incanalamento, quindi l'effetto non cambia nulla. Da chiarire nel regolamento.
- **Stallo**: dopo 300 turni la partita si chiude e vince chi ha più Nodi.
- **Tutti i Nodi chiusi senza vincitore**: vince chi ha più Nodi.
