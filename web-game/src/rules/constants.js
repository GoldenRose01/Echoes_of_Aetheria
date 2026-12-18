// Costanti di regola. Un solo posto per i numeri: il motore e il bot le importano da qui.

export const HAND_START = 4;
export const HAND_LIMIT = 7;
export const ACTIONS_PER_TURN = 2;
export const WIN_NODES_TWO_PLAYERS = 3;
export const WIN_NODES_TWO_PLAYERS_QUICK = 2;
export const WIN_NODES_MULTI = 2;
export const MAX_TURNS = 300; // limite di sicurezza contro lo stallo

export const BOT_STEP_MS = 650;
// Quanto rumore il bot aggiunge alla scelta: più basso = più forte.
export const BOT_NOISE = { easy: 0.6, normal: 0.25, hard: 0 };
