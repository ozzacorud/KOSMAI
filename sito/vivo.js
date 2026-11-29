/* KosmAI — universi vivi: disegna il motore (motore-vivo.js) generazione dopo generazione. Ogni pixel viene da stato(). */
(function () {
  'use strict';
  const K = window.KosmaiVivo, tela = document.getElementById('tela'), cx = tela.getContext('2d');
  const W = 1200, H = 700, GEN_MAX = 120, FERMO_MOTO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const POS = [[600, 350], [235, 175], [965, 175], [235, 525], [965, 525]];
  const TINTA = { 5: [150, 140, 255], 3: [80, 210, 200], 7: [255, 130, 170] };
  const $ = (id) => document.getElementById(id);
  let S, viste, seme = Date.now() % 100000, ultimo = 0, play = true, voli = [], t0 = performance.now();

  const stelle = (() => { let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: 260 }, () => [r() * W, r() * H, r() * 1.3 + 0.2, r() * 0.6 + 0.2]); })();

  function regole() {
    return { eredita: $('r-eredita').checked, rotazione: $('r-rotazione').checked,
      sopravvivenza: +$('r-sopravvivenza').value / 100, scambio: $('r-scambio').checked, adatta: $('r-adatta').checked };
  }
  function nuovo() { S = K.crea(seme++, regole()); viste = K.stato(S); voli = []; scheda(); }

  function avanza() {
    S.regole = { ...S.regole, ...regole() };
    K.passo(S); viste = K.stato(S);
    const ora = performance.now();
    for (const b of S.bagliori) voli.push({ ...b, t: ora + Math.random() * 400 });
    scheda();
    if (S.gen >= GEN_MAX) nuovo();
  }

  function posPianeta(gi, j, t) {
    const [x, y] = POS[gi], ang = j / 6 * Math.PI * 2 + (FERMO_MOTO ? 0 : t / 9000 * (gi % 2 ? -1 : 1));
    return [x + Math.cos(ang) * 120, y + Math.sin(ang) * 72];
  }

  function galassia(g, gi, t) {
    const [x, y] = POS[gi], [r, v, b] = TINTA[g.forma];
    const gr = cx.createRadialGradient(x, y, 0, x, y, 150);
    gr.addColorStop(0, `rgba(${r},${v},${b},.45)`); gr.addColorStop(0.35, `rgba(${r},${v},${b},.12)`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = gr; cx.beginPath(); cx.ellipse(x, y, 160, 100, 0, 0, Math.PI * 2); cx.fill();
    cx.save(); cx.translate(x, y); cx.rotate(FERMO_MOTO ? 0 : t / 20000);     // due bracci di polvere
    for (let k = 0; k < 90; k++) {
      const braccio = k % 2 ? Math.PI : 0, d = 8 + k * 0.9, a = braccio + d / 24;
      cx.fillStyle = `rgba(${r},${v},${b},${0.5 - k / 220})`;
      cx.fillRect(Math.cos(a) * d * 1.3, Math.sin(a) * d * 0.8, 1.6, 1.6);
    }
    cx.restore();
    cx.textAlign = 'center'; cx.fillStyle = '#e8e6f0'; cx.font = '600 15px system-ui, sans-serif';
    cx.fillText(g.nome, x, y + 112);
    cx.fillStyle = '#9aa0b8'; cx.font = '13px system-ui, sans-serif';
    cx.fillText(`ciclo di ${g.forma} · ${g.pianeti.filter((p) => p.legge).length}/6 con la legge`, x, y + 130);
  }

  function pianeta(p, x, y) {
    const R = 13;
    if (p.osservati) {            // atmosfera = elementi osservati
      const ga = cx.createRadialGradient(x, y, R * 0.8, x, y, R + 3 + p.osservati * 1.6);
      ga.addColorStop(0, 'rgba(90,160,255,.45)'); ga.addColorStop(1, 'rgba(90,160,255,0)');
      cx.fillStyle = ga; cx.beginPath(); cx.arc(x, y, R + 3 + p.osservati * 1.6, 0, Math.PI * 2); cx.fill();
    }
    if (p.legge) { cx.fillStyle = 'rgba(242,193,78,.25)'; cx.beginPath(); cx.arc(x, y, R + 12, 0, Math.PI * 2); cx.fill(); }
    p.capiti.forEach((ok, r) => {   // 7 spicchi = 7 elementi
      const a0 = -Math.PI / 2 + r / 7 * Math.PI * 2, a1 = a0 + Math.PI * 2 / 7;
      cx.fillStyle = p.fermo ? (ok ? '#6c6c7c' : '#3a3a48') : (ok ? '#3ecf8e' : '#2a2140');
      cx.beginPath(); cx.moveTo(x, y); cx.arc(x, y, R, a0, a1); cx.closePath(); cx.fill();
    });
    cx.strokeStyle = '#03040b'; cx.lineWidth = 1;
    for (let r = 0; r < 7; r++) { const a = -Math.PI / 2 + r / 7 * Math.PI * 2; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); cx.stroke(); }
    if (p.legge) { cx.strokeStyle = '#f2c14e'; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(x, y, R + 5, 0, Math.PI * 2); cx.stroke(); }
  }

  function bagliori(t) {             // ogni volo va dal centro della galassia che dà al pianeta che riceve
    const DUR = 1300;
    voli = voli.filter((v) => t - v.t < DUR);
    for (const v of voli) {
      const k = (t - v.t) / DUR; if (k < 0) continue;
      const [x0, y0] = POS[v.da], [x1, y1] = posPianeta(v.a, v.pianeta, t);
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - 60, e = k * k * (3 - 2 * k);
      const x = (1 - e) ** 2 * x0 + 2 * (1 - e) * e * mx + e * e * x1, y = (1 - e) ** 2 * y0 + 2 * (1 - e) * e * my + e * e * y1;
      const col = v.preso ? '242,193,78' : '170,190,255', al = (v.preso ? 0.95 : 0.35) * Math.sin(Math.PI * k);
      const g = cx.createRadialGradient(x, y, 0, x, y, v.preso ? 9 : 5);
      g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`);
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, v.preso ? 9 : 5, 0, Math.PI * 2); cx.fill();
    }
  }

  function disegna(t) {
    cx.fillStyle = '#02030a'; cx.fillRect(0, 0, W, H);
    for (const [x, y, r, a] of stelle) { cx.fillStyle = `rgba(255,255,255,${a})`; cx.fillRect(x, y, r, r); }
    viste.forEach((g, gi) => galassia(g, gi, t));
    viste.forEach((g, gi) => g.pianeti.forEach((p, j) => { const [x, y] = posPianeta(gi, j, t); pianeta(p, x, y); }));
    bagliori(t);
  }

  function scheda() {
    const amb = S.regole.rotazione ? `ambiente ${Math.floor(S.gen / K.OGNI) % 4 + 1} di 4` : 'ambiente fisso';
    $('gen').textContent = `generazione ${S.gen} · ${amb}`;
    $('galassie').innerHTML = viste.map((g) => {
      const l = g.pianeti.filter((p) => p.legge).length, f = g.pianeti.filter((p) => p.fermo).length;
      return `<div><b>${g.nome}</b><span class="tenue">ciclo di ${g.forma}</span><br>${l}/6 con la legge · ${f} fermi</div>`;
    }).join('');
  }

  function ciclo(t) {
    const passo = 1100 / +$('velocita').value;
    if (play && t - ultimo > passo) { ultimo = t; avanza(); }
    disegna(t - t0 + t0);
    requestAnimationFrame(ciclo);
  }

  $('play').onclick = () => { play = !play; $('play').textContent = play ? '❚❚' : '▶'; $('play').ariaLabel = play ? 'Pausa' : 'Riproduci'; };
  $('nuovo').onclick = nuovo;
  $('r-sopravvivenza').oninput = (e) => { $('v-sopravvivenza').textContent = e.target.value + '%'; };

  const SEMI = Array.from({ length: 20 }, (_, i) => 9000 + i);
  const PROVE = {        // con la regola (le altre accese) contro senza
    eredita: [{}, { eredita: false }, 'senza eredità'],
    rotazione: [{}, { rotazione: false }, 'ambiente fisso'],
    sopravvivenza: [{ sopravvivenza: 0.3 }, { sopravvivenza: 0.9 }, '90% alla sopravvivenza', '30% alla sopravvivenza'],
    scambio: [{}, { scambio: false }, 'nessuno scambio', 'scambio adattato', { adatta: false }],
  };
  document.querySelectorAll('[data-prova]').forEach((b) => b.onclick = () => {
    const out = b.nextElementSibling, [con, senza, nomeSenza, nomeCon, terzo] = PROVE[b.dataset.prova];
    b.disabled = true; out.textContent = 'Faccio evolvere 40 cosmi…';
    setTimeout(() => {
      const a = K.prova(con, SEMI, 80), z = K.prova(senza, SEMI, 80);
      let txt = `${nomeCon || 'Con la regola'}: <b>${a.leggi}</b> pianeti su ${a.pianeti} trovano la legge · ${nomeSenza}: <b>${z.leggi}</b>`;
      if (terzo) {
        const c = K.prova(terzo, SEMI, 80), pc = (x) => Math.round(100 * x[0] / Math.max(1, x[1]));
        txt += ` · teoria presa così com'è: <b>${c.leggi}</b>.<br>Bagliori presi: stessa forma ${pc(a.stessa)}%, forma diversa ${pc(a.diversa)}%.`;
      }
      out.innerHTML = txt; b.disabled = false;
    }, 30);
  });

  nuovo();
  requestAnimationFrame(ciclo);
})();
