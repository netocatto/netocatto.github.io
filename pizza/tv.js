// Tela da TV: sala, desenho da cozinha, sons e os controles de todos os celulares.
(function () {
  var $ = function (i) { return document.getElementById(i); }, cv = $('jogo'), cx = cv.getContext('2d'), P = window.PIZZA, EL = window.ELENCO, MODOS = { facil: 'Fácil', dificil: 'Difícil' };
  var ITENS = ['bola', 'massa', 'molho', 'queijo', 'calabresa', 'manjericao', 'assada', 'queimada', 'caixa', 'ing_molho', 'ing_queijo', 'ing_calabresa', 'ing_manjericao', 'cebola', 'azeitona', 'ing_cebola', 'ing_azeitona', 'balde', 'balde_cheio', 'caixote'], img = {};
  function foto(n, cb) { if (img[n] && img[n] !== 1) return cb && cb(img[n]); if (img[n] === 1 && !cb) return; img[n] = img[n] || 1; var i = new Image(); i.onload = function () { img[n] = i; cb && cb(i); }; i.src = 'img/' + n + '.webp?v=8'; }
  function tem(n) { return img[n] && img[n] !== 1 ? img[n] : null; }
  ['fornos', 'baixo', 'telefone', 'itens'].forEach(function (n) { foto(n); });

  // ---- som
  var ac = null; function liga() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch (e) { } } liga();
  function nota(f, t, d, v, tipo, ate) { var o = ac.createOscillator(), g = ac.createGain(), z = ac.currentTime + t; o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, z); if (ate) o.frequency.exponentialRampToValueAtTime(ate, z + d); g.gain.setValueAtTime(0, z); g.gain.linearRampToValueAtTime(v, z + .008); g.gain.exponentialRampToValueAtTime(.001, z + d); o.connect(g); g.connect(ac.destination); o.start(z); o.stop(z + d + .02); }
  var SONS = { pega: function () { nota(420, 0, .1, .16, 'triangle', 720); }, poe: function () { nota(300, 0, .11, .18, 'triangle', 190); }, lixo: function () { nota(180, 0, .2, .2, 'triangle', 70); }, forno: function () { nota(120, 0, .35, .2, 'sawtooth', 60); }, pronto: function () { nota(523, 0, .12, .16, 'triangle'); nota(784, .09, .16, .16, 'triangle'); }, forno_ok: function () { [0, .16, .32].forEach(function (t) { nota(1568, t, .22, .14); }); }, erro: function () { nota(220, 0, .16, .16, 'square', 180); nota(165, .16, .26, .16, 'square', 120); }, dinheiro: function () { [784, 988, 1319, 1568].forEach(function (f, i) { nota(f, i * .07, .2, .14, 'triangle'); }); }, tique: function () { nota(880, 0, .07, .12, 'square'); }, gota: function () { nota(900, 0, .07, .16, 'sine', 420); nota(1100, .12, .07, .14, 'sine', 500); }, agua: function () { nota(300, 0, .3, .14, 'sine', 900); nota(500, .12, .25, .1, 'sine', 1200); }, tombo: function () { nota(700, 0, .35, .18, 'sawtooth', 90); nota(90, .33, .16, .3, 'sine', 50); }, apaga: function () { nota(400, 0, .8, .2, 'sawtooth', 40); }, luz: function () { [392, 523, 659, 784].forEach(function (f, i) { nota(f, i * .06, .25, .14, 'triangle'); }); }, gato: function () { nota(620, 0, .18, .13, 'sawtooth', 900); nota(900, .17, .3, .13, 'sawtooth', 480); }, toca: function () { for (var i = 0; i < 12; i++) nota(i % 2 ? 1320 : 1050, i * .05, .06, .08, 'square'); } };
  var f = new window.Fase(function (n) { if (ac && ac.state === 'running' && SONS[n]) SONS[n](); }); window.__fase = f;

  // ---- música da cantina: um trecho de 60 s que repete e, no minuto final, outro de 60 s que vai acelerando e termina junto com o relógio.
  // Como a rodada tem 4 minutos, a virada cai sempre no fim de uma frase. A velocidade é corrigida de leve para não perder o relógio.
  var MUS = { vol: .34, on: true, b: {}, tipo: '', src: null, g: null, t: 0, p: 0, v: 1 }; try { MUS.on = localStorage.getItem('pz_musica') !== '0'; } catch (e) { }
  function carrega() { if (!ac || MUS.ped) return; MUS.ped = true; ['cantina', 'cantina_final', 'tarantela', 'tarantela_final', 'bateria', 'bateria_final'].forEach(function (n) { var x = new XMLHttpRequest(); x.open('GET', 'som/' + n + '.mp3?v=1'); x.responseType = 'arraybuffer'; x.onload = function () { if (x.status === 200) ac.decodeAudioData(x.response, function (b) { MUS.b[n] = b; }, function () { }); }; x.send(); }); }
  var TRI = ['cantina', 'tarantela', 'bateria']; MUS.q = Math.floor(Math.random() * 3); function trilha(t) { return t.replace('cantina', TRI[MUS.q]); }   // três músicas: muda a cada rodada
  function calaMusica(s) { if (!MUS.src) return; var a = ac.currentTime, g = MUS.g.gain; g.cancelScheduledValues(a); g.setValueAtTime(g.value, a); g.linearRampToValueAtTime(0, a + s); try { MUS.src.stop(a + s + .05); } catch (e) { } MUS.src = null; MUS.tipo = ''; }
  function tocaMusica(tipo, pos, quando, sobe) {
    var b = ac.createBufferSource(), g = ac.createGain(), a = Math.max(ac.currentTime + .02, quando || 0); b.buffer = MUS.b[trilha(tipo)]; if (tipo === 'cantina') { b.loop = true; b.loopStart = .5; b.loopEnd = 60.5; pos += .5; }
    g.gain.setValueAtTime(sobe ? 0 : MUS.vol, a); if (sobe) g.gain.linearRampToValueAtTime(MUS.vol, a + sobe); b.connect(g); g.connect(ac.destination); b.start(a, pos); MUS.src = b; MUS.g = g; MUS.tipo = tipo; MUS.t = a; MUS.p = pos; MUS.v = 1;
  }
  function musica() {
    carrega(); if (!ac || ac.state !== 'running' || !MUS.b[trilha('cantina')] || !MUS.b[trilha('cantina_final')]) return; var a = ac.currentTime, r = f.times ? f.times[0].resta : f.resta;
    if (f.etapa !== 'jogo' || !MUS.on || !f.ativos().length) { if (f.etapa === 'fim' && MUS.tipo === 'cantina_final' && MUS.on) { MUS.src = null; MUS.tipo = ''; } else calaMusica(.4); return; }   // no fim da rodada, deixa o último acorde soar
    if (!MUS.src) return r > 60.2 ? tocaMusica('cantina', (60 - r % 60) % 60, 0, .5) : r > 1 ? tocaMusica('cantina_final', 60 - r, 0, .3) : null;
    if (a < MUS.t) return; var agora = MUS.p + (a - MUS.t) * MUS.v;
    if (MUS.tipo === 'cantina') {
      if (r > 60.4) return; var k = 60 / 64, falta = (k - (agora - .5) % k) % k; if (r > 60 && falta > r - 60 + .1) falta = r - 60;                     // espera a virada do compasso
      var q = a + falta, velho = MUS.src, vg = MUS.g.gain; tocaMusica('cantina_final', Math.max(0, 60 - (r - falta) - .5) > 0 ? 60 - (r - falta) : 0, q, 0); vg.setValueAtTime(MUS.vol, q); vg.linearRampToValueAtTime(0, q + .07); try { velho.stop(q + .12); } catch (e) { } return;
    }
    if (a - MUS.t < 1.5 || r < .6) return; var d = 60 - r - agora; MUS.p = agora; MUS.t = a; if (Math.abs(d) > 1.5) { calaMusica(.15); return; } MUS.v = Math.abs(d) < .05 ? 1 : Math.max(.98, Math.min(1.02, 1 + d / 12)); MUS.src.playbackRate.value = MUS.v;
  }
  window.__mus = MUS;

  // ---- recordes desta TV: { fase: [estrelas, dinheiro] }
  var rec = {}; try { rec = JSON.parse(localStorage.getItem('pz_rec')) || {}; } catch (e) { }
  function cenario() {                                     // fundo parado; com duas equipes, a mesma cozinha aparece nos dois lados
    var L = f.L, n = L.id; foto('fundo' + n, function (i) { if (f.L !== L) return; var c = $('fundo').getContext('2d'); if (!L.duelo) return c.drawImage(i, 0, 0); c.drawImage(i, 0, 0, 960, 1080); c.drawImage(i, 960, 0, 960, 1080); });
    foto((L.ilhas ? 'ilhas' : 'meio') + n); if (L.portao) foto('portao'); if (L.portas) foto('portas'); if (L.fiscal) foto('fiscal'); if (L.apagao) { foto('gerador'); foto('gato'); }
  }
  cenario();

  // ---- sala
  var rede, quem = {}, tec = {};                           // quem[uid] = contadores do celular
  function pessoa(b) { return EL.filter(function (e) { return e[0] === b; })[0] || EL[0]; }
  // nome de quem está com cada boneco
  var NM = {}; function chama(b) { return NM[b] || pessoa(b)[1]; } function nomeH(b) { return chama(b).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function recebe(uid, b) {
    var n = window.Sessao.limpaNome(b.nm), i = n.toLowerCase(), d = pessoa(b.b)[0]; if (n && f.ativos().concat(f.esp).some(function (x) { return x.uid !== uid && chama(x.b).toLowerCase() === i; })) return { erro: 'Já tem alguém com o nome ' + n + '. Escolha outro.' };
    var r = f.entra(uid, d); if (r.ok) NM[d] = n; return r;
  }
  function rosto(b, t) { var i = EL.indexOf(pessoa(b)); return '<span class="ros"><i style="background-position:' + i / (EL.length - 1) * 100 + '% 0"></i><u>' + t + '</u></span>'; }
  var ESTRELA = function (c) { return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l5 11 12 1.500-9 8 2.500 12L20 29.500 9.500 35.500 12 23.500l-9-8L15 14Z" fill="' + c + '" stroke="' + c + '" stroke-width="3" stroke-linejoin="round"/></svg>'; };
  // QR code no canto, pedido pelo administrador no meio da partida: some sozinho
  var qrT = 0; function canto(on) { clearTimeout(qrT); qrT = on ? setTimeout(function () { canto(false); }, 45000) : 0; $('canto').hidden = !on; }
  function sala() {
    if (f.etapa !== 'jogo') canto(false);
    var a = f.ativos(), fim = f.etapa === 'fim', jogo = f.etapa === 'jogo', livre = a.length > 0, D = !!f.L.duelo, pl = f.times ? f.times.map(function (t) { return t.din; }) : null;
    $('entra').hidden = $('menu').hidden = jogo && livre; $('hud').hidden = !jogo || D; $('duo').hidden = !jogo || !D; $('risco').hidden = !D; $('info').hidden = !jogo; $('info').className = D ? 'meio' : ''; if (!jogo || D) $('msg').hidden = true; if (jogo && livre) { $('menu').blur(); return; }
    $('est').hidden = !fim || D; $('tit').textContent = jogo ? 'Jogo em pausa' : fim ? (D ? (pl[0] === pl[1] ? 'Empate!' : P.EQ[pl[0] > pl[1] ? 0 : 1][0] + ' venceu!') : 'R$ ' + f.din) : a.length ? (D ? 'Duas equipes: ' + f.L.nome : 'Fase ' + f.L.id + ': ' + f.L.nome) : 'Pizzaria';
    if (fim && !D) { var e = f.estrelas(), M = f.metas(); $('est').innerHTML = [1, 2, 3].map(function (n) { return ESTRELA(n <= e ? '#ffb703' : '#dcd9ea'); }).join(''); }
    $('txt').textContent = jogo ? 'Todos saíram. Aponte a câmera para voltar ao jogo.' : fim && D ? f.times.map(function (t, i) { return P.EQ[i][0] + ': R$ ' + t.din + ', ' + t.feitas + (t.feitas === 1 ? ' pizza' : ' pizzas'); }).join('. ') + '.' : fim ? 'Fase ' + f.L.id + ', ' + f.L.nome + ': ' + f.feitas + (f.feitas === 1 ? ' pizza entregue.' : ' pizzas entregues.') + (e < 3 ? ' A próxima estrela vem com R$ ' + M[e] + '.' : '') : a.length ? f.L.desc + ' Modo ' + MODOS[f.modo].toLowerCase() + '.' : 'Aponte a câmera do celular para o código e escolha seu boneco.';
    var pr = fim ? f.premios() : [], cara = function (p) { return rosto(p.b, '<b>' + nomeH(p.b) + '</b>' + (p === a[0] ? 'administrador' : '')); };
    $('gente').innerHTML = pr.length ? pr.map(function (x) { return rosto(x[0], '<b>' + x[1] + '</b>' + nomeH(x[0])); }).join('') : D && a.length ? P.EQ.map(function (q, i) { return '<div class="eq"><h2 style="color:' + q[1] + '">' + q[0] + '</h2>' + (f.naEquipe(i).map(cara).join('') || '<p>Falta gente aqui</p>') + '</div>'; }).join('') : a.map(cara).join('');
  }
  function sai() { if (rede) rede.fecha().then(function () { location.href = '../'; }); else location.href = '../'; }
  $('menu').onclick = sai; var tMenu = null;
  function mostraMenu() { $('menu').hidden = false; $('menu').focus(); clearTimeout(tMenu); if (f.etapa === 'jogo' && $('entra').hidden) tMenu = setTimeout(function () { if (f.etapa === 'jogo') { $('menu').hidden = true; $('menu').blur(); } }, 6000); }
  // a partida acabou (ou todos saíram e ela parou): quem estava esperando entra
  function libera() { if (f.esp.length && (f.etapa !== 'jogo' || !f.ativos().length)) { f.libera(); sala(); } }
  function comeca() { if (!f.pode()) return; if (!MUS.src) MUS.q = (MUS.q + 1) % 3; f.comeca(); f.js.forEach(function (p) { p.c = null; }); sala(); }
  function estado(uid, o) {                                // contadores (a, d, cm) avisam cada toque, mesmo que um pacote se perca
    if (f.espera(uid) && quem[uid] && quem[uid].ss === o.ss) { quem[uid].pg = o.pg; return; } var dono = f.j(uid), k0 = f.casa(uid), p = k0 && k0.j(uid) || dono, q = quem[uid]; if (!dono) return; if (!q || q.ss !== o.ss) return;
    p.c = { x: o.x || 0, y: o.y || 0, u: o.u || 0 }; p.atraso = o.r || 0; q.pg = o.pg;
    if (f.modo === 'dificil') for (var n = Math.min(3, (o.a || 0) - q.a); n > 0; n--) if (k0) k0.aperta(uid); q.a = o.a || 0;
    if (o.d && o.d[0] !== q.dn) { q.dn = o.d[0]; if (f.modo === 'facil' && k0) k0.vai(uid, o.d[1]); }
    if (o.cm && o.cm[0] !== q.cm) {
      q.cm = o.cm[0]; var k = o.cm[1], x = o.cm[2]; if (k === 'eq') { f.troca(uid); return sala(); } if (f.ativos()[0] !== dono) return; if (k === 'qr') { if (f.etapa === 'jogo') canto(!qrT); return; } if (k === 'sai') return sai(); var par = f.etapa !== 'jogo';
      if (par && k === 'musica') { MUS.on = x === '1'; try { localStorage.setItem('pz_musica', x); } catch (e) { } } if (par && k === 'modo' && MODOS[x]) f.modo = x; if (par && k === 'fase') { f.etapa = 'sala'; f.fase(+x); cenario(); } if (par && k === 'comeca') return comeca(); if (!par && k === 'para') { f.etapa = 'sala'; f.times = null; f.reinicia(); } sala();
    }
  }
  // se a TV recarregar, os celulares voltam em qualquer ordem: a lista guardada devolve o administrador de antes
  function ordena(uid) { var O = window.Sessao.ordem; O(uid); if (f.etapa !== 'jogo') f.js.sort(function (a, b) { return O(a.uid) - O(b.uid); }); }      // quem chegou primeiro na sessão é o administrador, em todos os jogos
  if (window.Rede) {
    rede = window.Rede.TV({
      sala: function (cod) { var u = new URL('celular.html', location.href); u.search = '?sala=' + cod; var q = window.qrcode(0, 'M'); q.addData(u.href); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); $('cod').textContent = cod.slice(1); var ent = new URL('../entrar', location.href).href.replace(/^https?:\/\//, ''), q2 = window.qrcode(0, 'L'); q2.addData(u.href); q2.make(); $('canto').innerHTML = q2.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) + '<b>' + cod.slice(1) + '</b><span>' + ent + '</span>'; $('url').textContent = 'Ou abra ' + ent + ' e digite o código'; sala(); },
      entra: function (uid, b) { var r = recebe(uid, b); if (r.ok) { var c = b.c || [0, 0, 0]; if (!quem[uid] || quem[uid].ss !== b.ss) quem[uid] = { ss: b.ss, a: c[0], cm: c[1], dn: c[2] }; foto('b3_' + pessoa(b.b)[0]); ordena(uid); if (r.esp) (f.times || [f]).forEach(function (t) { t.diz(chama(b.b) + ' entra na próxima partida', 'pedido'); }); sala(); } return r; },
      saiu: function (uid) { f.sai(uid); delete quem[uid]; libera(); sala(); }, estado: estado
    });
    rede.abre().catch(function (e) { $('txt').textContent = e.message || 'Não consegui abrir a sala.'; });
  }
  // controle remoto: setas mostram o botão do menu. Teclado sem celular (treino): espaço começa, setas andam, espaço pega, X usa
  var SETA = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1 };
  addEventListener('keydown', function (e) {
    liga(); var lob = !$('entra').hidden, eu = f.j('teclado');
    if (lob && e.key === ' ' && !f.ativos().length) { f.entra('teclado', 'bigode'); foto('b3_bigode'); f.fase(1); comeca(); return e.preventDefault(); }
    if (e.key === 'Escape' || e.key === 'Backspace' || (SETA[e.key] && !eu)) { mostraMenu(); return e.preventDefault(); }
    if (!eu || document.activeElement === $('menu') && !$('menu').hidden) return;
    if (SETA[e.key]) { tec[e.key] = 1; e.preventDefault(); } else if (e.repeat) return; else if (e.key === 'Enter' || e.key === ' ') { f.aperta('teclado'); e.preventDefault(); } else if (e.key === 'x') tec.x = 1;
  });
  addEventListener('keyup', function (e) { delete tec[e.key]; }); addEventListener('pointerdown', liga);

  // ---- desenho
  var Q = 1, esc = document.createElement('canvas'), ec = esc.getContext('2d'); esc.width = 384; esc.height = 270; function tam(q) { Q = q; cv.width = 1920 * q; cv.height = 1080 * q; }
  function it(n, x, y, s) { var i = ITENS.indexOf(n); if (i < 0 || !img.itens) return; cx.drawImage(img.itens, (i % 5) * 150, Math.floor(i / 5) * 110, 150, 110, x - 75 * s, y - 62 * s, 150 * s, 110 * s); }
  function coisa(h, x, y, s) {
    if (h.t === 'bola') return it('bola', x, y, s); if (h.t === 'caixote') return it('caixote', x, y - 6 * s, s * .95); if (h.t === 'balde') return it(h.n > .5 ? 'balde_cheio' : 'balde', x, y - 4 * s, s * 1.1); if (h.t === 'ing') return it('ing_' + h.k, x, y, s); if (h.cx) return it('caixa', x, y - 6 * s, s); if (h.st === 'queimada') return it('queimada', x, y, s);
    it('massa', x, y, s); ['molho', 'queijo', 'calabresa', 'manjericao'].forEach(function (k) { if (h.ing.indexOf(k) >= 0) it(k, x, y, s); }); if (h.st === 'assada') it('assada', x, y, s);
  }
  function oval(x, y, a, b, c) { cx.fillStyle = c; cx.beginPath(); cx.ellipse(x, y, a, b, 0, 0, 7); cx.fill(); }
  function cantos(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
  function anel(x, y, p, cor) { cx.lineWidth = 11; cx.strokeStyle = '#ffffff'; cx.beginPath(); cx.arc(x, y, 26, 0, 7); cx.stroke(); cx.strokeStyle = cor; cx.beginPath(); cx.arc(x, y, 26, -1.571, -1.571 + 6.283 * p); cx.stroke(); }
  // só o primeiro nome cabe embaixo do boneco; se dois começam igual, vai o nome todo
  function curto(b) { var n = NM[b], g = function (x) { var w = x.split(' '); return w[0].length < 3 && w[1] ? w[0] + ' ' + w[1] : w[0]; }; if (!n) return ''; var c = g(n); return f.ativos().some(function (x) { return x.b !== b && NM[x.b] && g(NM[x.b]) === c; }) ? n : c; }
  function plaquinha(p) { var n = curto(p.b); if (!n) return; cx.font = '600 23px Outfit'; var w = cx.measureText(n).width + 24; cx.fillStyle = 'rgba(29,22,56,.82)'; cantos(p.x - w / 2, p.y + 13, w, 31, 15.5); cx.fill(); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.fillText(n, p.x, p.y + 36); }
  function gente(p) {
    var i = tem('b3_' + p.b), cor = pessoa(p.b)[2]; if (!i) foto('b3_' + p.b);
    oval(p.x, p.y, 42, 12, 'rgba(27,18,64,.2)'); cx.lineWidth = 6; cx.strokeStyle = cor; cx.beginPath(); cx.ellipse(p.x, p.y, 42, 11, 0, 0, 7); cx.stroke(); plaquinha(p); if (!i) return;
    if (p.cai > 0) { var a = Math.min(1, (1.1 - p.cai) * 6) * 1.45 * (p.cai < .25 ? p.cai * 4 : 1); cx.save(); cx.translate(p.x, p.y - 8); cx.rotate(p.ex < 0 ? a : -a); cx.drawImage(i, 0, 0, 160, 190, -80, -171, 160, 190); cx.restore(); for (var k = 0; k < 3; k++) { var g = p.cai * 7 + k * 2.1; oval(p.x + Math.cos(g) * 46, p.y - 92 + Math.sin(g) * 12, 8, 8, '#ffd43b'); } if (p.mao) coisa(p.mao, p.x, p.y - 100 - Math.sin(Math.min(1, p.cai) * 3.1) * 40, .6); return; }
    var lin = p.dir === 'frente' ? 0 : p.dir === 'lado' ? 1 : 2, col = (p.mao ? 3 : 0) + (p.passo ? [1, 0, 2, 0][Math.floor(p.passo) % 4] : 0), cos = lin === 2;
    if (p.mao && cos) coisa(p.mao, p.x, p.y - 62, .62);
    cx.save(); cx.translate(p.x, p.y); if (p.esq && lin === 1) cx.scale(-1, 1); cx.drawImage(i, col * 160, lin * 190, 160, 190, -80, -179, 160, 190); cx.restore();
    if (p.mao && !cos) coisa(p.mao, p.x + (lin === 1 ? (p.esq ? -12 : 12) : 0), p.y - 42, .66);
  }
  function balao(t, x, y, cor) { cx.font = '700 28px Outfit'; var w = cx.measureText(t).width + 40; x = Math.max(w / 2 + 10, Math.min(LG - 10 - w / 2, x)); cx.fillStyle = cor; cantos(x - w / 2, y - 44, w, 46, 23); cx.fill(); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.fillText(t, x, y - 11); }
  var LG = 1920;                                           // largura da cozinha que está sendo desenhada
  function desenha(t) {
    cx.setTransform(Q, 0, 0, Q, 0, 0); cx.clearRect(0, 0, 1920, 1080); if (!f.L.duelo) return cozinha(f, t, f.ativos());
    [0, 1].forEach(function (e) {
      var K = f.times ? f.times[e] : f; cx.save(); cx.setTransform(Q, 0, 0, Q, e * 960 * Q, 0); cx.beginPath(); cx.rect(0, 0, 960, 1080); cx.clip(); cx.scale(.8, .8);
      var at = f.times ? K.ativos() : f.naEquipe(e); if (!f.times) at.forEach(function (p, i) { var q = f.L.nasce[i % 4]; p.x = q[0]; p.y = q[1]; }); cozinha(K, t, at); cx.restore();
    });
  }
  function chave(L, q) {                                   // a comida da mesa é desenhada logo depois da bancada em que está
    if (!L.ilhas) return L.my + 130; var b = L.ilhas.filter(function (b) { return q[0] > b[0] && q[0] < b[0] + b[2] && q[1] >= b[1] && q[1] < b[1] + b[3]; })[0]; return b[1] + b[3] - 12 + .1;
  }
  function cozinha(K, t, at) {
    var L = K.L, i, o, jogo = f.etapa === 'jogo', B = L.H - 1080, folha = L.ilhas && tem('ilhas' + L.id), D = []; LG = L.W; if (!L.km) L.km = L.tm.map(function (q) { return chave(L, q); });
    if ((i = tem('fornos'))) K.fornos.forEach(function (o, n) { var e = !o ? 0 : o.t < P.ASSA ? 1 : 2, x = L.fornos[n] - 160; cx.drawImage(i, e * 320, 0, 320, 300, x, 106, 320, 300); if (o) { if (e === 2) coisa(o.z, x + 155, 296, .95); if (o.t < P.ASSA) anel(x + 262, 262, o.t / P.ASSA, '#ff922b'); else if (o.t < P.ASSA + P.QUEIMA) anel(x + 262, 262, 1 - (o.t - P.ASSA) / P.QUEIMA, o.t > P.ASSA + P.QUEIMA * .6 ? '#e0304a' : '#2fb866'); } });
    K.gots.forEach(function (g, n) { if (!g) return; var q = L.goteiras[n], r = g.r; if (r > 2) { oval(q[0], q[1], r, r * .45, 'rgba(80,170,235,.8)'); oval(q[0] - r * .55, q[1] + r * .2, r * .5, r * .26, 'rgba(80,170,235,.8)'); oval(q[0] - r * .25, q[1] - r * .12, r * .34, r * .08, 'rgba(255,255,255,.75)'); } });
    at.forEach(function (p) { D.push([p.y, function () { gente(p); }]); });
    if (L.ilhas) L.ilhas.forEach(function (b) { D.push([b[1] + b[3] - 12, function () { var x = Math.max(0, b[0] - 12), y = b[1] - 6; if (folha) cx.drawImage(folha, x, y, b[2] + 24, b[3] + 26, x, y, b[2] + 24, b[3] + 26); }]); });
    else D.push([L.my + 129, function () { var m = tem('meio' + L.id); if (m) L.blocos.forEach(function (b) { cx.drawImage(m, b[0] - 10, L.my - 6); }); if (K.portao && (o = tem('portao'))) cx.drawImage(o, L.portao[0] - 4, L.my - 6); }]);
    K.mesas.forEach(function (z, n) {
      if (!z && f.modo !== 'facil') return; var q = L.tm[n]; D.push([L.km[n], function () {
        if (f.modo === 'facil') { cx.font = '700 ' + (z ? 24 : 36) + 'px Outfit'; cx.textAlign = 'center'; cx.fillStyle = '#8f9ab8'; cx.fillText(n + 1, q[0] - (z ? 58 : 0), q[1] + (z ? -2 : 14)); }   // no fácil o celular diz "Mesa 3": a TV mostra qual é
        if (!z) return; coisa(z, q[0], q[1], 1); if (z.t === 'bola' && z.a > 0) anel(q[0], q[1] - 64, z.a, '#4b3fe0');
      }]);
    });
    Object.keys(K.falta).forEach(function (k) { var e = L.est[k], y = e.y === undefined ? 240 : e.v ? e.y - 8 : e.y, d = function () { vazio(k, e.x, y, t); }; if (e.y === undefined) d(); else D.push([chave(L, [e.x, e.y]), d]); });
    K.portas.forEach(function (x, n) { D.push([x ? 1050 : 0, function () { if ((o = tem('portas'))) cx.drawImage(o, x ? 0 : 160, 0, 160, 180, L.portas[n][0] - 10, 772, 160, 180); }]); });
    if (K.gato) D.push([K.gato.y + 71, function () { gato(K.gato, t); }]);
    if (K.fis.e && K.fis.e !== 'aviso') D.push([872, function () { var z = K.fis, c = z.e === 'olha' ? 3 : [1, 0, 2, 0][Math.floor(t / 130) % 4]; if ((o = tem('fiscal'))) { oval(z.x, 872, 44, 12, 'rgba(27,18,64,.25)'); cx.drawImage(o, c * 160, 0, 160, 190, z.x - 80, 693, 160, 190); } if (z.e === 'olha') balao('Hum…', z.x, 680, '#2f4a7a'); else if (z.e === 'sai') balao(z.ok ? 'Muito bem!' : 'Multa!', z.x, 680, z.ok ? '#1b7f4b' : '#c92a2a'); }]);
    D.push([1060 + B, function () {
      if (folha) cx.drawImage(folha, 0, L.H - 210, L.W, 210, 0, L.H - 210, L.W, 210); else if ((o = tem('baixo'))) cx.drawImage(o, 50 + L.gx, 844);
      if ((o = tem('telefone'))) { cx.save(); cx.translate(L.pos.telefone[0] + 2, 900 + B); if (K.tocando) cx.rotate(Math.sin(t / 28) * .09); cx.drawImage(o, -62, -62); cx.restore(); }
    }]);
    K.gots.forEach(function (g, n) { if (!g) return; var q = L.goteiras[n]; D.push([q[1], function () { if (g.balde) { it(g.balde.n > .5 ? 'balde_cheio' : 'balde', q[0], q[1] - 34, 1.15); if (!g.fim) anel(q[0] + 62, q[1] - 40, g.balde.n, '#4d8be8'); } if (!g.fim) { var k = (t / 620 + n * .37) % 1, y = q[1] - 330 + (g.balde ? 268 : 326) * k * k; cx.fillStyle = '#5bb8f0'; cx.beginPath(); cx.moveTo(q[0], y - 17); cx.quadraticCurveTo(q[0] + 13, y, q[0], y + 8); cx.quadraticCurveTo(q[0] - 13, y, q[0], y - 17); cx.fill(); } }]); });
    var gx = L.pos.gerador ? L.pos.gerador[0] : 1821, gy = L.pos.gerador ? 880 + B : 730;
    if (L.apagao) D.push([L.pos.gerador ? 1061 + B : 890, function () { if ((o = tem('gerador'))) cx.drawImage(o, K.luz.on ? 0 : 210, 0, 210, 180, gx - 105, gy, 210, 180); if (!K.luz.on && K.luz.g > 0) anel(gx, gy - 30, K.luz.g, '#ffc93d'); }]);
    D.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (a) { a[1](); });
    if (!jogo) { K.breu = 0; return; }
    K.breu = (K.breu || 0) + ((K.luz.on ? 0 : 1) - (K.breu || 0)) * .12; if (K.breu > .02) escuro(K, t, at, gx, gy + 90);
    at.forEach(function (p) {
      if (p.rota && p.rota.l.length) { var q = p.rota.l[p.rota.l.length - 1]; cx.lineWidth = 6; cx.strokeStyle = pessoa(p.b)[2]; cx.beginPath(); cx.ellipse(q[0], q[1], 34 + Math.sin(t / 120) * 4, 11, 0, 0, 7); cx.stroke(); }
      if (p.msg) return balao(p.msg.t, p.x, p.y - 190, p.msg.k === 'ruim' ? '#c92a2a' : '#4b3fe0'); if (at.length > 3 || L.duelo || !p.dica) return;                // com muita gente, a dica fica só no celular
      var tx = p.dica.u ? p.dica.u[0] : p.dica.p ? p.dica.p[0] : ''; if (tx && !p.faz) balao(tx, p.x, p.y + 70, '#4b3fe0');
    });
  }
  function vazio(k, x, y, t) {                             // ingrediente que acabou: pote vazio e um aviso pulsando
    if (k === 'molho') oval(x, y + 26, 40, 11.5, '#56607a'); else { cx.fillStyle = '#56607a'; cantos(x - 42, y + 10, 84, 45, 8); cx.fill(); }
    var r = 23 + Math.sin(t / 130) * 3; oval(x, y + 24, r, r, '#e0304a'); cx.fillStyle = '#fff'; cx.font = '700 34px Outfit'; cx.textAlign = 'center'; cx.fillText('!', x, y + 36);
  }
  function gato(g, t) { var i = tem('gato'), y = g.y + 18; if (!i) return; cx.save(); cx.translate(g.x, y); if (Math.abs(g.t) < .01 || g.e === 'foge') cx.translate(0, -Math.abs(Math.sin(t / 70)) * 16); if (!g.esq) cx.scale(-1, 1); cx.drawImage(i, -72, -124); cx.restore(); if (g.leva) coisa(g.leva, g.x, y - 60, .55); }
  // apagão: camada escura em baixa resolução, com um furo de luz em cada pessoa
  function escuro(K, t, at, gx, gy) {
    var L = K.L;
    var k = .2; ec.globalCompositeOperation = 'source-over'; ec.clearRect(0, 0, 384, 270); ec.fillStyle = 'rgba(8,8,36,' + (.93 * K.breu).toFixed(3) + ')'; ec.fillRect(0, 0, L.W * k, L.H * k); ec.globalCompositeOperation = 'destination-out';
    function luz(x, y, r, a) { var g = ec.createRadialGradient(x * k, y * k, r * k * .35, x * k, y * k, r * k); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); ec.fillStyle = g; ec.fillRect((x - r) * k, (y - r) * k, 2 * r * k, 2 * r * k); }
    at.forEach(function (p) { luz(p.x, p.y - 80, 250 + Math.sin(t / 300 + p.x) * 6, 1); }); K.fornos.forEach(function (o, n) { luz(L.fornos[n], 280, o && o.t < P.ASSA ? 260 : 170, .85); }); luz(gx, gy, 190 + Math.sin(t / 160) * 26, .95); if (K.tocando) luz(L.pos.telefone[0], 890 + L.H - 1080, 130, .8); if (K.gato) luz(K.gato.x, K.gato.y - 30, 100, .7);
    cx.imageSmoothingEnabled = true; cx.drawImage(esc, 0, 0, L.W * k, L.H * k, 0, 0, L.W, L.H);
  }

  // ---- textos da tela (só mexe quando muda)
  var ult = {}, SAB = Object.keys(P.SABOR), TEL = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 4l7 1 2 8-5 4q3 7 10 10l4-5 8 2 1 7q-1 5-6 5Q8 33 4 10q0-5 5-6Z" fill="#fff"/></svg>';
  function poe(id, h) { if (ult[id] !== h) { ult[id] = h; $(id).innerHTML = h; } }
  function ing(k) { return '<s style="background-position:' + ['molho', 'queijo', 'calabresa', 'cebola', 'azeitona', 'manjericao'].indexOf(k) * 20 + '% 0"></s>'; }
  function cor(n) { return P.CORES[n % P.CORES.length]; }
  function pedidos(K, id) {
    poe(id, K.pedidos.map(function (q) { var p = q.p / P.PACIENCIA, n = '<em style="background:' + cor(q.n) + '">' + q.n + '</em>', b = '<i><b style="width:' + Math.round(p * 50) * 2 + '%;background:' + (p > .55 ? '#2fb866' : p > .25 ? '#ffb703' : '#f0353b') + '"></b></i>'; return q.ok ? '<div class="ped' + (q.mudou && K.t - q.mudou < 6 ? ' mudou' : '') + '">' + n + '<div class="pz" style="background-position:' + SAB.indexOf(q.s) * 25 + '% 0"></div><div><strong>' + q.s.charAt(0).toUpperCase() + q.s.slice(1) + '</strong><div class="ings">' + P.SABOR[q.s].map(ing).join('') + '</div></div>' + b + '</div>' : '<div class="ped toca">' + n + TEL + '<div><strong>Atenda!</strong></div>' + b + '</div>'; }).join(''));
  }
  function recado(K, id) { var m = K.msg; $(id).hidden = !m; if (m) { if ($(id).className !== m.k) $(id).className = m.k; poe(id, m.t); } }
  function textos() {
    if (f.etapa !== 'jogo') return; var K = f.times ? f.times[0] : f, r = Math.ceil(K.resta), rel = Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2);
    if (f.times) { f.times.forEach(function (T, e) { pedidos(T, 'peds' + e); poe('din' + e, P.EQ[e][0] + ' <b>R$ ' + T.din + '</b>'); recado(T, 'msg' + e); }); poe('tempo2', rel); $('tempo2').className = r <= 15 ? 'fim' : ''; }
    else { pedidos(f, 'peds'); var c = f.pedidos.length > 3 ? 'n' + f.pedidos.length : ''; if ($('peds').className !== c) $('peds').className = c; poe('din', 'R$ ' + f.din); poe('tempo', rel); $('tempo').className = r <= 15 ? 'fim' : ''; recado(f, 'msg'); }
    var at = f.ativos().filter(function (p) { return p.uid !== 'teclado'; }), ms = Math.max.apply(null, at.map(function (p) { var k = f.casa(p.uid), z = k && k.j(p.uid); return z && z.atraso || 0; }).concat(0)), d = rede ? rede.diretos(at.map(function (p) { return p.uid; })) : 0;
    if (f.times) poe('info', ac && ac.state !== 'running' ? 'Seta: ligar som' : 'atraso ' + ms + ' ms'); else poe('info', !at.length ? 'Teclado' : (d === at.length ? 'Ligação direta' : d + ' de ' + at.length + ' com ligação direta') + (ms ? ' · atraso ' + ms + ' ms' : '') + (ac && ac.state !== 'running' ? ' · aperte uma seta na TV para ligar o som' : ''));
  }
  var a0 = 0, soma = 0, qd = 0, n = 0, lentos = 0;
  function quadro(t) {
    requestAnimationFrame(quadro); var dt = Math.min(.05, (t - a0) / 1000 || .016); if (a0) { soma += t - a0; qd++; } a0 = t;
    if (qd === 90) { if (soma / qd > 24 && Q > .5 && document.visibilityState === 'visible' && ++lentos > 1) { tam(Q > .7 ? .667 : .5); lentos = 0; } window.__fps = Math.round(1000 * qd / soma); soma = qd = 0; }   // TV lenta: desenha com menos pontos
    f.ativos().forEach(function (p) { var k = f.casa(p.uid); p = k && k.j(p.uid) || p; if (p.uid === 'teclado') p.c = { x: (tec.ArrowRight ? 1 : 0) - (tec.ArrowLeft ? 1 : 0), y: (tec.ArrowDown ? 1 : 0) - (tec.ArrowUp ? 1 : 0), u: tec.x ? 1 : 0 }; else if (rede && rede.parado(p.uid)) p.c = null; });
    var antes = f.etapa; f.anda(dt); musica(); if (antes === 'jogo' && f.etapa === 'fim' && f.L.duelo) sala(); else if (antes === 'jogo' && f.etapa === 'fim') { var v = rec[f.L.id] || [0, 0]; rec[f.L.id] = [Math.max(v[0], f.estrelas()), Math.max(v[1], f.din)]; try { localStorage.setItem('pz_rec', JSON.stringify(rec)); } catch (e) { } sala(); }
    libera(); desenha(t); if (++n % 4 === 0) textos();
    if (rede) f.ativos().concat(f.esp).forEach(function (p) { var v = f.ve(p.uid); v.qr = qrT ? 1 : 0; if (f.etapa !== 'jogo') v.nm = NM; if (f.etapa !== 'jogo') { v.rec = rec; v.mu = MUS.on ? 1 : 0; } rede.envia(p.uid, v, quem[p.uid] ? quem[p.uid].pg : 0); });
  }
  requestAnimationFrame(quadro);
})();
