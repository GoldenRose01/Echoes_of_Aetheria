# Prompt per ricreare Echoes of Aetheria

Questo file raccoglie i prompt, in ordine, che servono per rifare il progetto da zero: concept, regolamento, carte, illustrazioni, layout, versione web e documentazione. Ogni prompt è pensato per un LLM o un generatore di immagini gratuito. Dove serve, i valori sono quelli reali del progetto, così che il risultato resti coerente con le altre fasi.

Il file copre la parte **Creative Project** dell'esame. La parte **Paper discussion** è separata e non richiede questi prompt.

## Come usarlo

1. Segui le fasi nell'ordine. Ogni fase produce un output che la successiva usa come input.
2. Sostituisci i segnaposto tra parentesi quadre, per esempio `[TEMA]`.
3. Salva ogni prompt e ogni risposta importante: l'esame chiede i prompt usati per ogni strumento, e il report tecnico li descrive passo per passo.
4. Dopo ogni fase controlla la coerenza con la checklist finale (sezione 10).

Strumenti gratuiti adatti: un LLM generico (per testi, regole e tabelle), un generatore di immagini gratuito o con piano free (per gli artwork), Canva o un editor HTML/CSS (per il layout delle carte).

## 0. Vincoli dell'esame

Questi vincoli vengono dalle linee guida e valgono per tutto il progetto:

- Il gioco deve essere **originale**: personaggi, immagini, lore, regole e nomi sono creati da te. Niente copie di artwork, regolamenti o ambientazioni altrui.
- Devi definire: meccaniche e struttura logica, regolamento formale, design visivo delle carte, manuale di gioco.
- Puoi scrivere in **italiano o inglese**. Le linee guida incoraggiano entrambe le versioni.
- Gli strumenti generativi devono essere **gratuiti**. Per ogni strumento va conservato il prompt usato.
- Il gioco deve essere giocabile da **almeno 2 persone**, equilibrato, semplice da capire e rigiocabile.
- **Contenuti vietati**: violenza esplicita, odio o discriminazione, contenuti sessuali o nudità, volgarità o simboli di odio o danno, promozione di droghe, alcol o attività illegali, stereotipi su culture, religioni o etnie.
- Se il gioco tratta temi delicati (autolesionismo, salute mentale, trauma), va inserito un avviso all'inizio e le risorse di supporto.
- Restano a te i diritti d'autore. Iscrivendoti concedi all'organizzazione una licenza non esclusiva per usare l'opera a fini didattici.
- Criteri di valutazione: capacità di usare gli strumenti generativi, originalità, espressività. La novità deve emergere da meccaniche, interazioni, profondità strategica; la lore è opzionale.

## 1. Regole per mantenere la coerenza

Prima di iniziare, fissa questi principi. Compaiono in tutti i prompt successivi.

- **Glossario unico**: Nodo, Catalizzatore, Distorsione, Elemento (Fuoco, Acqua, Vento, Terra), Potenza, Stabilizzazione, Maggioranza. Non cambiare i nomi tra una fase e l'altra.
- **Numeri fissi**:
  - 45 carte: 5 Nodi, 28 Catalizzatori, 12 Distorsioni.
  - Per ogni elemento, 7 Catalizzatori con potenza 1, 1, 1, 2, 2, 2, 3.
  - 2 azioni per turno. Mano iniziale di 4 carte. Limite di mano a fine turno: 7 carte.
  - Vittoria: 3 Nodi in partita a 2 giocatori, 2 Nodi in partita a 3-4 giocatori.
- **Una regola, un posto**: ogni regola è scritta una sola volta nel regolamento. Le carte la richiamano con il glossario, senza riscriverla.
- **ID stabili**: N01–N05, C01–C28, D01–D12. Ogni output ha gli ID, così i file si collegano senza ambiguità.
- **Scrivi come una persona**: frasi semplici, niente frasi di ringraziamento o formule da chatbot nel testo del gioco.

## 2. Fase 1 - Concept

Obiettivo: avere un concept originale, breve e con una identità chiara.

```text
Ti chiedo una mano a definire un gioco di carte originale per 2-4 giocatori, con partite da 15-20 minuti.

Tema di partenza: [TEMA, per esempio "rete magitecnica antica e frammenti di energia" oppure un tema libero, purché originale].

Dammi, in italiano:
1. Titolo di lavoro e tre alternative.
2. Tema e lore in massimo 120 parole. Niente personaggi o luoghi di opere esistenti.
3. Obiettivo del gioco e come si vince, in due frasi.
4. Cosa succede in un turno, descritto in cinque passi.
5. Tre idee di meccanica che rendano il gioco diverso dai classici giochi di carte, ognuna con un esempio concreto.
6. Tre rischi di bilanciamento e come li affronteresti.

Vincoli: niente violenza esplicita, niente contenuti sessuali, niente stereotipi su culture o religioni. Il tono deve essere semplice e chiaro.
```

Riferimento del progetto: Echoes of Aetheria usa un tema fantasy-magitech astratto. Il giocatore è un "Arcanista" che stabilizza Nodi, cioè frammenti di una rete eterica. Ti serve come esempio, non come modello da copiare.

## 3. Fase 2 - Regolamento

Obiettivo: regolamento formale, completo e senza ambiguità, in una struttura che regga l'esempio di gioco.

```text
Scrivi il regolamento completo di [TITOLO], in italiano, per 2-4 giocatori. Usa questi parametri, che non vanno cambiati:

- Componenti: 5 carte Nodo, 28 carte Catalizzatore (4 elementi, 7 per elemento, potenza 1, 1, 1, 2, 2, 2, 3), 12 carte Distorsione.
- Setup: i 5 Nodi al centro; ogni giocatore pesca 4 carte; primo giocatore scelto a caso.
- Turno: esattamente 2 azioni, scelte tra pescare 1 carta, incanalare 1 Catalizzatore su un Nodo non stabilizzato, lanciare 1 Distorsione. La stessa azione si può ripetere.
- Fine turno: se in mano ci sono più di 7 carte, si scartano fino a 7.
- Stabilizzazione: un Nodo è stabilizzato quando tutti i suoi requisiti elementali sono raggiunti o superati. Il Nodo Prisma richiede almeno 2 potenza in 3 elementi diversi.
- Assegnazione: vince il Nodo il giocatore con più potenza totale su quel Nodo. In pareggio vince chi ha incanalato per primo tra i pari. I Catalizzatori del Nodo vanno negli scarti.
- Distorsioni: si applicano una volta, poi si scartano. Se non c'è un bersaglio valido, la carta non si può giocare. Se un effetto è parzialmente applicabile, si applica la parte possibile.
- Mazzo esaurito: gli scarti si rimescolano nel mazzo. Le carte ancora sui Nodi restano dove sono.
- Vittoria: 3 Nodi in 2 giocatori, 2 Nodi in 3-4 giocatori. Se più giocatori raggiungono la condizione nello stesso momento, vince chi ha più potenza sui Nodi ottenuti; se resta parità, la vittoria è condivisa.
- Se tutti i Nodi sono stabilizzati senza che nessuno raggiunga la soglia, vince chi ha più Nodi (parità: vittoria condivisa). Se un giocatore non ha azioni legali, passa il turno.
- Variante rapida: a 2 giocatori si gioca fino a 2 Nodi.

Per ogni regola, aggiungi un esempio numerico breve. Numera le sezioni: 1 Componenti, 2 Setup, 3 Turno, 4 Incanalare, 5 Stabilizzazione, 6 Assegnazione, 7 Distorsioni, 8 Fine mazzo, 9 Vittoria, 10 Variante.

Alla fine elenca eventuali punti che possono essere letti in due modi, e proponi la lettura più semplice.
```

Nota di coerenza: il regolamento generato deve confermare questi parametri, non reinventarli. Il file di destinazione è `docs/rulebook_it.md`.

## 4. Fase 3 - Database delle carte

Obiettivo: una tabella unica, con gli ID stabili, da cui derivano artwork, layout e versione web.

```text
Crea il database completo delle 45 carte di [TITOLO] come tabella CSV con queste colonne:

ID Carta, Nome Carta, Categoria, Elemento/Tipo, Valore Potenza, Requisiti/Effetto speciale, Flavour Text

Regole:
- ID: N01–N05 per i Nodi, C01–C28 per i Catalizzatori, D01–D12 per le Distorsioni.
- Categoria: esattamente "Nodo", "Catalizzatore" o "Distorsione".
- Catalizzatori: 7 per elemento (Fuoco, Acqua, Vento, Terra), con potenza 1, 1, 1, 2, 2, 2, 3.
- Nodi: ognuno richiede due elementi (uno dei quali può essere Nodo universale). I requisiti devono essere raggiungibili in 4-6 turni.
- Effetti: usa solo i verbi del regolamento (incanalare, spostare, ridurre, scartare, pescare, proteggere, scambiare). Ogni effetto deve avere un bersaglio chiaro.
- Nessun effetto dei Catalizzatori valore 3 deve essere gratuito: almeno uno ha un costo o uno svantaggio.
- Flavour text: massimo 12 parole, tono poetico ma semplice.
- Nessun nome uguale a quello di un'opera esistente.
- Testi in italiano.

Alla fine segnala ogni carta che usa un effetto non presente nel regolamento.
```

Nota: la tabella completa del progetto è nell'appendice A. Dopo aver generato il database con questo prompt, confrontalo con la tabella: nomi, potenze e distribuzione devono coincidere. Gli effetti possono differire, ma allora va aggiornato anche il regolamento.

Nota sull'implementazione web: alcuni effetti dei Catalizzatori sono applicati in automatico, senza scelta per il giocatore fisico. Il compromesso va scritto nella sezione "Lacune note" del regolamento. Non è un errore.

## 5. Fase 4 - Playtest e bilanciamento

```text
Simula una partita a 2 giocatori di [TITOLO] usando il regolamento e il database che ti ho dato. Mostra i primi 4 turni, una riga per azione: chi gioca, cosa gioca, su quale Nodo, cosa cambia.

Alla fine:
1. Dimmi se ogni Nodo può essere stabilizzato in 4-6 turni.
2. Individua le carte che sembrano troppo forti o inutili, con il motivo.
3. Individua eventuali situazioni di stallo (nessuno può fare progressi).
4. Proponi al massimo tre modifiche piccole, ognuna con l'ID della carta e il valore prima e dopo.
```

Ripeti il playtest dopo ogni modifica. Annota ogni iterazione: è la base del report tecnico.

## 6. Fase 5 - Illustrazioni delle carte

### 6.1 Stile globale (da usare in ogni prompt)

Scrivi lo stile una sola volta e incollalo in ogni richiesta, così le immagini restano coerenti.

```text
Stile: illustrazione fantasy-magitech, luce runica morbida, dettagli meccanici e cristallini, contrasto forte, nessuna scritta, nessun logo, composizione centrata su un solo soggetto, sfondo scuro e atmosferico. Formato verticale 3:4.
```

### 6.2 Vincoli negativi (da aggiungere sempre)

```text
Niente testo o lettere nell'immagine, niente loghi o marchi, niente volti riconoscibili, niente nudità, niente simboli religiosi, niente simboli d'odio o di violenza, niente riferimenti a opere esistenti.
```

### 6.3 Nodi (N01–N05)

Un Nodo è un monumento centrale. Il soggetto deriva dal nome e dal flavour text della tabella. Ogni Nodo ha una palette dominante.

```text
[STILE GLOBALE]
[VINCOLI NEGATIVI]
Soggetto: [NOME NODO], [FLAVOUR TEXT]. Un altare o un monumento sospeso, dominante [PALETTE].
```

Palette dei Nodi: N01 Fuoco/Terra (rosso e ocra); N02 Acqua/Vento (blu e bianco); N03 Terra/Vento (verde e ocra); N04 Fuoco/Acqua (arancio e blu); N05 Prisma (multicolore, con luce bianca al centro).

### 6.4 Catalizzatori (C01–C28)

Ogni elemento ha una palette fissa, così le carte dello stesso elemento si riconoscono a colpo d'occhio.

```text
[STILE GLOBALE]
[VINCOLI NEGATIVI]
Soggetto: [NOME CARTA], [FLAVOUR TEXT]. Oggetto isolato al centro, palette [PALETTE ELEMENTO], potenza visiva proporzionale al valore [VALORE]: più energia per il valore 3, più sobrietà per il valore 1.
```

Palette: Fuoco arancio e rosso; Acqua blu e ciano; Vento bianco e verde pallido; Terra verde-ocra e marrone.

### 6.5 Distorsioni (D01–D12)

Le Distorsioni hanno una palette diversa dai Catalizzatori, così non si confondono con le risorse. Il progetto usa argento e violetto.

```text
[STILE GLOBALE]
[VINCOLI NEGATIVI]
Soggetto: [NOME CARTA], [FLAVOUR TEXT]. Energia instabile o un'azione in corso, palette argento e violetto, senso di movimento.
```

### 6.6 Formato e nomi dei file

- Formato 3:4, esportazione in PNG e WebP.
- Nomi: `nodes/n01.webp`, `catalysts/<elemento>/c01.webp`, `distortions/d01.webp`, minuscole, con due cifre.
- Ogni immagine si controlla a occhio: niente scritte generate per errore, soggetto leggibile a piccole dimensioni.

## 7. Fase 6 - Layout delle carte

Obiettivo: carta stampabile in formato 63x88 mm, leggibile e coerente.

```text
Crea un layout HTML e CSS per una carta da gioco di 63x88 mm, stampabile. Il file deve avere @page con questa misura, senza margini che tagliano il contenuto.

Struttura dall'alto in basso:
- intestazione con nome e categoria;
- indicatore elemento o tipo nell'angolo;
- valore di potenza in un cerchio (solo per i Catalizzatori);
- riquadro immagine centrale, con proporzioni fisse;
- area testo con effetto o requisito, in corpo leggibile;
- flavour text in corsivo, più piccolo;
- piè di pagina con ID e nome dell'elemento.

Il layout deve gestire testi lunghi senza sforare: riduci il corpo del testo fino a un minimo, poi tronca con avviso. Usa colori dell'elemento come accento, sfondo scuro, bordo netto. Niente animazioni.
```

Riferimento: se nel progetto esistono file di stampa di prova (per esempio `prototype/`), usali come riferimento visivo. Non sono richiesti per ricreare il gioco.

## 8. Fase 7 - Versione web (facoltativa, ma presente nel progetto)

```text
Crea una versione giocabile nel browser di [TITOLO], per 2-4 giocatori, umani o bot.

Vincoli tecnici:
- JavaScript puro, moduli ES, nessuna dipendenza esterna, nessun passo di compilazione.
- Le costanti di regola stanno in una cartella `rules/` (punteggi, mano, vittoria, bot). Il contenuto delle carte sta in `data.js`. Il runtime importa entrambi: niente numeri duplicati.
- Le immagini si caricano dalla cartella assets con un'immagine di riserva (template SVG) se manca il file.
- Accessibilità: le carte e i Nodi selezionabili si attivano con Invio e Spazio, e il focus resta sulla carta dopo ogni azione.
- Il giocatore fisico vede prima una schermata che copre la mano, poi la mano.
- I bot agiscono un passo alla volta, con una pausa breve.

Schermate: setup (numero di giocatori, tipo e difficoltà), partita (Nodi, mano, stato, registro, consiglio mosse), scheda Regole con ricerca nell'indice delle carte.

Dimmi quali file crei e perché, e aggiungi un test che simuli partite di soli bot e verifichi che il numero di carte resti invariato.
```

Dati da usare: le 45 carte sono nell'appendice A (ID, nome, categoria, elemento, potenza, effetto). Ogni Catalizzatore ha un campo `effect` che il motore interpreta; il testo dell'effetto è quello dell'appendice. Le costanti (mano iniziale 4, limite 7, 2 azioni, vittoria 3/2, passo bot 650 ms) stanno in `rules/constants.js`.

Decisioni di interpretazione da fissare nel codice (il regolamento non le dice):
- C04 Lama Termica: "tua potenza Fuoco" = un tuo Catalizzatore Fuoco di valore 1 su un altro Nodo aperto.
- C15 Soffio Alto: nel web il Nodo si sceglie sempre al momento dell'incanalamento, quindi l'effetto non cambia nulla. Va dichiarato come lacuna.
- C17 Runa del Maestrale: il +1 vale solo per la maggioranza, non per la potenza di gioco.
- C10 e C24: il +1 dura fino alla fine del turno in cui la carta è giocata.
- D01: il +1 resta sulla carta fino alla stabilizzazione.
- Distorsioni e scarti dalla mano: il web sceglie il bersaglio con una regola semplice, senza chiedere al giocatore. Va scritto nel regolamento come lacuna nota.

Nota: la versione web richiede un server HTTP, perché usa moduli ES. Va scritto nel README.

## 9. Fase 8 - Manuale e report tecnico

### 9.1 Manuale

```text
Trasforma il regolamento in un manuale di gioco in italiano, pensato per chi non ha mai giocato a un gioco di carte. Struttura: cosa serve, obiettivo, preparazione, un turno passo per passo, una tabella con le carte, tre esempi di gioco, domande frequenti. Frasi brevi, niente gergo. Poi traducilo in inglese mantenendo gli stessi ID delle carte.
```

### 9.2 Report tecnico (per l'esame)

```text
Scrivi un report tecnico breve, in italiano, sul processo con cui ho generato [TITOLO]. Sezioni:
1. Strumenti e modelli usati, con versione o piano gratuito quando lo sai.
2. Prompt engineering: quali prompt ho usato per ogni fase e perché, con almeno un esempio di prompt cattivo e di quello migliorato.
3. Iterazioni: cosa è cambiato dalla prima versione all'ultima, con date e motivo.
4. Decisioni di design e scelte di bilanciamento.
5. Limiti: cosa è stato semplificato o non è stato implementato.

Usa i dati che ti fornisco e non inventare strumenti o date che non ho usato.
```

Il registro dei prompt usati va in `docs/prompt_log.md`: crealo se manca, e aggiornalo ogni volta che ricrei il progetto.

## 10. Checklist finale di coerenza

Prima di consegnare, chiedi a un LLM di controllare il progetto con questo prompt:

```text
Controlla questi file di [TITOLO]: regolamento, database delle carte, manuale. Segnala, in una tabella con colonne File, Riga o sezione, Problema, Correzione:
- numeri di carte o di Nodi che non tornano;
- potenze fuori da 1-3 o distribuzione per elemento diversa da 1, 1, 1, 2, 2, 2, 3;
- nomi di carte, Nodi o regole scritti in modo diverso tra i file;
- effetti che usano regole non presenti nel regolamento;
- frasi che sembrano scritte da un chatbot o da un manuale tecnico.
Non riscrivere nulla: elenca soltanto.
```

Poi verifica a mano:

- [ ] 45 carte, con ID N01–N05, C01–C28, D01–D12.
- [ ] Catalizzatori: 7 per elemento, potenze 1, 1, 1, 2, 2, 2, 3.
- [ ] Stessi nomi nel database, nelle illustrazioni, nel layout e nella versione web.
- [ ] Valori di vittoria: 3 Nodi a 2 giocatori, 2 Nodi a 3-4.
- [ ] Nessun contenuto vietato dalle linee guida.
- [ ] Prompt salvati per ogni strumento, più il report tecnico.
- [ ] Testi in italiano, o in inglese, o in entrambe le lingue, senza mescolarle.

## Appendice A - Database di riferimento (45 carte)

Tabella di riferimento: il CSV della fase 3 deve coincidere con questa tabella per ID, nome, categoria, elemento, potenza. Il testo di alcuni Nodi può differire nel formato ("Richiede Fuoco 4 e Terra 2" o "Fuoco 4, Terra 2"), ma non nei valori.

| ID | Nome | Categoria | Elemento / tipo | Potenza | Requisito o effetto |
|---|---|---|---|---|---|
| N01 | Nodo del Fuoco Ancestrale | Nodo | Fuoco/Terra | - | Fuoco 4, Terra 2 |
| N02 | Nodo delle Maree Sospese | Nodo | Acqua/Vento | - | Acqua 4, Vento 2 |
| N03 | Nodo del Bosco Magnetico | Nodo | Terra/Vento | - | Terra 3, Vento 3 |
| N04 | Nodo della Forgia Nebulare | Nodo | Fuoco/Acqua | - | Fuoco 3, Acqua 3 |
| N05 | Nodo del Prisma Eterico | Nodo | Universale | - | 2 potenza in almeno 3 elementi diversi |
| C01 | Scintilla Risonante | Catalizzatore | Fuoco | 1 | Dopo averla incanalata puoi guardare la prima carta del mazzo. |
| C02 | Braci Guidate | Catalizzatore | Fuoco | 1 | Se giochi questa carta su un Nodo con almeno 1 Terra pesca 1 carta poi scarta 1 carta. |
| C03 | Fiamma di Rame | Catalizzatore | Fuoco | 1 | Nessun effetto. |
| C04 | Lama Termica | Catalizzatore | Fuoco | 2 | Puoi spostare 1 tua potenza Fuoco da un altro Nodo a questo. |
| C05 | Sigillo Vulcanico | Catalizzatore | Fuoco | 2 | Se questo Nodo viene stabilizzato in questo turno questa carta vale +1 per la maggioranza. |
| C06 | Corona Incandescente | Catalizzatore | Fuoco | 2 | Nessun effetto. |
| C07 | Cuore di Magma | Catalizzatore | Fuoco | 3 | Dopo averla incanalata scarta 1 carta dalla mano. |
| C08 | Goccia Memoria | Catalizzatore | Acqua | 1 | Dopo averla incanalata puoi riprendere in mano 1 tua carta valore 1 da un Nodo diverso. |
| C09 | Velo di Rugiada | Catalizzatore | Acqua | 1 | Nessun effetto. |
| C10 | Anello di Marea | Catalizzatore | Acqua | 1 | Se il Nodo contiene Vento questa carta vale +1 fino alla fine del turno. |
| C11 | Canale Cristallino | Catalizzatore | Acqua | 2 | Pesca 1 carta se hai meno carte in mano di ogni avversario. |
| C12 | Specchio Fluente | Catalizzatore | Acqua | 2 | Puoi copiare l'elemento di un Catalizzatore valore 1 sullo stesso Nodo fino alla stabilizzazione. |
| C13 | Pozza Lunare | Catalizzatore | Acqua | 2 | Nessun effetto. |
| C14 | Leviatano in Ampolla | Catalizzatore | Acqua | 3 | Dopo averla incanalata non puoi lanciare Distorsioni in questo turno. |
| C15 | Soffio Alto | Catalizzatore | Vento | 1 | Dopo averla incanalata puoi cambiare bersaglio a una tua prossima azione di incanalamento in questo turno. |
| C16 | Piuma Eolica | Catalizzatore | Vento | 1 | Nessun effetto. |
| C17 | Runa del Maestrale | Catalizzatore | Vento | 1 | Se giochi una seconda carta su questo Nodo nello stesso turno essa vale +1 per la maggioranza. |
| C18 | Spirale di Quarzo | Catalizzatore | Vento | 2 | Puoi scambiare questa carta con un tuo Catalizzatore valore 1 su un altro Nodo. |
| C19 | Ali di Ottone | Catalizzatore | Vento | 2 | Nessun effetto. |
| C20 | Oracolo del Cielo | Catalizzatore | Vento | 2 | Guarda le prime 2 carte del mazzo e rimettile in qualsiasi ordine. |
| C21 | Ciclone Imbrigliato | Catalizzatore | Vento | 3 | Dopo averla incanalata un avversario pesca 1 carta. |
| C22 | Seme Litico | Catalizzatore | Terra | 1 | Nessun effetto. |
| C23 | Radice di Ferro | Catalizzatore | Terra | 1 | Questa carta non puo essere spostata da Distorsioni avversarie. |
| C24 | Argilla Viva | Catalizzatore | Terra | 1 | Se il Nodo contiene Acqua questa carta vale +1 fino alla fine del turno. |
| C25 | Colonna Basaltica | Catalizzatore | Terra | 2 | Nessun effetto. |
| C26 | Geode Senziente | Catalizzatore | Terra | 2 | Quando viene incanalata puoi proteggere 1 altro tuo Catalizzatore su questo Nodo fino al tuo prossimo turno. |
| C27 | Martello Tellurico | Catalizzatore | Terra | 2 | Puoi ridurre di 1 il valore di un Catalizzatore avversario su questo Nodo fino alla stabilizzazione. |
| C28 | Titano Dormiente | Catalizzatore | Terra | 3 | Dopo averla incanalata salta la tua prossima azione di pesca in questo turno. |
| D01 | Sovraccarico Eterico | Distorsione | Interferenza | - | Scegli un Nodo: il prossimo Catalizzatore incanalato su quel Nodo in questo turno vale +1. |
| D02 | Frattura di Runa | Distorsione | Interferenza | - | Riduci di 1 il valore di un Catalizzatore su un Nodo fino alla stabilizzazione. |
| D03 | Rimbalzo Arcano | Distorsione | Movimento | - | Sposta un tuo Catalizzatore valore 1 o 2 da un Nodo a un altro Nodo non stabilizzato. |
| D04 | Velo di Stasi | Distorsione | Difesa | - | Scegli un tuo Catalizzatore: non puo essere spostato o ridotto fino al tuo prossimo turno. |
| D05 | Scambio di Polarita | Distorsione | Movimento | - | Scambia due Catalizzatori dello stesso valore su due Nodi diversi. |
| D06 | Eco Preveggente | Distorsione | Controllo | - | Guarda le prime 3 carte del mazzo; pescane 1 e rimetti le altre in fondo in qualsiasi ordine. |
| D07 | Scarica di Dispersione | Distorsione | Interferenza | - | Scegli un Nodo: ogni giocatore con almeno 2 Catalizzatori su quel Nodo scarta 1 carta a sua scelta da quel Nodo. |
| D08 | Ricalibrazione | Distorsione | Controllo | - | Scegli un tuo Catalizzatore: cambia il suo elemento fino alla stabilizzazione mantenendo lo stesso valore. |
| D09 | Ancoraggio Comune | Distorsione | Difesa | - | Fino al tuo prossimo turno nessun giocatore puo stabilizzare il Nodo scelto. |
| D10 | Impulso Gemello | Distorsione | Accelerazione | - | Dopo questa carta puoi incanalare immediatamente un Catalizzatore valore 1 come azione gratuita. |
| D11 | Archivio Sommerso | Distorsione | Recupero | - | Riprendi in mano 1 Catalizzatore dalla pila degli scarti, poi scarta 1 carta. |
| D12 | Disallineamento Gentile | Distorsione | Controllo | - | Scegli un avversario: nel suo prossimo turno la prima azione non puo essere pescare. |

## Appendice B - Iterazioni documentate

- Versione iniziale: regole generiche, rischio di ambiguita nella stabilizzazione.
- Iterazione 1: definita la maggioranza di potenza per assegnare i Nodi.
- Iterazione 2: introdotti costi leggeri sui Catalizzatori valore 3.
- Iterazione 3: uniformata la terminologia tra Nodo, Catalizzatore e Distorsione.
- Iterazione 4: prototipo stampabile per verificare leggibilita e struttura della carta.
- Iterazione 5 (versione web): regole spostate in moduli separati, bot a passi, focus da tastiera, effetti dei Catalizzatori completati (C04, C08, C12, C15, C18, C20, C26, C27).
- Iterazione 6 (ricostruzione da zero, branch `0-to-finish`): verificato che l'appendice A coincide con il CSV per nomi, categorie e potenze, con distribuzione 1, 1, 1, 2, 2, 2, 3 per elemento. Aggiunta la regola di vittoria per Nodi finiti senza vincitore e le decisioni di interpretazione della sezione 8. Test: 90 partite di soli bot con 45 carte costanti, e 12 scenari sugli effetti dei Catalizzatori.
