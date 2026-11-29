/* KosmAI — motore degli universi vivi. Gira nel browser (e in Node per la verifica), senza LLM e senza rete.
 * Modello semplificato delle 4 regole confermate dagli esperimenti di cultural-ratchet:
 *  1 eredità: osservazioni e teoria passano alla generazione dopo (Prova B, erede 20/24 contro placebo 0/24);
 *  2 ambiente a turno: tutto l'universo vede ambienti diversi uno dopo l'altro (cambio.py, 27/40 contro 14/40);
 *  3 tempo libero: la sopravvivenza si mangia le azioni di ogni vita (tempo_libero.py, 13/40 contro 5/40);
 *  4 scambio adattato: una teoria straniera aiuta se la si adatta, di più fra leggi della stessa forma
 *    (lontane.py, A 8/8, C 7/8, D 4/8, nessuna 2/8; adottata così com'è non serve: universi.py, 0 adottate).
 * Ogni universo ha una legge nascosta v(r) = 1 + ((a·r + b) mod m) sui 7 elementi; la "forma" è il ciclo m. */
(function (radice) {
  'use strict';
  const N_EL = 7, AGENTI = 4, AZIONI = 6, FEDELTA = 0.9, P_VEDI = 0.2, OGNI = 10, FERMO = 5, PENSIERI = 5;
  const AMBIENTI = [[0, 1, 2], [3, 4, 5], [0, 3, 6], [1, 4, 6]];
  const UNIVERSI = [
    { id: 'nostro', nome: 'Il nostro universo', legge: { c: 0, a: 3, b: 0, m: 5 } },
    { id: 'vicino', nome: 'Universo vicino', legge: { c: 0, a: 2, b: 1, m: 5 } },
    { id: 'specchio', nome: 'Universo specchio', legge: { c: 0, a: 4, b: 2, m: 5 } },
    { id: 'tre', nome: 'Universo a tre tempi', legge: { c: 0, a: 1, b: 0, m: 3 } },
    { id: 'sette', nome: 'Universo a sette tempi', legge: { c: 0, a: 3, b: 1, m: 7 } },
  ];
  const REGOLE = { eredita: true, rotazione: true, sopravvivenza: 0.3, scambio: true, adatta: true };

  function rng(seme) {           // mulberry32: stesso seme, stessa storia
    let s = seme >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const val = (L, r) => 1 + (((L.c || 0) * r * r + L.a * r + L.b) % L.m);
  const intero = (R, n) => Math.floor(R() * n);
  const caso = (R) => { const m = 2 + intero(R, 11); return { c: intero(R, m), a: 1 + intero(R, m - 1), b: intero(R, m), m }; };
  function muta(R, T) {
    const t = { c: T.c, a: T.a, b: T.b, m: T.m }, k = intero(R, 4);
    if (k === 0) t.m = Math.max(2, Math.min(12, t.m + (R() < 0.5 ? -1 : 1)));
    else if (k === 1) t.a = 1 + intero(R, t.m - 1); else if (k === 2) t.b = intero(R, t.m); else t.c = intero(R, t.m);
    t.a = 1 + ((t.a - 1) % (t.m - 1)); t.b %= t.m; t.c %= t.m;
    return t;
  }
  const accordo = (T, oss) => { let n = 0; if (T) for (let r = 0; r < N_EL; r++) if (oss[r] && val(T, r) === oss[r]) n++; return n; };
  const capiti = (T, L) => { const c = []; for (let r = 0; r < N_EL; r++) c.push(!!T && val(T, r) === val(L, r)); return c; };

  function vita(R, U, eredita, amb, regole) {     // un agente: esperimenti e teorie con il tempo che resta
    const oss = eredita.oss.slice(); let T = eredita.T, fit = accordo(T, oss);
    const libere = Math.round(AZIONI * (1 - regole.sopravvivenza));
    for (let i = 0; i < libere; i++) {
      if (R() < 0.5) { const r = amb[intero(R, amb.length)]; if (R() < P_VEDI) oss[r] = val(U.legge, r); fit = accordo(T, oss); }
      else for (let k = 0; k < PENSIERI; k++) {      // pensare costa poco: più teorie per azione
        const c = T && R() < 0.7 ? muta(R, T) : caso(R), f = accordo(c, oss);
        if (f > fit || (f === fit && R() < 0.3)) { T = c; fit = f; }
      }
    }
    return { oss, T, fit };
  }

  function nuovaCiviltà() { return { oss: new Array(N_EL).fill(0), T: null, legge: false, prima: null, fermo: 0, sapere: 0 }; }

  function crea(seme, regole, universi) {
    const R = rng(seme), us = (universi || UNIVERSI).map((u, i) => ({ ...u, civ: [], k: i % AMBIENTI.length }));
    us.forEach((u) => { for (let j = 0; j < 6; j++) u.civ.push(nuovaCiviltà()); });
    return { R, gen: 0, regole: { ...REGOLE, ...regole }, universi: us, bagliori: [] };
  }

  function passo(S) {          // una generazione per tutti i pianeti di tutte le galassie
    const { R, regole } = S;
    S.bagliori = [];
    for (const U of S.universi) {
      const amb = AMBIENTI[(U.k + (regole.rotazione ? Math.floor(S.gen / OGNI) : 0)) % AMBIENTI.length];
      for (const c of U.civ) {
        const base = regole.eredita ? c : nuovaCiviltà();
        const vite = []; for (let i = 0; i < AGENTI; i++) vite.push(vita(R, U, base, amb, regole));
        const oss = new Array(N_EL).fill(0);
        for (const v of vite) for (let r = 0; r < N_EL; r++) if (v.oss[r] && R() < FEDELTA) oss[r] = v.oss[r];
        const migliore = vite.reduce((x, y) => (accordo(y.T, oss) > accordo(x.T, oss) ? y : x));
        c.oss = oss; c.T = migliore.T;
      }
    }
    if (regole.scambio && (S.gen + 1) % OGNI === 0) scambia(S);
    for (const U of S.universi) for (const c of U.civ) {
      c.legge = capiti(c.T, U.legge).every(Boolean);
      if (c.legge && c.prima === null) c.prima = S.gen;
      const sapere = c.oss.filter(Boolean).length + accordo(c.T, c.oss);
      c.fermo = sapere > c.sapere || c.legge ? 0 : c.fermo + 1; c.sapere = sapere;
    }
    S.gen++;
    return S;
  }

  function scambia(S) {        // bagliori: ogni pianeta riceve la teoria migliore di un pianeta di un'altra galassia
    const { R, regole, universi } = S;
    universi.forEach((U, i) => U.civ.forEach((c, j) => {
      let h = intero(R, universi.length - 1); if (h >= i) h++;
      const V = universi[h], d = V.civ[intero(R, V.civ.length)];
      if (!d.T) return;
      let candidati = [d.T];
      if (regole.adatta) {     // adattare: tenere la forma (il ciclo m) e cercare i numeri che reggono sui propri dati
        candidati = [d.T];
        for (let n = 0; n < 16; n++) {
          const m = n < 12 ? d.T.m : Math.max(2, Math.min(12, d.T.m + (R() < 0.5 ? -1 : 1)));   // una forma vicina si esplora poco
          candidati.push({ c: d.T.c % m, a: 1 + intero(R, m - 1), b: intero(R, m), m });
        }
      }
      const prima = accordo(c.T, c.oss); let meglio = null, f = prima;
      for (const t of candidati) { const g = accordo(t, c.oss); if (g > f) { f = g; meglio = t; } }
      if (meglio) c.T = meglio;
      S.bagliori.push({ da: h, a: i, pianeta: j, preso: !!meglio, stessaForma: d.T.m === U.legge.m });
    }));
  }

  function stato(S) {          // quello che il sito disegna: ogni pixel viene da qui
    return S.universi.map((U) => ({
      id: U.id, nome: U.nome, forma: U.legge.m,
      pianeti: U.civ.map((c) => ({ capiti: capiti(c.T, U.legge), osservati: c.oss.filter(Boolean).length,
        legge: c.legge, fermo: !c.legge && c.fermo >= FERMO, prima: c.prima })),
    }));
  }

  function conta(seme, regole, gen) {     // quante civiltà trovano la legge in `gen` generazioni, e i bagliori presi
    const S = crea(seme, regole), b = { stessa: [0, 0], diversa: [0, 0] };
    for (let g = 0; g < gen; g++) {
      passo(S);
      for (const x of S.bagliori) { const k = x.stessaForma ? b.stessa : b.diversa; k[0] += x.preso; k[1]++; }
    }
    return { leggi: S.universi.map((U) => U.civ.filter((c) => c.legge).length), bagliori: b };
  }

  function prova(regole, semi, gen) {     // somma su più semi: il confronto che il sito fa girare a richiesta
    const t = { leggi: 0, pianeti: 0, stessa: [0, 0], diversa: [0, 0] };
    for (const s of semi) {
      const r = conta(s, regole, gen);
      r.leggi.forEach((n) => { t.leggi += n; t.pianeti += 6; });
      for (const k of ['stessa', 'diversa']) { t[k][0] += r.bagliori[k][0]; t[k][1] += r.bagliori[k][1]; }
    }
    return t;
  }

  radice.KosmaiVivo = { crea, passo, stato, conta, prova, UNIVERSI, REGOLE, N_EL, OGNI };
  if (typeof module !== 'undefined') module.exports = radice.KosmaiVivo;
})(typeof window !== 'undefined' ? window : globalThis);
