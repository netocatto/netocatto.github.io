// Tela da TV: desenha a cozinha, toca os sons e recebe o controle do celular.
(function () {
  var $ = function (i) { return document.getElementById(i); }, cv = $('jogo'), cx = cv.getContext('2d'), P = window.PIZZA, MODOS = { facil: 'Fácil', dificil: 'Difícil' };
  var ITENS = ['bola', 'massa', 'molho', 'queijo', 'calabresa', 'manjericao', 'assada', 'queimada', 'caixa', 'ing_molho', 'ing_queijo', 'ing_calabresa', 'ing_manjericao', 'cebola', 'azeitona', 'ing_cebola', 'ing_azeitona'], img = {};
  function foto(n, cb) { if (img[n]) return cb && cb(img[n]); var i = new Image(); i.onload = function () { img[n] = i; cb && cb(i); }; i.src = 'img/' + n + '.webp?v=4'; }
  foto('fundo', function (i) { $('fundo').getContext('2d').drawImage(i, 0, 0); }); ['fornos', 'meio', 'baixo', 'telefone', 'itens'].forEach(function (n) { foto(n); });

  // ---- som
  var ac = null; function liga() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch (e) { } } liga();
  function nota(f, t, d, v, tipo, ate) { var o = ac.createOscillator(), g = ac.createGain(), z = ac.currentTime + t; o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, z); if (ate) o.frequency.exponentialRampToValueAtTime(ate, z + d); g.gain.setValueAtTime(0, z); g.gain.linearRampToValueAtTime(v, z + .008); g.gain.exponentialRampToValueAtTime(.001, z + d); o.connect(g); g.connect(ac.destination); o.start(z); o.stop(z + d + .02); }
  var SONS = { pega: function () { nota(420, 0, .1, .16, 'triangle', 720); }, poe: function () { nota(300, 0, .11, .18, 'triangle', 190); }, lixo: function () { nota(180, 0, .2, .2, 'triangle', 70); }, forno: function () { nota(120, 0, .35, .2, 'sawtooth', 60); }, pronto: function () { nota(523, 0, .12, .16, 'triangle'); nota(784, .09, .16, .16, 'triangle'); }, forno_ok: function () { [0, .16, .32].forEach(function (t) { nota(1568, t, .22, .14); }); }, erro: function () { nota(220, 0, .16, .16, 'square', 180); nota(165, .16, .26, .16, 'square', 120); }, dinheiro: function () { [784, 988, 1319, 1568].forEach(function (f, i) { nota(f, i * .07, .2, .14, 'triangle'); }); }, tique: function () { nota(880, 0, .07, .12, 'square'); }, toca: function () { for (var i = 0; i < 12; i++) nota(i % 2 ? 1320 : 1050, i * .05, .06, .08, 'square'); } };
  var f = new window.Fase(function (n) { if (ac && ac.state === 'running' && SONS[n]) SONS[n](); }); window.__fase = f;

  // ---- controle
  var boneco = 'bigode', ctl = { x: 0, y: 0, u: 0 }, jogando = false, ms = null, ant = null, tec = {}, rede;
  function sai() { if (rede) rede.fecha().then(function () { location.href = '../'; }); else location.href = '../'; }
  $('menu').onclick = sai; var tMenu = null; function mostraMenu() { $('menu').hidden = false; $('menu').focus(); clearTimeout(tMenu); if (jogando && $('entra').hidden) tMenu = setTimeout(function () { $('menu').hidden = true; $('menu').blur(); }, 6000); }
  function comeca() { jogando = true; $('menu').hidden = true; $('entra').hidden = true; $('est').hidden = true; f.comeca(); $('hud').hidden = $('info').hidden = false; }
  function estado(o) {                                     // contadores (a, d, cm) avisam cada toque, mesmo que um pacote se perca
    if (!ant || ant.ss !== o.ss) ant = { ss: o.ss, a: o.a || 0, cm: o.cm ? o.cm[0] : 0, dn: o.d ? o.d[0] : 0 };
    if (o.b && o.b !== boneco) { boneco = o.b; foto('b_' + boneco); } ctl = { x: o.x || 0, y: o.y || 0, u: o.u || 0 }; ms = o.r || null; f.atraso = ms || 0; pingar = o.pg;
    if (f.modo === 'dificil') for (var n = Math.min(3, (o.a || 0) - ant.a); n > 0; n--) f.aperta(); ant.a = o.a || 0;
    if (o.d && o.d[0] !== ant.dn) { ant.dn = o.d[0]; if (f.modo === 'facil') f.vai(o.d[1]); }
    if (o.cm && o.cm[0] !== ant.cm) { ant.cm = o.cm[0]; var k = o.cm[1]; if (k === 'sai') return sai(); if (k === 'modo' && MODOS[o.cm[2]] && f.etapa !== 'jogo') { f.modo = o.cm[2]; espera(); } if (k === 'comeca' && f.etapa !== 'jogo') comeca(); if (k === 'para' && f.etapa === 'jogo') { f.etapa = 'sala'; espera(); } }
  }
  function nome() { return window.ELENCO.filter(function (e) { return e[0] === boneco; })[0][1]; }
  function espera() {                                      // sala de espera com o celular já dentro
    jogando = false; $('hud').hidden = $('info').hidden = $('msg').hidden = true; $('entra').hidden = $('menu').hidden = false; if (f.etapa === 'fim') return;
    $('est').hidden = true; $('tit').textContent = nome() + ' entrou!'; $('txt').textContent = 'Modo ' + MODOS[f.modo].toLowerCase() + '. O administrador troca o modo e começa pelo celular.';
  }
  var ESTRELA = function (c) { return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l5 11 12 1.500-9 8 2.500 12L20 29.500 9.500 35.500 12 23.500l-9-8L15 14Z" fill="' + c + '" stroke="' + c + '" stroke-width="3" stroke-linejoin="round"/></svg>'; };
  function fim() {
    espera(); var e = f.estrelas(); $('est').hidden = false; $('est').innerHTML = [1, 2, 3].map(function (n) { return ESTRELA(n <= e ? '#ffb703' : '#dcd9ea'); }).join(''); $('tit').textContent = 'R$ ' + f.din;
    $('txt').textContent = f.feitas + (f.feitas === 1 ? ' pizza entregue' : ' pizzas entregues') + (f.perdidos ? ' e ' + f.perdidos + (f.perdidos === 1 ? ' cliente perdido' : ' clientes perdidos') : '') + ' no modo ' + MODOS[f.modo].toLowerCase() + '.' + (e < 3 ? ' A próxima estrela vem com R$ ' + P.META[e] + '.' : '');
  }
  var pingar = 0, pongou = 0;
  if (window.Rede) {
    rede = window.Rede.TV({
      sala: function (cod) { var u = new URL('celular.html', location.href); u.search = '?sala=' + cod; var q = window.qrcode(0, 'M'); q.addData(u.href); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); $('txt').textContent = 'Aponte a câmera do celular para o código ao lado.'; $('cod').textContent = cod; $('url').textContent = 'Ou abra ' + u.href.replace(/^https?:\/\//, '').split('?')[0]; },
      entrou: function (uid, b) { ant = null; if (b.b) { boneco = b.b; foto('b_' + boneco); } if (f.etapa === 'jogo') { jogando = true; $('entra').hidden = $('menu').hidden = true; $('hud').hidden = $('info').hidden = false; } else if (f.etapa === 'sala') espera(); },
      saiu: function () { ctl = { x: 0, y: 0, u: 0 }; jogando = false; $('menu').hidden = $('entra').hidden = false; $('est').hidden = true; $('tit').textContent = f.etapa === 'jogo' ? 'Jogo em pausa' : 'Pizzaria: fase de teste'; $('txt').textContent = 'O celular saiu. Aponte a câmera para voltar ao jogo.'; }, estado: estado
    });
    rede.abre().catch(function (e) { $('txt').textContent = e.message || 'Não consegui abrir a sala.'; });
  }
  // controle remoto: qualquer seta mostra o botão do menu. Teclado sem celular: espaço começa, setas andam, espaço pega, X usa
  var SETA = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1 };
  addEventListener('keydown', function (e) {
    liga(); var lob = !$('entra').hidden, cel = rede && rede.modo;
    if (lob && e.key === ' ') { comeca(); return e.preventDefault(); }            // barra de espaço no computador: joga sem celular
    if (e.key === 'Escape' || e.key === 'Backspace' || (SETA[e.key] && (lob || cel))) { mostraMenu(); return e.preventDefault(); }
    if (document.activeElement === $('menu') && !$('menu').hidden) return;
    if (SETA[e.key]) { tec[e.key] = 1; e.preventDefault(); } else if (e.repeat) return; else if (e.key === 'Enter' || e.key === ' ') { f.aperta(); e.preventDefault(); } else if (e.key === 'x') tec.x = 1; });
  addEventListener('keyup', function (e) { delete tec[e.key]; }); addEventListener('pointerdown', liga);

  // ---- desenho
  var Q = 1; function tam(q) { Q = q; cv.width = 1920 * q; cv.height = 1080 * q; }
  foto('b_' + boneco);
  function it(n, x, y, s) { var i = ITENS.indexOf(n); if (i < 0 || !img.itens) return; cx.drawImage(img.itens, (i % 5) * 150, Math.floor(i / 5) * 110, 150, 110, x - 75 * s, y - 62 * s, 150 * s, 110 * s); }
  function coisa(h, x, y, s) {
    if (h.t === 'bola') return it('bola', x, y, s); if (h.t === 'ing') return it('ing_' + h.k, x, y, s); if (h.cx) return it('caixa', x, y - 6 * s, s); if (h.st === 'queimada') return it('queimada', x, y, s);
    it('massa', x, y, s); ['molho', 'queijo', 'calabresa', 'manjericao'].forEach(function (k) { if (h.ing.indexOf(k) >= 0) it(k, x, y, s); }); if (h.st === 'assada') it('assada', x, y, s);
  }
  function oval(x, y, a, b, c) { cx.fillStyle = c; cx.beginPath(); cx.ellipse(x, y, a, b, 0, 0, 7); cx.fill(); }
  function cantos(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
  function anel(x, y, p, cor) { cx.lineWidth = 11; cx.strokeStyle = '#ffffff'; cx.beginPath(); cx.arc(x, y, 26, 0, 7); cx.stroke(); cx.strokeStyle = cor; cx.beginPath(); cx.arc(x, y, 26, -1.571, -1.571 + 6.283 * p); cx.stroke(); }
  function gente() {
    var p = f.p, cor = window.ELENCO.filter(function (e) { return e[0] === boneco; })[0], i = img['b_' + boneco]; cor = cor ? cor[2] : '#1f9d55';
    oval(p.x, p.y, 42, 12, 'rgba(27,18,64,.2)'); cx.lineWidth = 5; cx.strokeStyle = cor; cx.beginPath(); cx.ellipse(p.x, p.y, 42, 11, 0, 0, 7); cx.stroke(); if (!i) return;
    var lin = p.dir === 'frente' ? 0 : p.dir === 'lado' ? 1 : 2, col = (p.mao ? 3 : 0) + (p.passo ? [1, 0, 2, 0][Math.floor(p.passo) % 4] : 0), cos = lin === 2;
    if (p.mao && cos) coisa(p.mao, p.x, p.y - 62, .62);
    cx.save(); cx.translate(p.x, p.y); if (p.esq && lin === 1) cx.scale(-1, 1); cx.drawImage(i, col * 160, lin * 190, 160, 190, -80, -179, 160, 190); cx.restore();
    if (p.mao && !cos) coisa(p.mao, p.x + (lin === 1 ? (p.esq ? -12 : 12) : 0), p.y - 42, .66);
  }
  function desenha(t) {
    cx.setTransform(Q, 0, 0, Q, 0, 0); cx.clearRect(0, 0, 1920, 1080); var p = f.p, i;
    if (img.fornos) f.fornos.forEach(function (o, n) { var e = !o ? 0 : o.t < P.ASSA ? 1 : 2, x = 1160 + n * 330; cx.drawImage(img.fornos, e * 320, 0, 320, 300, x, 106, 320, 300); if (o) { if (e === 2) coisa(o.z, x + 155, 296, .95); if (o.t < P.ASSA) anel(x + 262, 262, o.t / P.ASSA, '#ff922b'); else if (o.t < P.ASSA + P.QUEIMA) anel(x + 262, 262, 1 - (o.t - P.ASSA) / P.QUEIMA, o.t > P.ASSA + P.QUEIMA * .6 ? '#e0304a' : '#2fb866'); } });
    var L = [[p.y, gente]];
    L.push([630, function () { if (img.meio) { cx.drawImage(img.meio, 490, 494); cx.drawImage(img.meio, 1010, 494); } f.mesas.forEach(function (m, n) { if (m) coisa(m, P.EST['mesa' + (n + 1)].x, 534, 1); }); }]);
    L.push([1060, function () { if (img.baixo) cx.drawImage(img.baixo, 50, 844); if (img.telefone) { cx.save(); cx.translate(152, 900); if (f.tocando) cx.rotate(Math.sin(t / 28) * .09); cx.drawImage(img.telefone, -62, -62); cx.restore(); } }]);
    L.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (a) { a[1](); });
    if (f.rota && f.rota.l.length) { i = f.rota.l[f.rota.l.length - 1]; cx.lineWidth = 6; cx.strokeStyle = '#4b3fe0'; cx.beginPath(); cx.ellipse(i[0], i[1], 34 + Math.sin(t / 120) * 4, 11, 0, 0, 7); cx.stroke(); }
    if (f.uso > 0) anel(p.x, p.y - 205, f.uso, '#4b3fe0');
    else if (f.alvo && f.dica) { var tx = f.dica.u ? f.dica.u[0] : f.dica.p ? f.dica.p[0] : ''; if (tx) { var y = (p.y > 990 ? p.y - 200 : p.y + 70) + Math.sin(t / 260) * 3, w; cx.font = '700 30px Outfit'; w = cx.measureText(tx).width + 44; cx.fillStyle = '#4b3fe0'; var ex = Math.max(w / 2 + 10, Math.min(1910 - w / 2, p.x)); cantos(ex - w / 2, y - 46, w, 48, 24); cx.fill(); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.fillText(tx, ex, y - 12); } }
  }

  // ---- textos da tela (só mexe quando muda)
  var ult = {}, SAB = Object.keys(P.SABOR), TEL = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 4l7 1 2 8-5 4q3 7 10 10l4-5 8 2 1 7q-1 5-6 5Q8 33 4 10q0-5 5-6Z" fill="#fff"/></svg>';
  function poe(id, h) { if (ult[id] !== h) { ult[id] = h; $(id).innerHTML = h; } }
  function ing(k) { return '<s style="background-position:-' + (['molho', 'queijo', 'calabresa', 'cebola', 'azeitona', 'manjericao'].indexOf(k) * 3.1).toFixed(1) + 'rem 0"></s>'; }
  function cor(n) { return P.CORES[n % P.CORES.length]; }
  function textos() {
    if (!jogando) return;
    poe('peds', f.pedidos.map(function (q) { var p = q.p / P.PACIENCIA, b = '<i><b style="width:' + Math.round(p * 50) * 2 + '%;background:' + (p > .55 ? '#2fb866' : p > .25 ? '#ffb703' : '#f0353b') + '"></b></i>'; return q.ok ? '<div class="ped"><em style="background:' + cor(q.n) + '">' + q.n + '</em><div class="pz" style="background-position:-' + SAB.indexOf(q.s) * 7.2 + 'rem 0"></div><div><strong>' + q.s.charAt(0).toUpperCase() + q.s.slice(1) + '</strong><div class="ings">' + P.SABOR[q.s].map(ing).join('') + '</div></div>' + b + '</div>' : '<div class="ped toca"><em style="background:' + cor(q.n) + '">' + q.n + '</em>' + TEL + '<div><strong>Atenda!</strong></div>' + b + '</div>'; }).join(''));
    poe('din', 'R$ ' + f.din); var r = Math.ceil(f.resta); poe('tempo', Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2)); $('tempo').className = r <= 15 ? 'fim' : '';
    $('msg').hidden = !f.msg; if (f.msg) { $('msg').className = f.msg.k; poe('msg', f.msg.t); }
    poe('info', (rede && rede.modo ? (rede.modo === 'direto' ? 'Ligação direta' : 'Pela internet') + (ms ? ' · atraso ' + ms + ' ms' : '') : 'Teclado') + (ac && ac.state !== 'running' ? ' · aperte uma seta na TV para ligar o som' : ''));
  }
  var a0 = 0, soma = 0, qd = 0, n = 0, lentos = 0;
  function quadro(t) {
    requestAnimationFrame(quadro); var dt = Math.min(.05, (t - a0) / 1000 || .016); if (a0) { soma += t - a0; qd++; } a0 = t;
    if (qd === 90) { if (soma / qd > 24 && Q > .5 && document.visibilityState === 'visible' && ++lentos > 1) { tam(Q > .7 ? .667 : .5); lentos = 0; } window.__fps = Math.round(1000 * qd / soma); soma = qd = 0; }   // TV lenta: desenha com menos pontos
    var c = { x: (tec.ArrowRight ? 1 : 0) - (tec.ArrowLeft ? 1 : 0), y: (tec.ArrowDown ? 1 : 0) - (tec.ArrowUp ? 1 : 0), u: tec.x ? 1 : 0 }; if (!c.x && !c.y && !c.u && rede && !rede.parado()) c = ctl;
    if (jogando) { f.anda(dt, c); if (f.etapa === 'fim') fim(); } desenha(t); if (++n % 4 === 0) textos();
    if (rede) { var v = f.ve(); v.pg = pingar; rede.envia(v, pingar !== pongou); pongou = pingar; }
  }
  requestAnimationFrame(quadro);
})();
