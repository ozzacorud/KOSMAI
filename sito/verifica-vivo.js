/* Verifica del motore degli universi vivi (CI kosmai-verifica): con semi fissi ogni regola accesa deve battere la
 * stessa regola spenta, nella direzione trovata dagli esperimenti veri. Uso: node kosmai/sito/verifica-vivo.js */
'use strict';
const K = require('./motore-vivo.js');
const SEMI = Array.from({ length: 20 }, (_, i) => 5000 + i), GEN = 80;
const p = (r) => K.prova(r, SEMI, GEN);
const tutte = p({}), casi = [
  ['eredità', tutte.leggi, p({ eredita: false }).leggi, 3],
  ['ambiente a turno', tutte.leggi, p({ rotazione: false }).leggi, 1.15],
  ['tempo libero (30% contro 90% alla sopravvivenza)', tutte.leggi, p({ sopravvivenza: 0.9 }).leggi, 1.15],
  ['scambio adattato contro nessuno scambio', tutte.leggi, p({ scambio: false }).leggi, 1.1],
  ['scambio adattato contro teoria presa così com\'è', tutte.leggi, p({ adatta: false }).leggi, 1.1],
  ['bagliori presi: stessa forma contro forma diversa', tutte.stessa[0] / tutte.stessa[1], tutte.diversa[0] / tutte.diversa[1], 1.3],
];
const a = JSON.stringify(K.prova({}, [7], 30)), b = JSON.stringify(K.prova({}, [7], 30));
let ok = a === b;
console.log(`determinismo: ${ok ? 'ok' : 'NO'}`);
for (const [nome, con, senza, x] of casi) {
  const passa = con >= senza * x; ok = ok && passa;
  console.log(`${passa ? 'ok' : 'NO'}  ${nome}: ${+con.toFixed(3)} contro ${+senza.toFixed(3)} (serve almeno ${x}x)`);
}
console.log(`pianeti con la legge, tutte le regole: ${tutte.leggi}/${tutte.pianeti}`);
process.exit(ok ? 0 : 1);
