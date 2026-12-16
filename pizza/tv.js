// Tela da TV: sala, desenho da cozinha, sons e os controles de todos os celulares.
(function () {
  var $ = function (i) { return document.getElementById(i); }, cv = $('jogo'), cx = cv.getContext('2d'), P = window.PIZZA, EL = window.ELENCO, MODOS = { facil: 'Fácil', dificil: 'Difícil' };
  var ITENS = ['bola', 'massa', 'molho', 'queijo', 'calabresa', 'manjericao', 'assada', 'queimada', 'caixa', 'ing_molho', 'ing_queijo', 'ing_calabresa', 'ing_manjericao', 'cebola', 'azeitona', 'ing_cebola', 'ing_azeitona', 'balde', 'balde_cheio'], img = {};
  function foto(n, cb) { if (img[n] && img[n] !== 1) return cb && cb(img[n]); if (img[n] === 1 && !cb) return; img[n] = img[n] || 1; var i = new Image(); i.onload = function () { img[n] = i; cb && cb(i); }; i.src = 'img/' + n + '.webp?v=5'; }
  function tem(n) { return img[n] && img[n] !== 1 ? img[n] : null; }
  ['fornos', 'baixo', 'telefone', 'itens'].forEach(function (n) { foto(n); });

  // ---- som
  var ac = null; function liga() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch (e) { } } liga();
  function nota(f, t, d, v, tipo, ate) { var o = ac.createOscillator(), g = ac.createGain(), z = ac.currentTime + t; o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, z); if (ate) o.frequency.exponentialRampToValueAtTime(ate, z + d); g.gain.setValueAtTime(0, z); g.gain.linearRampToValueAtTime(v, z + .008); g.gain.exponentialRampToValueAtTime(.001, z + d); o.connect(g); g.connect(ac.destination); o.start(z); o.stop(z + d + .02); }
  var SONS = { pega: function () { nota(420, 0, .1, .16, 'triangle', 720); }, poe: function () { nota(300, 0, .11, .18, 'triangle', 190); }, lixo: function () { nota(180, 0, .2, .2, 'triangle', 70); }, forno: function () { nota(120, 0, .35, .2, 'sawtooth', 60); }, pronto: function () { nota(523, 0, .12, .16, 'triangle'); nota(784, .09, .16, .16, 'triangle'); }, forno_ok: function () { [0, .16, .32].forEach(function (t) { nota(1568, t, .22, .14); }); }, erro: function () { nota(220, 0, .16, .16, 'square', 180); nota(165, .16, .26, .16, 'square', 120); }, dinheiro: function () { [784, 988, 1319, 1568].forEach(function (f, i) { nota(f, i * .07, .2, .14, 'triangle'); }); }, tique: function () { nota(880, 0, .07, .12, 'square'); }, gota: function () { nota(900, 0, .07, .16, 'sine', 420); nota(1100, .12, .07, .14, 'sine', 500); }, agua: function () { nota(300, 0, .3, .14, 'sine', 900); nota(500, .12, .25, .1, 'sine', 1200); }, tombo: function () { nota(700, 0, .35, .18, 'sawtooth', 90); nota(90, .33, .16, .3, 'sine', 50); }, apaga: function () { nota(400, 0, .8, .2, 'sawtooth', 40); }, luz: function () { [392, 523, 659, 784].forEach(function (f, i) { nota(f, i * .06, .25, .14, 'triangle'); }); }, gato: function () { nota(620, 0, .18, .13, 'sawtooth', 900); nota(900, .17, .3, .13, 'sawtooth', 480); }, toca: function () { for (var i = 0; i < 12; i++) nota(i % 2 ? 1320 : 1050, i * .05, .06, .08, 'square'); } };
  var f = new window.Fase(function (n) { if (ac && ac.state === 'running' && SONS[n]) SONS[n](); }); window.__fase = f;

  // ---- recordes desta TV: { fase: [estrelas, dinheiro] }
  var rec = {}; try { rec = JSON.parse(localStorage.getItem('pz_rec')) || {}; } catch (e) { }
  function cenario() { var n = f.L.id; foto('fundo' + n, function (i) { if (f.L.id === n) $('fundo').getContext('2d').drawImage(i, 0, 0); }); foto('meio' + n); if (f.L.portao) { foto('portao'); foto('gerador'); foto('gato'); } }
  cenario();

  // ---- sala
  var rede, quem = {}, tec = {};                           // quem[uid] = contadores do celular
  function pessoa(b) { return EL.filter(function (e) { return e[0] === b; })[0] || EL[0]; }
  function rosto(b, t) { var i = EL.indexOf(pessoa(b)); return '<span class="ros"><i style="background-position:-' + i * 5 + 'rem 0"></i><u>' + t + '</u></span>'; }
  var ESTRELA = function (c) { return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l5 11 12 1.500-9 8 2.500 12L20 29.500 9.500 35.500 12 23.500l-9-8L15 14Z" fill="' + c + '" stroke="' + c + '" stroke-width="3" stroke-linejoin="round"/></svg>'; };
  function sala() {
    var a = f.ativos(), fim = f.etapa === 'fim', jogo = f.etapa === 'jogo', livre = a.length > 0;
    $('entra').hidden = $('menu').hidden = jogo && livre; $('hud').hidden = $('info').hidden = !jogo; if (!jogo) $('msg').hidden = true; if (jogo && livre) { $('menu').blur(); return; }
    $('est').hidden = !fim; $('tit').textContent = jogo ? 'Jogo em pausa' : fim ? 'R$ ' + f.din : a.length ? 'Fase ' + f.L.id + ': ' + f.L.nome : 'Pizzaria';
    if (fim) { var e = f.estrelas(), M = f.metas(); $('est').innerHTML = [1, 2, 3].map(function (n) { return ESTRELA(n <= e ? '#ffb703' : '#dcd9ea'); }).join(''); }
    $('txt').textContent = jogo ? 'Todos saíram. Aponte a câmera para voltar ao jogo.' : fim ? 'Fase ' + f.L.id + ', ' + f.L.nome + ': ' + f.feitas + (f.feitas === 1 ? ' pizza entregue.' : ' pizzas entregues.') + (e < 3 ? ' A próxima estrela vem com R$ ' + M[e] + '.' : '') : a.length ? f.L.desc + ' Modo ' + MODOS[f.modo].toLowerCase() + '.' : 'Aponte a câmera do celular para o código e escolha seu boneco.';
    var pr = fim ? f.premios() : []; $('gente').innerHTML = pr.length ? pr.map(function (x) { return rosto(x[0], '<b>' + x[1] + '</b>' + pessoa(x[0])[1]); }).join('') : a.map(function (p, i) { return rosto(p.b, '<b>' + pessoa(p.b)[1] + '</b>' + (i ? '' : 'administrador')); }).join(''); $('gente').className = pr.length ? 'pr' : '';
  }
  function sai() { if (rede) rede.fecha().then(function () { location.href = '../'; }); else location.href = '../'; }
  $('menu').onclick = sai; var tMenu = null;
  function mostraMenu() { $('menu').hidden = false; $('menu').focus(); clearTimeout(tMenu); if (f.etapa === 'jogo' && $('entra').hidden) tMenu = setTimeout(function () { if (f.etapa === 'jogo') { $('menu').hidden = true; $('menu').blur(); } }, 6000); }
  function comeca() { if (f.ativos().length < f.L.min) return; f.comeca(); f.js.forEach(function (p) { p.c = null; }); sala(); }
  function estado(uid, o) {                                // contadores (a, d, cm) avisam cada toque, mesmo que um pacote se perca
    var p = f.j(uid), q = quem[uid]; if (!p) return; if (!q || q.ss !== o.ss) return;
    p.c = { x: o.x || 0, y: o.y || 0, u: o.u || 0 }; p.atraso = o.r || 0; q.pg = o.pg;
    if (f.modo === 'dificil') for (var n = Math.min(3, (o.a || 0) - q.a); n > 0; n--) f.aperta(uid); q.a = o.a || 0;
    if (o.d && o.d[0] !== q.dn) { q.dn = o.d[0]; if (f.modo === 'facil') f.vai(uid, o.d[1]); }
    if (o.cm && o.cm[0] !== q.cm) {
      q.cm = o.cm[0]; if (f.ativos()[0] !== p) return; var k = o.cm[1], x = o.cm[2]; if (k === 'sai') return sai(); var par = f.etapa !== 'jogo';
      if (par && k === 'modo' && MODOS[x]) f.modo = x; if (par && k === 'fase') { f.etapa = 'sala'; f.fase(+x); cenario(); } if (par && k === 'comeca') return comeca(); if (!par && k === 'para') { f.etapa = 'sala'; f.reinicia(); } sala();
    }
  }
  if (window.Rede) {
    rede = window.Rede.TV({
      sala: function (cod) { var u = new URL('celular.html', location.href); u.search = '?sala=' + cod; var q = window.qrcode(0, 'M'); q.addData(u.href); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); $('cod').textContent = cod; $('url').textContent = 'Ou abra ' + u.href.replace(/^https?:\/\//, '').split('?')[0]; sala(); },
      entra: function (uid, b) { var r = f.entra(uid, pessoa(b.b)[0]); if (r.ok) { var c = b.c || [0, 0, 0]; if (!quem[uid] || quem[uid].ss !== b.ss) quem[uid] = { ss: b.ss, a: c[0], cm: c[1], dn: c[2] }; foto('b_' + f.j(uid).b); sala(); } return r; },
      saiu: function (uid) { f.sai(uid); delete quem[uid]; sala(); }, estado: estado
    });
    rede.abre().catch(function (e) { $('txt').textContent = e.message || 'Não consegui abrir a sala.'; });
  }
  // controle remoto: setas mostram o botão do menu. Teclado sem celular (treino): espaço começa, setas andam, espaço pega, X usa
  var SETA = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1 };
  addEventListener('keydown', function (e) {
    liga(); var lob = !$('entra').hidden, eu = f.j('teclado');
    if (lob && e.key === ' ' && !f.ativos().length) { f.entra('teclado', 'bigode'); foto('b_bigode'); f.fase(1); comeca(); return e.preventDefault(); }
    if (e.key === 'Escape' || e.key === 'Backspace' || (SETA[e.key] && !eu)) { mostraMenu(); return e.preventDefault(); }
    if (!eu || document.activeElement === $('menu') && !$('menu').hidden) return;
    if (SETA[e.key]) { tec[e.key] = 1; e.preventDefault(); } else if (e.repeat) return; else if (e.key === 'Enter' || e.key === ' ') { f.aperta('teclado'); e.preventDefault(); } else if (e.key === 'x') tec.x = 1;
  });
  addEventListener('keyup', function (e) { delete tec[e.key]; }); addEventListener('pointerdown', liga);

  // ---- desenho
  var Q = 1, esc = document.createElement('canvas'), ec = esc.getContext('2d'), breu = 0; esc.width = 384; esc.height = 216; function tam(q) { Q = q; cv.width = 1920 * q; cv.height = 1080 * q; }
  function it(n, x, y, s) { var i = ITENS.indexOf(n); if (i < 0 || !img.itens) return; cx.drawImage(img.itens, (i % 5) * 150, Math.floor(i / 5) * 110, 150, 110, x - 75 * s, y - 62 * s, 150 * s, 110 * s); }
  function coisa(h, x, y, s) {
    if (h.t === 'bola') return it('bola', x, y, s); if (h.t === 'balde') return it(h.n > .5 ? 'balde_cheio' : 'balde', x, y - 4 * s, s * 1.1); if (h.t === 'ing') return it('ing_' + h.k, x, y, s); if (h.cx) return it('caixa', x, y - 6 * s, s); if (h.st === 'queimada') return it('queimada', x, y, s);
    it('massa', x, y, s); ['molho', 'queijo', 'calabresa', 'manjericao'].forEach(function (k) { if (h.ing.indexOf(k) >= 0) it(k, x, y, s); }); if (h.st === 'assada') it('assada', x, y, s);
  }
  function oval(x, y, a, b, c) { cx.fillStyle = c; cx.beginPath(); cx.ellipse(x, y, a, b, 0, 0, 7); cx.fill(); }
  function cantos(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
  function anel(x, y, p, cor) { cx.lineWidth = 11; cx.strokeStyle = '#ffffff'; cx.beginPath(); cx.arc(x, y, 26, 0, 7); cx.stroke(); cx.strokeStyle = cor; cx.beginPath(); cx.arc(x, y, 26, -1.571, -1.571 + 6.283 * p); cx.stroke(); }
  function gente(p) {
    var i = tem('b_' + p.b), cor = pessoa(p.b)[2]; if (!i) foto('b_' + p.b);
    oval(p.x, p.y, 42, 12, 'rgba(27,18,64,.2)'); cx.lineWidth = 6; cx.strokeStyle = cor; cx.beginPath(); cx.ellipse(p.x, p.y, 42, 11, 0, 0, 7); cx.stroke(); if (!i) return;
    if (p.cai > 0) { var a = Math.min(1, (1.1 - p.cai) * 6) * 1.45 * (p.cai < .25 ? p.cai * 4 : 1); cx.save(); cx.translate(p.x, p.y - 8); cx.rotate(p.ex < 0 ? a : -a); cx.drawImage(i, 0, 0, 160, 190, -80, -171, 160, 190); cx.restore(); for (var k = 0; k < 3; k++) { var g = p.cai * 7 + k * 2.1; oval(p.x + Math.cos(g) * 46, p.y - 92 + Math.sin(g) * 12, 8, 8, '#ffd43b'); } if (p.mao) coisa(p.mao, p.x, p.y - 100 - Math.sin(Math.min(1, p.cai) * 3.1) * 40, .6); return; }
    var lin = p.dir === 'frente' ? 0 : p.dir === 'lado' ? 1 : 2, col = (p.mao ? 3 : 0) + (p.passo ? [1, 0, 2, 0][Math.floor(p.passo) % 4] : 0), cos = lin === 2;
    if (p.mao && cos) coisa(p.mao, p.x, p.y - 62, .62);
    cx.save(); cx.translate(p.x, p.y); if (p.esq && lin === 1) cx.scale(-1, 1); cx.drawImage(i, col * 160, lin * 190, 160, 190, -80, -179, 160, 190); cx.restore();
    if (p.mao && !cos) coisa(p.mao, p.x + (lin === 1 ? (p.esq ? -12 : 12) : 0), p.y - 42, .66);
  }
  function balao(t, x, y, cor) { cx.font = '700 28px Outfit'; var w = cx.measureText(t).width + 40; x = Math.max(w / 2 + 10, Math.min(1910 - w / 2, x)); cx.fillStyle = cor; cantos(x - w / 2, y - 44, w, 46, 23); cx.fill(); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.fillText(t, x, y - 11); }
  function desenha(t) {
    cx.setTransform(Q, 0, 0, Q, 0, 0); cx.clearRect(0, 0, 1920, 1080); var L = f.L, at = f.ativos(), i, o, jogo = f.etapa === 'jogo';
    if ((i = tem('fornos'))) f.fornos.forEach(function (o, n) { var e = !o ? 0 : o.t < P.ASSA ? 1 : 2, x = L.fornos[n] - 160; cx.drawImage(i, e * 320, 0, 320, 300, x, 106, 320, 300); if (o) { if (e === 2) coisa(o.z, x + 155, 296, .95); if (o.t < P.ASSA) anel(x + 262, 262, o.t / P.ASSA, '#ff922b'); else if (o.t < P.ASSA + P.QUEIMA) anel(x + 262, 262, 1 - (o.t - P.ASSA) / P.QUEIMA, o.t > P.ASSA + P.QUEIMA * .6 ? '#e0304a' : '#2fb866'); } });
    f.gots.forEach(function (g, n) { if (!g) return; var q = L.goteiras[n], r = g.r; if (r > 2) { oval(q[0], q[1], r, r * .45, 'rgba(80,170,235,.8)'); oval(q[0] - r * .55, q[1] + r * .2, r * .5, r * .26, 'rgba(80,170,235,.8)'); oval(q[0] - r * .25, q[1] - r * .12, r * .34, r * .08, 'rgba(255,255,255,.75)'); } });
    var D = at.map(function (p) { return [p.y, function () { gente(p); }]; });
    D.push([L.my + 130, function () { var m = tem('meio' + L.id); if (m) L.blocos.forEach(function (b) { cx.drawImage(m, b[0] - 10, L.my - 6); }); f.mesas.forEach(function (z, n) { if (!z) return; coisa(z, L.mesas[n], L.my + 34, 1); if (z.t === 'bola' && z.a > 0) anel(L.mesas[n], L.my - 30, z.a, '#4b3fe0'); }); if (f.portao && (o = tem('portao'))) cx.drawImage(o, L.portao[0] - 4, L.my - 6); if (f.gato) gato(f.gato, t); }]);
    D.push([1060, function () { if ((o = tem('baixo'))) cx.drawImage(o, 50 + L.gx, 844); if ((o = tem('telefone'))) { cx.save(); cx.translate(152 + L.gx, 900); if (f.tocando) cx.rotate(Math.sin(t / 28) * .09); cx.drawImage(o, -62, -62); cx.restore(); } }]);
    f.gots.forEach(function (g, n) { if (!g) return; var q = L.goteiras[n]; D.push([q[1], function () { if (g.balde) { it(g.balde.n > .5 ? 'balde_cheio' : 'balde', q[0], q[1] - 34, 1.15); if (!g.fim) anel(q[0] + 62, q[1] - 40, g.balde.n, '#4d8be8'); } if (!g.fim) { var k = (t / 620 + n * .37) % 1, y = q[1] - 330 + (g.balde ? 268 : 326) * k * k; cx.fillStyle = '#5bb8f0'; cx.beginPath(); cx.moveTo(q[0], y - 17); cx.quadraticCurveTo(q[0] + 13, y, q[0], y + 8); cx.quadraticCurveTo(q[0] - 13, y, q[0], y - 17); cx.fill(); } }]); });
    if (L.apagao) D.push([890, function () { if ((o = tem('gerador'))) cx.drawImage(o, f.luz.on ? 0 : 210, 0, 210, 180, 1716, 730, 210, 180); if (!f.luz.on && f.luz.g > 0) anel(1821, 700, f.luz.g, '#ffc93d'); }]);
    D.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (a) { a[1](); });
    if (!jogo) { breu = 0; return; }
    breu += ((f.luz.on ? 0 : 1) - breu) * .12; if (breu > .02) escuro(t, at);
    at.forEach(function (p) {
      if (p.rota && p.rota.l.length) { var q = p.rota.l[p.rota.l.length - 1]; cx.lineWidth = 6; cx.strokeStyle = pessoa(p.b)[2]; cx.beginPath(); cx.ellipse(q[0], q[1], 34 + Math.sin(t / 120) * 4, 11, 0, 0, 7); cx.stroke(); }
      if (p.msg) return balao(p.msg.t, p.x, p.y - 190, '#c92a2a'); if (at.length > 3 || !p.dica) return;                // com muita gente, a dica fica só no celular
      var tx = p.dica.u ? p.dica.u[0] : p.dica.p ? p.dica.p[0] : ''; if (tx && !p.faz) balao(tx, p.x, p.y + 70, '#4b3fe0');
    });
  }
  function gato(g, t) { var i = tem('gato'); if (!i) return; cx.save(); cx.translate(g.x, L0()); if (Math.abs(g.t) < .01 || g.e === 'foge') cx.translate(0, -Math.abs(Math.sin(t / 70)) * 16); if (!g.esq) cx.scale(-1, 1); cx.drawImage(i, -72, -124); cx.restore(); if (g.leva) coisa(g.leva, g.x, L0() - 60, .55); }
  function L0() { return f.L.my + 78; }
  // apagão: camada escura em baixa resolução, com um furo de luz em cada pessoa
  function escuro(t, at) {
    var k = .2; ec.globalCompositeOperation = 'source-over'; ec.clearRect(0, 0, 384, 216); ec.fillStyle = 'rgba(8,8,36,' + (.93 * breu).toFixed(3) + ')'; ec.fillRect(0, 0, 384, 216); ec.globalCompositeOperation = 'destination-out';
    function luz(x, y, r, a) { var g = ec.createRadialGradient(x * k, y * k, r * k * .35, x * k, y * k, r * k); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); ec.fillStyle = g; ec.fillRect((x - r) * k, (y - r) * k, 2 * r * k, 2 * r * k); }
    at.forEach(function (p) { luz(p.x, p.y - 80, 250 + Math.sin(t / 300 + p.x) * 6, 1); }); f.fornos.forEach(function (o, n) { luz(f.L.fornos[n], 280, o && o.t < P.ASSA ? 260 : 170, .85); }); luz(1821, 820, 190 + Math.sin(t / 160) * 26, .95); if (f.tocando) luz(152 + f.L.gx, 890, 130, .8); if (f.gato) luz(f.gato.x, f.L.my + 30, 100, .7);
    cx.imageSmoothingEnabled = true; cx.drawImage(esc, 0, 0, 1920, 1080);
  }

  // ---- textos da tela (só mexe quando muda)
  var ult = {}, SAB = Object.keys(P.SABOR), TEL = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 4l7 1 2 8-5 4q3 7 10 10l4-5 8 2 1 7q-1 5-6 5Q8 33 4 10q0-5 5-6Z" fill="#fff"/></svg>';
  function poe(id, h) { if (ult[id] !== h) { ult[id] = h; $(id).innerHTML = h; } }
  function ing(k) { return '<s style="background-position:' + ['molho', 'queijo', 'calabresa', 'cebola', 'azeitona', 'manjericao'].indexOf(k) * 20 + '% 0"></s>'; }
  function cor(n) { return P.CORES[n % P.CORES.length]; }
  function textos() {
    if (f.etapa !== 'jogo') return;
    poe('peds', f.pedidos.map(function (q) { var p = q.p / P.PACIENCIA, n = '<em style="background:' + cor(q.n) + '">' + q.n + '</em>', b = '<i><b style="width:' + Math.round(p * 50) * 2 + '%;background:' + (p > .55 ? '#2fb866' : p > .25 ? '#ffb703' : '#f0353b') + '"></b></i>'; return q.ok ? '<div class="ped">' + n + '<div class="pz" style="background-position:' + SAB.indexOf(q.s) * 25 + '% 0"></div><div><strong>' + q.s.charAt(0).toUpperCase() + q.s.slice(1) + '</strong><div class="ings">' + P.SABOR[q.s].map(ing).join('') + '</div></div>' + b + '</div>' : '<div class="ped toca">' + n + TEL + '<div><strong>Atenda!</strong></div>' + b + '</div>'; }).join(''));
    var c = f.pedidos.length > 3 ? 'n' + f.pedidos.length : ''; if ($('peds').className !== c) $('peds').className = c;
    poe('din', 'R$ ' + f.din); var r = Math.ceil(f.resta); poe('tempo', Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2)); $('tempo').className = r <= 15 ? 'fim' : '';
    $('msg').hidden = !f.msg; if (f.msg) { $('msg').className = f.msg.k; poe('msg', f.msg.t); }
    var at = f.ativos().filter(function (p) { return p.uid !== 'teclado'; }), ms = Math.max.apply(null, at.map(function (p) { return p.atraso || 0; }).concat(0)), d = rede ? rede.diretos(at.map(function (p) { return p.uid; })) : 0;
    poe('info', !at.length ? 'Teclado' : (d === at.length ? 'Ligação direta' : d + ' de ' + at.length + ' com ligação direta') + (ms ? ' · atraso ' + ms + ' ms' : '') + (ac && ac.state !== 'running' ? ' · aperte uma seta na TV para ligar o som' : ''));
  }
  var a0 = 0, soma = 0, qd = 0, n = 0, lentos = 0;
  function quadro(t) {
    requestAnimationFrame(quadro); var dt = Math.min(.05, (t - a0) / 1000 || .016); if (a0) { soma += t - a0; qd++; } a0 = t;
    if (qd === 90) { if (soma / qd > 24 && Q > .5 && document.visibilityState === 'visible' && ++lentos > 1) { tam(Q > .7 ? .667 : .5); lentos = 0; } window.__fps = Math.round(1000 * qd / soma); soma = qd = 0; }   // TV lenta: desenha com menos pontos
    f.ativos().forEach(function (p) { if (p.uid === 'teclado') p.c = { x: (tec.ArrowRight ? 1 : 0) - (tec.ArrowLeft ? 1 : 0), y: (tec.ArrowDown ? 1 : 0) - (tec.ArrowUp ? 1 : 0), u: tec.x ? 1 : 0 }; else if (rede && rede.parado(p.uid)) p.c = null; });
    var antes = f.etapa; f.anda(dt); if (antes === 'jogo' && f.etapa === 'fim') { var v = rec[f.L.id] || [0, 0]; rec[f.L.id] = [Math.max(v[0], f.estrelas()), Math.max(v[1], f.din)]; try { localStorage.setItem('pz_rec', JSON.stringify(rec)); } catch (e) { } sala(); }
    desenha(t); if (++n % 4 === 0) textos();
    if (rede) f.ativos().forEach(function (p) { var v = f.ve(p.uid); if (f.etapa !== 'jogo') v.rec = rec; rede.envia(p.uid, v, quem[p.uid] ? quem[p.uid].pg : 0); });
  }
  requestAnimationFrame(quadro);
})();
