// Contenuto delle carte. È la sola fonte per il runtime, per il CSV e per la scheda Regole.
// Ogni Catalizzatore ha un effetto (campo "effect") che il motore interpreta; gli altri campi sono testo.

export const ELEMENTS = ['Fuoco', 'Acqua', 'Vento', 'Terra'];

export const NODES = [
  { id: 'N01', name: 'Nodo del Fuoco Ancestrale', element: 'Fuoco/Terra', requires: { Fuoco: 4, Terra: 2 }, flavour: 'La montagna ricorda ogni scintilla.' },
  { id: 'N02', name: 'Nodo delle Maree Sospese', element: 'Acqua/Vento', requires: { Acqua: 4, Vento: 2 }, flavour: 'Un oceano immobile attende il primo respiro.' },
  { id: 'N03', name: 'Nodo del Bosco Magnetico', element: 'Terra/Vento', requires: { Terra: 3, Vento: 3 }, flavour: 'Il bosco sente il vento prima che arrivi.' },
  { id: 'N04', name: 'Nodo della Forgia Nebulare', element: 'Fuoco/Acqua', requires: { Fuoco: 3, Acqua: 3 }, flavour: 'Fuoco e acqua hanno imparato a parlarsi.' },
  { id: 'N05', name: 'Nodo del Prisma Eterico', element: 'Universale', requires: null, rule: 'prism', flavour: 'Ogni colore vi passa e resta uno.' },
];

const cat = (id, name, element, power, effect, text, flavour) =>
  ({ id, name, type: 'catalyst', element, power, effect, text, flavour });

export const CATALYSTS = [
  cat('C01', 'Scintilla Risonante', 'Fuoco', 1, 'peek', 'Dopo averla incanalata puoi guardare la prima carta del mazzo.', 'Piccola, ma ricorda la strada di casa.'),
  cat('C02', 'Braci Guidate', 'Fuoco', 1, 'braciDraw', 'Se giochi questa carta su un Nodo con almeno 1 Terra pesca 1 carta poi scarta 1 carta.', 'Guidate dalla brace, non dal vento.'),
  cat('C03', 'Fiamma di Rame', 'Fuoco', 1, 'none', 'Nessun effetto.', 'Un anello di rame, caldo al tatto.'),
  cat('C04', 'Lama Termica', 'Fuoco', 2, 'moveFire', 'Puoi spostare 1 tua potenza Fuoco da un altro Nodo a questo.', 'Taglia l\'aria e porta con sé la fiamma.'),
  cat('C05', 'Sigillo Vulcanico', 'Fuoco', 2, 'sealMajority', 'Se questo Nodo viene stabilizzato in questo turno questa carta vale +1 per la maggioranza.', 'Il sigillo si chiude con un ultimo calore.'),
  cat('C06', 'Corona Incandescente', 'Fuoco', 2, 'none', 'Nessun effetto.', 'Una corona che non si spegne mai.'),
  cat('C07', 'Cuore di Magma', 'Fuoco', 3, 'discardOne', 'Dopo averla incanalata scarta 1 carta dalla mano.', 'Dentro il magma batte un cuore antico.'),
  cat('C08', 'Goccia Memoria', 'Acqua', 1, 'recallOwn1', 'Dopo averla incanalata puoi riprendere in mano 1 tua carta valore 1 da un Nodo diverso.', 'Ricorda una goccia, e la riporta indietro.'),
  cat('C09', 'Velo di Rugiada', 'Acqua', 1, 'none', 'Nessun effetto.', 'Un velo leggero sopra la superficie.'),
  cat('C10', 'Anello di Marea', 'Acqua', 1, 'bonusIfVento', 'Se il Nodo contiene Vento questa carta vale +1 fino alla fine del turno.', 'Segue la marea e cambia con il vento.'),
  cat('C11', 'Canale Cristallino', 'Acqua', 2, 'drawIfFewer', 'Pesca 1 carta se hai meno carte in mano di ogni avversario.', 'Chiara come acqua che scorre in silenzio.'),
  cat('C12', 'Specchio Fluente', 'Acqua', 2, 'copyElement', 'Puoi copiare l\'elemento di un Catalizzatore valore 1 sullo stesso Nodo fino alla stabilizzazione.', 'Riflette ciò che trova, senza domandare.'),
  cat('C13', 'Pozza Lunare', 'Acqua', 2, 'none', 'Nessun effetto.', 'Riflesso bianco su un lago di luna.'),
  cat('C14', 'Leviatano in Ampolla', 'Acqua', 3, 'noDistortions', 'Dopo averla incanalata non puoi lanciare Distorsioni in questo turno.', 'Sotto l\'ampolla dorme un mare di ombre.'),
  cat('C15', 'Soffio Alto', 'Vento', 1, 'retarget', 'Dopo averla incanalata puoi cambiare bersaglio a una tua prossima azione di incanalamento in questo turno.', 'Un respiro alto, e il cielo cambia strada.'),
  cat('C16', 'Piuma Eolica', 'Vento', 1, 'none', 'Nessun effetto.', 'Vola piano, non lascia traccia.'),
  cat('C17', 'Runa del Maestrale', 'Vento', 1, 'secondBonus', 'Se giochi una seconda carta su questo Nodo nello stesso turno essa vale +1 per la maggioranza.', 'Il maestrale spinge sempre due volte.'),
  cat('C18', 'Spirale di Quarzo', 'Vento', 2, 'swapWithOwn1', 'Puoi scambiare questa carta con un tuo Catalizzatore valore 1 su un altro Nodo.', 'Una spirale di quarzo gira nell\'aria.'),
  cat('C19', 'Ali di Ottone', 'Vento', 2, 'none', 'Nessun effetto.', 'Ali di ottone che non si stancano mai.'),
  cat('C20', 'Oracolo del Cielo', 'Vento', 2, 'peek2', 'Guarda le prime 2 carte del mazzo e rimettile in qualsiasi ordine.', 'Legge il cielo prima di chiunque altro.'),
  cat('C21', 'Ciclone Imbrigliato', 'Vento', 3, 'opponentDraws', 'Dopo averla incanalata un avversario pesca 1 carta.', 'Tenuto a bada, ma sempre pronto a tornare.'),
  cat('C22', 'Seme Litico', 'Terra', 1, 'none', 'Nessun effetto.', 'Un seme di pietra che aspetta la pioggia.'),
  cat('C23', 'Radice di Ferro', 'Terra', 1, 'shielded', 'Questa carta non può essere spostata da Distorsioni avversarie.', 'Affonda profonda, e nessuno la sposta.'),
  cat('C24', 'Argilla Viva', 'Terra', 1, 'bonusIfAcqua', 'Se il Nodo contiene Acqua questa carta vale +1 fino alla fine del turno.', 'Argilla umida, che sa di palude.'),
  cat('C25', 'Colonna Basaltica', 'Terra', 2, 'none', 'Nessun effetto.', 'Alta e dritta come il giorno della costruzione.'),
  cat('C26', 'Geode Senziente', 'Terra', 2, 'protectOther', 'Quando viene incanalata puoi proteggere 1 altro tuo Catalizzatore su questo Nodo fino al tuo prossimo turno.', 'Ha un cuore di cristallo nella roccia.'),
  cat('C27', 'Martello Tellurico', 'Terra', 2, 'reduceOpp', 'Puoi ridurre di 1 il valore di un Catalizzatore avversario su questo Nodo fino alla stabilizzazione.', 'Un colpo sordo, e la pietra si ricorda.'),
  cat('C28', 'Titano Dormiente', 'Terra', 3, 'skipDraw', 'Dopo averla incanalata salta la tua prossima azione di pesca in questo turno.', 'Dorme da secoli, e il suo sonno pesa.'),
];

const dis = (id, name, kind, effect, text, flavour) =>
  ({ id, name, type: 'distortion', element: null, kind, power: 0, effect, text, flavour });

export const DISTORTIONS = [
  dis('D01', 'Sovraccarico Eterico', 'Interferenza', 'boostNode', 'Scegli un Nodo: il prossimo Catalizzatore incanalato su quel Nodo in questo turno vale +1.', 'Troppa energia in un punto solo.'),
  dis('D02', 'Frattura di Runa', 'Interferenza', 'reduceCatalyst', 'Riduci di 1 il valore di un Catalizzatore su un Nodo fino alla stabilizzazione.', 'Una crepa sottile dove la runa cede.'),
  dis('D03', 'Rimbalzo Arcano', 'Movimento', 'moveOwn12', 'Sposta un tuo Catalizzatore valore 1 o 2 da un Nodo a un altro Nodo non stabilizzato.', 'Rimbalza da un punto all\'altro senza fermarsi.'),
  dis('D04', 'Velo di Stasi', 'Difesa', 'shieldOwn', 'Scegli un tuo Catalizzatore: non può essere spostato o ridotto fino al tuo prossimo turno.', 'Un silenzio che ferma ogni movimento.'),
  dis('D05', 'Scambio di Polarità', 'Movimento', 'swapSameValue', 'Scambia due Catalizzatori dello stesso valore su due Nodi diversi.', 'Due cariche si scambiano di posto.'),
  dis('D06', 'Eco Preveggente', 'Controllo', 'peek3DrawOne', 'Guarda le prime 3 carte del mazzo; pescane 1 e rimetti le altre in fondo in qualsiasi ordine.', 'Vede il futuro per un istante breve.'),
  dis('D07', 'Scarica di Dispersione', 'Interferenza', 'dischargeNode', 'Scegli un Nodo: ogni giocatore con almeno 2 Catalizzatori su quel Nodo scarta 1 carta a sua scelta da quel Nodo.', 'Un\'onda che disperde ogni cosa vicina.'),
  dis('D08', 'Ricalibrazione', 'Controllo', 'changeElement', 'Scegli un tuo Catalizzatore: cambia il suo elemento fino alla stabilizzazione mantenendo lo stesso valore.', 'La forma cambia, il valore resta.'),
  dis('D09', 'Ancoraggio Comune', 'Difesa', 'lockNode', 'Fino al tuo prossimo turno nessun giocatore può stabilizzare il Nodo scelto.', 'Un\'ancora che tiene il Nodo fermo.'),
  dis('D10', 'Impulso Gemello', 'Accelerazione', 'freeChannel1', 'Dopo questa carta puoi incanalare immediatamente un Catalizzatore valore 1 come azione gratuita.', 'Un battito doppio, e la scintilla riparte.'),
  dis('D11', 'Archivio Sommerso', 'Recupero', 'recoverCatalyst', 'Riprendi in mano 1 Catalizzatore dalla pila degli scarti, poi scarta 1 carta.', 'Archivi dimenticati che tornano alla luce.'),
  dis('D12', 'Disallineamento Gentile', 'Controllo', 'opponentNoDrawFirst', 'Scegli un avversario: nel suo prossimo turno la prima azione non può essere pescare.', 'Un passo storto, e il ritmo si spezza.'),
];
