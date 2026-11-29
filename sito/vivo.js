/* KosmAI — universi vivi: una schermata, una decisione (quali regole tenere accese). Ogni pixel viene da stato(). */
(function () {
  'use strict';
  const K = window.KosmaiVivo, tela = document.getElementById('tela'), cx = tela.getContext('2d');
  const $ = (id) => document.getElementById(id), GEN_MAX = 100, PASSO = 300;
  const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TINTA = { 5: [150, 140, 255], 3: [80, 210, 200], 7: [255, 130, 170] };
  const FRASI = {           // la risposta a portata di mano, quando una regola si spegne o si riaccende
    eredita: ['Con l\'eredità ogni generazione parte da ciò che sapeva la precedente.', 'Senza eredità ogni generazione riparte da zero.'],
    rotazione: ['Ogni 10 generazioni tutto l\'universo vive in un ambiente nuovo e mette alla prova le teorie.', 'Ambiente fisso: ogni universo vede sempre gli stessi elementi.'],
    tempo: ['Il 70% di ogni vita è libero per esperimenti e teorie.', 'La sopravvivenza si mangia il 90% di ogni vita.'],
    scambio: ['Ogni 10 generazioni arrivano teorie da altre galassie: si adattano, e servono tra leggi della stessa forma.', 'Ogni universo è solo: nessun bagliore tra le galassie.'],
  };
  const R = { eredita: true, rotazione: true, tempo: true, scambio: true };
  const regole = () => ({ eredita: R.eredita, rotazione: R.rotazione, sopravvivenza: R.tempo ? 0.3 : 0.9, scambio: R.scambio });
  const h = new URLSearchParams(location.hash.slice(1));      // un universo condiviso: stesso seme, stesse regole
  if (/^[01]{4}$/.test(h.get('r') || '')) ['eredita', 'rotazione', 'tempo', 'scambio'].forEach((x, i) => { R[x] = h.get('r')[i] === '1'; });
  let W, H, k, POS, S, viste, seme = +h.get('s') || Date.now() % 100000, ultimo = 0, play = true, voli = [], stelle = [];

  function misura() {
    const d = devicePixelRatio || 1;
    W = tela.clientWidth; H = tela.clientHeight;
    tela.width = W * d; tela.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    const largo = W > H * 1.1, my = H * 0.5;      // al centro il nostro universo, gli altri ai quattro angoli
    POS = largo ? [[.5, .5], [.2, .3], [.8, .3], [.2, .72], [.8, .72]] : [[.5, .5], [.27, .3], [.73, .3], [.27, .7], [.73, .7]];
    POS = POS.map(([x, y]) => [x * W, my + (y - 0.5) * H * 0.82]);
    k = largo ? Math.min(W / 1200, H / 760) : Math.min(W / 700, H / 1200);
    let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    stelle = Array.from({ length: 260 }, () => [r() * W, r() * H, r() * 1.3 + 0.2, r() * 0.6 + 0.2]);
  }

  function nuovo() { S = K.crea(seme, regole()); S.seed = seme; viste = K.stato(S); voli = []; conta(); }

  function avanza(t) {
    K.passo(S); viste = K.stato(S);
    for (const b of S.bagliori) voli.push({ ...b, t: t + Math.random() * 400 });
    conta();
    if (S.gen >= GEN_MAX) { seme++; nuovo(); }
  }

  function posPianeta(gi, j, t) {
    const [x, y] = POS[gi], a = j / 6 * Math.PI * 2 + (QUIETO ? 0 : t / 9000 * (gi % 2 ? -1 : 1));
    return [x + Math.cos(a) * 120 * k, y + Math.sin(a) * 72 * k];
  }

  function galassia(g, gi, t) {
    const [x, y] = POS[gi], [r, v, b] = TINTA[g.forma];
    const gr = cx.createRadialGradient(x, y, 0, x, y, 150 * k);
    gr.addColorStop(0, `rgba(${r},${v},${b},.45)`); gr.addColorStop(0.35, `rgba(${r},${v},${b},.12)`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = gr; cx.beginPath(); cx.ellipse(x, y, 160 * k, 100 * k, 0, 0, Math.PI * 2); cx.fill();
    cx.save(); cx.translate(x, y); cx.rotate(QUIETO ? 0 : t / 20000);
    for (let i = 0; i < 90; i++) {
      const d = (8 + i * 0.9) * k, a = (i % 2 ? Math.PI : 0) + d / (24 * k);
      cx.fillStyle = `rgba(${r},${v},${b},${0.5 - i / 220})`; cx.fillRect(Math.cos(a) * d * 1.3, Math.sin(a) * d * 0.8, 1.6, 1.6);
    }
    cx.restore();
    const l = g.pianeti.filter((p) => p.legge).length;
    cx.textAlign = 'center'; cx.fillStyle = l ? '#f2c14e' : '#9aa0b8'; cx.font = `600 ${Math.max(12, 15 * k)}px system-ui, sans-serif`;
    cx.fillText(`${l}/6`, x, y + 4 * k + 5);
  }

  function pianeta(p, x, y) {
    const Rp = Math.max(7, 13 * k), at = Rp + (3 + p.osservati * 1.6) * k;
    if (p.osservati) {
      const ga = cx.createRadialGradient(x, y, Rp * 0.8, x, y, at);
      ga.addColorStop(0, 'rgba(90,160,255,.45)'); ga.addColorStop(1, 'rgba(90,160,255,0)');
      cx.fillStyle = ga; cx.beginPath(); cx.arc(x, y, at, 0, Math.PI * 2); cx.fill();
    }
    p.capiti.forEach((ok, r) => {
      const a0 = -Math.PI / 2 + r / 7 * Math.PI * 2;
      cx.fillStyle = p.fermo ? (ok ? '#6c6c7c' : '#3a3a48') : (ok ? '#3ecf8e' : '#2a2140');
      cx.beginPath(); cx.moveTo(x, y); cx.arc(x, y, Rp, a0, a0 + Math.PI * 2 / 7 - 0.06); cx.closePath(); cx.fill();
    });
    if (p.legge) {
      cx.fillStyle = 'rgba(242,193,78,.18)'; cx.beginPath(); cx.arc(x, y, Rp + 11 * k, 0, Math.PI * 2); cx.fill();
      cx.strokeStyle = '#f2c14e'; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(x, y, Rp + 4, 0, Math.PI * 2); cx.stroke();
    }
  }

  function bagliori(t) {
    const DUR = 1300;
    voli = voli.filter((v) => t - v.t < DUR);
    for (const v of voli) {
      const q = (t - v.t) / DUR; if (q < 0) continue;
      const [x0, y0] = POS[v.da], [x1, y1] = posPianeta(v.a, v.pianeta, t), mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - 60 * k;
      const e = q * q * (3 - 2 * q), x = (1 - e) ** 2 * x0 + 2 * (1 - e) * e * mx + e * e * x1, y = (1 - e) ** 2 * y0 + 2 * (1 - e) * e * my + e * e * y1;
      const col = v.preso ? '242,193,78' : '170,190,255', al = (v.preso ? 0.95 : 0.3) * Math.sin(Math.PI * q), rr = (v.preso ? 9 : 5) * Math.max(k, 0.7);
      const g = cx.createRadialGradient(x, y, 0, x, y, rr);
      g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`);
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, rr, 0, Math.PI * 2); cx.fill();
    }
  }

  function disegna(t) {
    cx.fillStyle = '#02030a'; cx.fillRect(0, 0, W, H);
    for (const [x, y, r, a] of stelle) { cx.fillStyle = `rgba(255,255,255,${a})`; cx.fillRect(x, y, r, r); }
    viste.forEach((g, gi) => galassia(g, gi, t));
    viste.forEach((g, gi) => g.pianeti.forEach((p, j) => { const [x, y] = posPianeta(gi, j, t); pianeta(p, x, y); }));
    bagliori(t);
  }

  function conta() {
    const n = viste.reduce((s, g) => s + g.pianeti.filter((p) => p.legge).length, 0);
    $('conta').innerHTML = `generazione ${S.gen} · <b>${n}</b> pianeti su 30 hanno trovato la legge`;
  }

  function ciclo(t) {
    if (play && t - ultimo > PASSO) { ultimo = t; avanza(t); }
    disegna(t); requestAnimationFrame(ciclo);
  }

  document.querySelectorAll('[data-regola]').forEach((b) => b.onclick = () => {
    const r = b.dataset.regola; R[r] = !R[r];
    b.setAttribute('aria-pressed', R[r]);
    $('spiega').textContent = FRASI[r][R[r] ? 0 : 1] + ' Stessi universi, si riparte da zero.';
    nuovo();
  });
  document.querySelectorAll('[data-regola]').forEach((b) => b.setAttribute('aria-pressed', R[b.dataset.regola]));
  function condividi() {
    const r = ['eredita', 'rotazione', 'tempo', 'scambio'].map((x) => (R[x] ? 1 : 0)).join('');
    const url = location.href.split('#')[0] + `#s=${S.seed}&r=${r}`;
    history.replaceState(null, '', url);
    if (navigator.share) navigator.share({ title: 'KosmAI — il mio universo', url }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => { $('spiega').textContent = 'Link copiato: porta con sé le tue regole e lo stesso cosmo.'; }, () => {});
  }
  $('condividi').onclick = condividi;
  document.querySelectorAll('[data-condividi]').forEach((b) => (b.onclick = condividi));
  $('play').onclick = () => { play = !play; $('play').textContent = play ? '❚❚' : '▶'; $('play').ariaLabel = play ? 'Pausa' : 'Riproduci'; };

  const SEMI = Array.from({ length: 20 }, (_, i) => 9000 + i);
  const PROVE = { eredita: { eredita: false }, rotazione: { rotazione: false }, tempo: { sopravvivenza: 0.9 }, scambio: { scambio: false } };
  $('prova').onclick = () => {
    $('prova').disabled = true;
    document.querySelectorAll('td[data-prova]').forEach((td) => (td.textContent = '…'));
    setTimeout(() => {
      const con = K.prova({}, SEMI, 80);
      for (const [r, senza] of Object.entries(PROVE)) {
        const z = K.prova(senza, SEMI, 80);
        document.querySelector(`td[data-prova="${r}"]`).textContent = `${con.leggi} · ${z.leggi} su ${con.pianeti}`;
      }
      $('prova').disabled = false;
    }, 30);
  };

  addEventListener('resize', misura);
  misura(); nuovo(); requestAnimationFrame(ciclo);
})();
