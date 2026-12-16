// Controle no celular, em três jeitos: 1 direcional com botões, 2 deslizar com um dedo, 3 tocar no lugar.
(function () {
  var $ = function (i) { return document.getElementById(i); }, app = $('app'), par = new URLSearchParams(location.search), EL = window.ELENCO;
  var mem = function (k, v) { try { if (v === undefined) return localStorage.getItem('pz_' + k); localStorage.setItem('pz_' + k, v); } catch (e) { } return null; };
  var vibra = function (p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { } }, esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var boneco = mem('boneco') || 'bigode', ctl = +mem('ctl') || 1, cod = (par.get('sala') || '').toUpperCase(), st = { a: 0, v: 0, s: 0, dn: 0 }, v = {}, msgN = 0, tmsg = 0, dentro = false, solta = null;
  if (!EL.some(function (e) { return e[0] === boneco; })) boneco = 'bigode';
  var C = window.Rede.Celular({ view: function (x) { v = x; mostra(); }, rede: function (t) { aviso(t, 'ruim', !t); }, fora: function (m) { dentro = false; escolha(m); } });
  window.__cel = C;

  function escolha(erro) {
    app.innerHTML = '<form class="esc" id="f"><h1>Escolha seu boneco</h1><div' + (cod.length === 4 && !erro ? ' hidden' : '') + '><label for="cod">Código que aparece na TV</label><input id="cod" maxlength="4" autocomplete="off" autocapitalize="characters" value="' + esc(cod) + '"></div><p class="erro" role="alert" id="er">' + esc(erro || '') + '</p><div class="bon">' +
      EL.map(function (e, i) { return '<button type="button" data-b="' + e[0] + '" aria-pressed="' + (e[0] === boneco) + '"><i style="background-position:-' + i * 72 + 'px 0"></i>' + e[1].replace(' Carmela', '') + '</button>'; }).join('') + '</div><button class="vai">Jogar</button></form>';
    app.querySelector('.bon').onclick = function (e) { var b = e.target.closest('[data-b]'); if (!b) return; boneco = b.dataset.b; mem('boneco', boneco); [].forEach.call(app.querySelectorAll('[data-b]'), function (x) { x.setAttribute('aria-pressed', x === b); }); };
    $('f').onsubmit = function (e) {
      e.preventDefault(); cod = $('cod').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (cod.length !== 4) { $('er').textContent = 'Digite o código de 4 letras que aparece na TV.'; return; }
      var b = app.querySelector('.vai'); b.disabled = true; b.textContent = 'Entrando…'; $('er').textContent = ''; trava();
      C.entra(cod, boneco).then(function () { dentro = true; try { history.replaceState(null, '', '?sala=' + cod + (par.has('aba') ? '&aba=1' : '')); } catch (x) { } C.poe({ a: 0, v: 0, s: 0, d: [0, ''], x: 0, y: 0, u: 0, c: ctl }); st = { a: 0, v: 0, s: 0, dn: 0 }; controle(); }, function (x) { escolha(x.message); });
    };
  }
  function trava() { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(function () { }); } catch (e) { } }
  document.addEventListener('visibilitychange', function () { if (dentro && document.visibilityState === 'visible') trava(); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('touchmove', function (e) { if (dentro) e.preventDefault(); }, { passive: false });

  function controle() {
    app.innerHTML = '<div class="jogo"><div class="abas" role="group" aria-label="Tipo de controle">' + ['Direcional', 'Deslizar', 'Toque'].map(function (n, i) { return '<button data-c="' + (i + 1) + '">' + (i + 1) + '. ' + n + '</button>'; }).join('') + '</div><div class="linha"><div id="peds"></div><button id="prova"></button><button id="sair">Menu</button></div><div id="av" role="status"></div><div id="area"></div></div>';
    app.querySelector('.abas').onclick = function (e) { var b = e.target.closest('[data-c]'); if (b) { ctl = +b.dataset.c; mem('ctl', ctl); C.poe({ c: ctl, x: 0, y: 0, u: 0 }); monta(); } };
    $('prova').onclick = function () { C.poe({ v: ++st.v }); vibra(15); };
    var ts = null; $('sair').onclick = function () { var b = this; if (ts) { clearTimeout(ts); ts = null; C.poe({ s: ++st.s }); b.textContent = 'Saindo…'; return; } b.innerHTML = 'Sair<br>mesmo?'; ts = setTimeout(function () { ts = null; b.textContent = 'Menu'; }, 2500); }; monta();
  }
  function pega() { C.poe({ a: ++st.a }); vibra(18); }
  function usa(on) { if (!!st.u === on) return; st.u = on; C.poe({ u: on ? 1 : 0 }); if (on) vibra(12); }
  function anda(x, y) { C.poe({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 }); }

  function monta() {
    [].forEach.call(app.querySelectorAll('[data-c]'), function (b) { b.setAttribute('aria-pressed', +b.dataset.c === ctl); }); st.u = false;
    var velha = $('area'), A = velha.cloneNode(false); velha.parentNode.replaceChild(A, velha); ult = {}; [0, direcional, deslizar, toque][ctl](A); mostra();
  }
  function ponto(A, e) { var r = A.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  // 1. o direcional nasce onde o dedão encosta; dois botões do outro lado
  function direcional(A) {
    A.innerHTML = '<div class="base"><div class="pino"></div></div><button class="bt usa" id="usa"><span></span></button><button class="bt peg" id="peg"><span></span></button>';
    var base = A.querySelector('.base'), pino = A.querySelector('.pino'), id = null, o = null, M = 56;
    function casa() { var r = A.getBoundingClientRect(); base.style.left = Math.min(110, r.width * .28) + 'px'; base.style.top = (r.height - Math.min(124, r.height * .5)) + 'px'; pino.style.transform = ''; } casa(); requestAnimationFrame(casa);
    A.onpointerdown = function (e) { if (id !== null || e.target.closest('.bt')) return; var p = ponto(A, e); if (p[0] > A.clientWidth * .62) return; id = e.pointerId; try { A.setPointerCapture(id); } catch (x) { } o = p; base.style.left = p[0] + 'px'; base.style.top = p[1] + 'px'; e.preventDefault(); };
    A.onpointermove = function (e) { if (e.pointerId !== id) return; var p = ponto(A, e), dx = p[0] - o[0], dy = p[1] - o[1], d = Math.hypot(dx, dy); if (d > M * 1.5) { o[0] += dx * (1 - M * 1.5 / d); o[1] += dy * (1 - M * 1.5 / d); base.style.left = o[0] + 'px'; base.style.top = o[1] + 'px'; } var k = d > M ? M / d : 1; pino.style.transform = 'translate(' + dx * k + 'px,' + dy * k + 'px)'; manche(dx, dy, d, 9, M); };
    A.onpointerup = A.onpointercancel = function (e) { if (e.pointerId !== id) return; id = null; anda(0, 0); casa(); };
    botao($('peg'), pega); botao($('usa'), function () { usa(true); }, function () { usa(false); }); addEventListener('resize', function () { if (id === null && base.isConnected) casa(); });
  }
  function manche(dx, dy, d, morta, max) { if (d < morta) return anda(0, 0); var f = Math.min(1, .35 + .65 * (d - morta) / (max - morta)); anda(dx / d * f, dy / d * f); }
  function botao(b, on, off) { var i = null; b.onpointerdown = function (e) { if (i !== null) return; i = e.pointerId; try { b.setPointerCapture(i); } catch (x) { } b.classList.add('ap'); on(); e.preventDefault(); e.stopPropagation(); }; b.onpointerup = b.onpointercancel = function (e) { if (e.pointerId !== i) return; i = null; b.classList.remove('ap'); if (off) off(); }; b.onkeydown = function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { on(); if (off) setTimeout(off, 1400); } }; }

  // 2. a tela toda é o controle: arrastar anda, toque rápido pega, segurar parado usa
  function deslizar(A) {
    A.innerHTML = '<div class="dica"><b id="dt"></b><p id="ds"></p></div><div class="dedo" hidden><div class="seta" hidden></div></div>';
    var dedo = A.querySelector('.dedo'), seta = A.querySelector('.seta'), id = null, o, t0, andou, tm = null, M = 52;
    A.onpointerdown = function (e) {
      e.preventDefault(); if (id !== null) { pega(); return; }   // segundo dedo: pega sem parar de andar
      id = e.pointerId; try { A.setPointerCapture(id); } catch (x) { } o = ponto(A, e); t0 = Date.now(); andou = false; dedo.hidden = false; seta.hidden = true; dedo.className = 'dedo'; dedo.style.left = o[0] + 'px'; dedo.style.top = o[1] + 'px'; clearTimeout(tm); tm = setTimeout(function () { if (id !== null && !andou) { usa(true); dedo.className = 'dedo usa'; } }, 280);
    };
    A.onpointermove = function (e) {
      if (e.pointerId !== id) return; var p = ponto(A, e), dx = p[0] - o[0], dy = p[1] - o[1], d = Math.hypot(dx, dy); if (!andou && d < (st.u ? 34 : 13)) return; if (!andou) { andou = true; clearTimeout(tm); usa(false); dedo.className = 'dedo'; seta.hidden = false; }
      if (d > M) { o[0] += dx * (1 - M / d); o[1] += dy * (1 - M / d); dedo.style.left = o[0] + 'px'; dedo.style.top = o[1] + 'px'; } seta.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad) translateX(' + Math.min(44, d) + 'px)'; manche(dx, dy, d, 7, M * .8);
    };
    A.onpointerup = A.onpointercancel = function (e) { if (e.pointerId !== id) return; id = null; clearTimeout(tm); dedo.hidden = true; anda(0, 0); if (st.u) usa(false); else if (!andou && e.type === 'pointerup' && Date.now() - t0 < 400) pega(); };
  }

  // 3. cada lugar da cozinha é um botão: o boneco vai sozinho e faz o que dá para fazer
  var ICO = { tel: '<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M4 31q0-13 10-14h12q10 1 10 14v2H4Z" fill="#c92a2a"/><circle cx="20" cy="26" r="6" fill="#fff"/><path d="M1 13Q2 4 9 4h22q7 0 8 9l-9 1v-4H10v4Z" fill="#e03131"/></svg>', forno: '<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M3 34V18a17 15 0 0 1 34 0v16Z" fill="#b34a33"/><path d="M10 34V21a10 9 0 0 1 20 0v13Z" fill="#2e120e"/><path class="fg" d="M13 34q-1-8 5-12 1 4 3 5 1-3 3-5 5 6 3 12Z" fill="#ff8a1f"/></svg>', lixo: '<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M9 11h22l-2 23H11Z" fill="#6f7d99"/><path d="M6 6h28v5H6ZM16 2h8v4h-8Z" fill="#4a5674"/></svg>', ok: '<svg viewBox="0 0 40 36" aria-hidden="true"><rect x="3" y="5" width="34" height="27" rx="8" fill="#2fb866"/><path d="M12 18l6 6 11-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>', moeda: '<svg viewBox="0 0 40 36" aria-hidden="true"><circle cx="20" cy="18" r="16" fill="#e8a800"/><circle cx="20" cy="17" r="11" fill="#ffe066"/></svg>' };
  var IT = ['bola', 'massa', 'molho', 'queijo', 'calabresa', 'manjericao', 'assada', 'queimada', 'caixa', 'ing_molho', 'ing_queijo', 'ing_calabresa', 'ing_manjericao'];
  function ic(n) { var i = IT.indexOf(n); return '<i style="background-position:-' + (i % 5) * 60 + 'px -' + Math.floor(i / 5) * 44 + 'px"></i>'; }
  var LUG = [['massa', 4, ic('bola') + 'Massa'], ['molho', 4, ic('ing_molho') + 'Molho'], ['queijo', 4, ic('ing_queijo') + 'Queijo'], ['calabresa', 4, ic('ing_calabresa') + 'Calabresa'], ['manjericao', 4, ic('ing_manjericao') + 'Manjericão'], ['mesa1', 5, ''], ['mesa2', 5, ''], ['mesa3', 5, ''], ['mesa4', 5, ''], ['forno1', 10, ''], ['forno2', 10, ''], ['telefone', 5, ICO.tel + 'Telefone'], ['caixas', 5, ic('caixa') + 'Caixas'], ['entrega', 5, ICO.ok + 'Entrega'], ['lixeira', 5, ICO.lixo + 'Lixo']];
  function toque(A) { A.innerHTML = '<div class="mapa" id="mapa"></div>'; var vai = function (e) { if (e.type === 'click' && e.detail) return; var b = e.target.closest('[data-l]'); if (!b) return; C.poe({ d: [++st.dn, b.dataset.l] }); vibra(15); }; $('mapa').onpointerdown = $('mapa').onclick = vai; }

  // ---- o que a TV manda de volta
  var ult = {};
  function poe(id, h) { var e = $(id); if (e && ult[id] !== h) { ult[id] = h; e.innerHTML = h; } }
  function aviso(t, k, limpa) { var a = $('av'); if (!a) return; if (limpa && a.className !== 'ruim') return; a.textContent = t; a.className = k || ''; tmsg = Date.now(); }
  function mostra() {
    if (!dentro || !$('area') || !v.d) return;
    poe('peds', (v.pd || []).map(function (q) { return q[1] ? '<div>Nº ' + q[0] + '<b>' + q[1].charAt(0).toUpperCase() + q[1].slice(1) + '</b></div>' : '<div class="toca">Nº ' + q[0] + '<b>Atenda!</b></div>'; }).join('') || '<p>Nenhum pedido ainda</p>');
    poe('prova', v.pv ? 'Parar<br>a prova' : 'Prova das<br>moedas');
    if (v.g && v.g[0] !== msgN) { msgN = v.g[0]; aviso(v.g[1], v.g[2]); if (v.g[2] === 'bom') vibra([30, 40, 60]); else if (v.g[2] === 'ruim') vibra(90); } else if (Date.now() - tmsg > 2800) aviso(v.pv ? 'Moeda ' + (v.pv[0] + 1) + ' de 8' : v.m ? 'Na mão: ' + v.m : '');
    if (ctl === 1) { var p = $('peg'), u = $('usa'); p.firstChild.textContent = v.d[0] || 'Pegar'; u.firstChild.textContent = v.d[1] ? 'Segure: abrir massa' : 'Usar'; p.classList.toggle('nada', !v.d[0]); u.classList.toggle('nada', !v.d[1]); }
    if (ctl === 2) { poe('dt', v.pv ? 'Arraste para andar' : v.d[1] ? 'Segure: ' + v.d[1].toLowerCase() : v.d[0] ? 'Toque: ' + v.d[0].toLowerCase() : 'Arraste para andar'); poe('ds', v.pv ? '' : v.d[1] ? 'Toque rápido: ' + v.d[0].toLowerCase() : 'Toque rápido pega e põe. Segurar parado abre a massa.'); }
    if (ctl === 3) {
      var h = v.pv ? '<button data-l="moeda" style="grid-column:span 20">' + ICO.moeda + 'Ir até a moeda ' + (v.pv[0] + 1) + '</button>' : LUG.map(function (l) {
        var t = l[2], k = v.r === l[0] ? 'indo' : '', m = /^mesa(\d)/.exec(l[0]), f = /^forno(\d)/.exec(l[0]);
        if (m) { var z = v.ms[m[1] - 1]; t = (z ? ic(z === 'massa' ? 'bola' : z === 'pizza' ? 'massa' : 'ing_' + z.replace('ã', 'a')) : '') + (z ? z.charAt(0).toUpperCase() + z.slice(1) : 'Mesa ' + m[1]); }
        if (f) { var s = v.f[f[1] - 1]; t = ICO.forno + ['Forno ' + f[1], 'Assando…', 'Pronta!', 'Queimou'][s]; if (!s) t = t.replace('class="fg"', 'visibility="hidden"'); if (s === 2) k += ' pulsa'; if (s === 3) k += ' mal'; }
        if (l[0] === 'telefone' && v.tl) k += ' pulsa'; return '<button data-l="' + l[0] + '" class="' + k + '" style="grid-column:span ' + l[1] + '">' + t + '</button>';
      }).join(''); poe('mapa', h);
    }
  }
  setInterval(mostra, 700);
  escolha('');
})();
