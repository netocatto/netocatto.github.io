// Fase de teste 2 (sexta à noite): regras puras (sem tela nem rede). Mundo de 1920x1080.
(function (G) {
  var VEL = 440, ALC = 72, CURVA = 95;
  var SABOR = { mussarela: ['molho', 'queijo'], marguerita: ['molho', 'queijo', 'manjericao'], calabresa: ['molho', 'queijo', 'calabresa', 'cebola'], vegetariana: ['molho', 'queijo', 'cebola', 'azeitona', 'manjericao'], 'da casa': ['molho', 'queijo', 'calabresa', 'azeitona'] };
  var ORDEM = ['mussarela', 'marguerita', 'calabresa'];     // os três primeiros pedidos ensinam; depois é sorteio
  var NOME = { molho: 'molho', queijo: 'queijo', calabresa: 'calabresa', cebola: 'cebola', azeitona: 'azeitona', manjericao: 'manjericão' };
  var ASSA = 8, QUEIMA = 14, ABRE = 1.2, PACIENCIA = 130, TEMPO = 240, META = [100, 200, 320];
  // Corredores: o boneco só anda neles. [y, x inicial, x final] e [x, y inicial, y final]. Cada corredor deitado serve a uma fileira.
  var HOR = [[405, 120, 1650], [690, 400, 1500], [868, 150, 1500]], VER = [[400, 405, 868], [950, 405, 868], [1500, 405, 868]];
  var EST = {};
  function est(id, tipo, x, y0, y1, l, pontos, o) { var e = { id: id, tipo: tipo, x: x, r: [x - l, y0, x + l, y1], pontos: pontos }; for (var k in o || {}) e[k] = o[k]; EST[id] = e; }
  est('massa', 'massa', 120, 244, 356, 66, [[120, 405]], { ty: 200 });
  [['molho', 270], ['queijo', 420], ['calabresa', 570], ['cebola', 720], ['azeitona', 870], ['manjericao', 1020]].forEach(function (a) { est(a[0], 'ing', a[1], 244, 356, 66, [[a[1], 405]], { k: a[0], ty: 200 }); });
  est('forno1', 'forno', 1320, 200, 365, 130, [[1320, 405]], { i: 0, ty: 130 }); est('forno2', 'forno', 1650, 200, 365, 130, [[1650, 405]], { i: 1, ty: 130 });
  [600, 780, 1120, 1300].forEach(function (x, i) { est('mesa' + (i + 1), 'mesa', x, 534, 626, 80, [[x, 690]], { i: i, ty: 560 }); });
  est('telefone', 'telefone', 150, 914, 1080, 70, [[150, 868]], { ty: 868 }); est('caixas', 'caixas', 431, 914, 1080, 110, [[431, 868]], { ty: 876 });
  est('entrega', 'entrega', 785, 914, 1080, 140, [[785, 868]], { ty: 884 }); est('lixeira', 'lixeira', 1200, 912, 962, 70, [[1200, 868]], {});

  // menor caminho pelos corredores: nós = cruzamentos, pontas, saída e chegada
  function caminho(de, ate) {
    var P = [de, ate], i, j; HOR.forEach(function (h) { P.push([h[1], h[0]], [h[2], h[0]]); VER.forEach(function (v) { if (v[0] >= h[1] && v[0] <= h[2] && h[0] >= v[1] && h[0] <= v[2]) P.push([v[0], h[0]]); }); });
    function liga(a, b) { return HOR.some(function (h) { return Math.abs(a[1] - h[0]) < 1 && Math.abs(b[1] - h[0]) < 1; }) || VER.some(function (v) { return Math.abs(a[0] - v[0]) < 1 && Math.abs(b[0] - v[0]) < 1; }); }
    var d = P.map(function () { return 1e9; }), vem = [], feito = []; d[0] = 0;
    for (;;) { var m = -1; for (i = 0; i < P.length; i++) if (!feito[i] && d[i] < 1e9 && (m < 0 || d[i] < d[m])) m = i; if (m < 0) return null; if (m === 1) break; feito[m] = 1; for (j = 0; j < P.length; j++) if (!feito[j] && liga(P[m], P[j])) { var g = d[m] + Math.abs(P[m][0] - P[j][0]) + Math.abs(P[m][1] - P[j][1]) + 1; if (g < d[j]) { d[j] = g; vem[j] = m; } } }
    var l = []; for (i = 1; i; i = vem[i]) l.unshift(P[i]); return l;
  }
  // um passo de até "n" px pelos corredores; devolve [dx, dy] andados. Perto de um cruzamento, vira sozinho.
  function passo(p, ix, iy, n) {
    var eixos = Math.abs(ix) >= Math.abs(iy) ? ['x', 'y'] : ['y', 'x'], forte = Math.max(Math.abs(ix), Math.abs(iy)), k, r;
    for (k = 0; k < 2; k++) {
      var e = eixos[k], o = e === 'x' ? 'y' : 'x', v = e === 'x' ? ix : iy; if (Math.abs(v) < (k ? .35 * forte : .01)) continue; var s = v < 0 ? -1 : 1, faixas = e === 'x' ? HOR : VER, melhor = null;
      faixas.forEach(function (f) { var longe = Math.abs(p[o] - f[0]), resta = s > 0 ? f[2] - p[e] : p[e] - f[1]; if (p[e] < f[1] - 1 || p[e] > f[2] + 1) return; if (longe > CURVA || resta < 1) return; if (longe > .5 && !(e === 'x' ? VER : HOR).some(function (c) { return Math.abs(p[e] - c[0]) < .6 && p[o] >= c[1] - 1 && p[o] <= c[2] + 1 && f[0] >= c[1] && f[0] <= c[2]; })) return; if (!melhor || longe < melhor[0]) melhor = [longe, f[0], resta]; });
      if (!melhor) continue; r = { x: 0, y: 0 };
      if (melhor[0] > .5) r[o] = Math.sign(melhor[1] - p[o]) * Math.min(n, melhor[0]); else { p[o] = melhor[1]; r[e] = s * Math.min(n, melhor[2]); }
      p.x += r.x; p.y += r.y; return [r.x, r.y];
    }
    return null;
  }

  function Fase(som) {
    this.som = som || function () { }; this.modo = 'dificil'; this.etapa = 'sala'; this.msgN = 0; this.t = 0; this.reinicia();
  }
  var F = Fase.prototype;
  F.reinicia = function () {
    this.p = { x: 950, y: 690, vx: 0, vy: 0, dir: 'frente', esq: false, passo: 0, mao: null }; this.mesas = [null, null, null, null]; this.fornos = [null, null]; this.pedidos = []; this.prox = 1.5; this.num = 0; this.din = 0; this.feitas = 0; this.perdidos = 0; this.resta = TEMPO; this.dica = {}; this.msg = null; this.rota = null; this.uso = 0; this.alvo = null; this.tocando = false;
  };
  F.comeca = function () { this.reinicia(); this.etapa = 'jogo'; this.diz('Valendo! Atenda o telefone', 'pedido'); this.som('pronto'); };
  F.estrelas = function () { var d = this.din; return META.filter(function (m) { return d >= m; }).length; };
  F.diz = function (t, tipo) { this.msg = { n: ++this.msgN, t: t, k: tipo || '', ate: this.t + 2.6 }; };
  F.perto = function () {
    var p = this.p, m = null, ms = 1e9; for (var id in EST) {
      var e = EST[id], r = e.r, cx = Math.max(r[0], Math.min(p.x, r[2])), cy = Math.max(r[1], Math.min(p.y, r[3])), d = Math.hypot(p.x - cx, p.y - cy); if (d > ALC) continue;
      var s = d + Math.abs(p.x - e.x) * .25 - (this.alvo === id ? 10 : 0); if (s < ms) { ms = s; m = e; }
    } return m;
  };
  // o que dá para fazer numa estação: { p: [texto, função], u: [texto, função ou 'abrir'] }
  F.acoes = function (e) {
    var s = this, p = this.p, h = p.mao, o = {}, pz = h && h.t === 'pizza' ? h : null;
    var poe = function (z, k) { if (z.st !== 'crua') return s.diz('Essa já foi ao forno', 'ruim'); if (z.ing.indexOf(k) >= 0) return s.diz('Já tem ' + NOME[k], 'ruim'); if (k !== 'molho' && z.ing.indexOf('molho') < 0) return s.diz('Primeiro o molho', 'ruim'); z.ing.push(k); s.som('poe'); return true; };
    if (e.tipo === 'massa' && !h) o.p = ['Pegar massa', function () { p.mao = { t: 'bola' }; s.som('pega'); }];
    else if (e.tipo === 'ing') {
      if (!h) o.p = ['Pegar ' + NOME[e.k], function () { p.mao = { t: 'ing', k: e.k }; s.som('pega'); }];
      else if (pz && pz.st === 'crua' && pz.ing.indexOf(e.k) < 0) o.p = ['Pôr ' + NOME[e.k], function () { poe(pz, e.k); }];
      else if (h.t === 'ing' && h.k === e.k) o.p = ['Devolver', function () { p.mao = null; s.som('poe'); }];
    } else if (e.tipo === 'mesa') {
      var m = this.mesas[e.i];
      if (h && !m) o.p = ['Pôr na mesa', function () { s.mesas[e.i] = h; p.mao = null; s.som('poe'); }];
      else if (h && h.t === 'ing' && m && m.t === 'pizza') o.p = ['Pôr ' + NOME[h.k], function () { if (poe(m, h.k)) p.mao = null; }];
      else if (h && h.t === 'ing' && m && m.t === 'bola') o.p = ['Abra a massa antes', function () { s.diz('Abra a massa antes', 'ruim'); }];
      else if (!h && m) { if (m.t === 'bola') o.u = ['Abrir massa', 'abrir']; o.p = [m.t === 'pizza' ? 'Pegar pizza' : m.t === 'bola' ? 'Pegar massa' : 'Pegar ' + NOME[m.k], function () { p.mao = m; s.mesas[e.i] = null; s.som('pega'); }]; }
    } else if (e.tipo === 'forno') {
      var f = this.fornos[e.i];
      if (pz && pz.st === 'crua' && !f) o.p = ['Pôr no forno', function () { if (pz.ing.length < 2) return s.diz(pz.ing.length ? 'Falta o queijo' : 'Falta o molho', 'ruim'); s.fornos[e.i] = { z: pz, t: 0 }; p.mao = null; s.som('forno'); }];
      else if (!h && f) o.p = [f.t < ASSA ? 'Ainda está assando' : 'Tirar do forno', function () { if (f.t < ASSA) return s.diz('Ainda está assando', 'ruim'); p.mao = f.z; s.fornos[e.i] = null; s.som('pega'); }];
    } else if (e.tipo === 'caixas' && pz && !pz.cx && pz.st !== 'crua') o.p = ['Pôr na caixa', function () { if (pz.st === 'queimada') return s.diz('Queimou! Jogue no lixo', 'ruim'); pz.cx = true; s.som('poe'); }];
    else if (e.tipo === 'entrega' && pz) o.p = ['Entregar', function () { s.entrega(pz); }];
    else if (e.tipo === 'lixeira' && h) o.p = ['Jogar fora', function () { p.mao = null; s.som('lixo'); }];
    else if (e.tipo === 'telefone' && this.tocando) { var at = function () { var q = s.pedidos.filter(function (x) { return !x.ok; })[0]; if (!q) return; q.ok = true; s.tocando = s.pedidos.some(function (x) { return !x.ok; }); s.som('pega'); s.diz('Pedido ' + q.n + ': ' + q.s, 'pedido'); }; o.p = ['Atender', at]; }
    return o;
  };
  F.entrega = function (z) {
    if (!z.cx) return this.diz(z.st === 'crua' ? 'Essa ainda está crua' : 'Falta pôr na caixa', 'ruim');
    var q = this.pedidos.filter(function (x) { var r = SABOR[x.s]; return x.ok && r.length === z.ing.length && r.every(function (k) { return z.ing.indexOf(k) >= 0; }); }).sort(function (a, b) { return a.p - b.p; })[0];
    this.p.mao = null; if (!q) { this.din = Math.max(0, this.din - 10); this.som('erro'); return this.diz('Ninguém pediu essa pizza', 'ruim'); }
    var g = Math.round(20 * q.p / PACIENCIA); this.din += 40 + g; this.feitas++; this.pedidos.splice(this.pedidos.indexOf(q), 1); this.som('dinheiro'); this.diz('Entregue! R$ 40 + R$ ' + g + ' de gorjeta', 'bom');
  };
  F.aperta = function () { if (this.etapa !== 'jogo') return; var e = this.perto(); if (!e) return; var a = this.acoes(e); if (a.p) a.p[1](); else if (a.u && a.u[1] !== 'abrir') a.u[1](); };
  F.vai = function (id) {                                  // controle 3: anda sozinho e faz a ação
    var e = EST[id]; if (!e || this.etapa !== 'jogo') return; var p = this.p, m = null, ml = 1e9;
    e.pontos.forEach(function (q) { var c = caminho([p.x, p.y], q); if (!c) return; var l = 0, a = [p.x, p.y]; c.forEach(function (b) { l += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; }); if (l < ml) { ml = l; m = c; } });
    if (m) this.rota = { id: id, l: m };
  };
  F.anda = function (dt, c) {
    c = c || { x: 0, y: 0, u: 0 }; this.t += dt; if (this.etapa !== 'jogo') return; var p = this.p, s = this, ix = c.x || 0, iy = c.y || 0, m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; m = 1; }
    if (m > .05) this.rota = null; var abre = !!c.u;
    var x0 = p.x, y0 = p.y;
    if (this.rota) {
      var r = this.rota, falta = VEL * dt;
      while (r.l.length && falta > 0) { var q = r.l[0], dx = q[0] - p.x, dy = q[1] - p.y, d = Math.hypot(dx, dy); if (d <= falta) { p.x = q[0]; p.y = q[1]; falta -= d; r.l.shift(); } else { p.x += dx / d * falta; p.y += dy / d * falta; falta = 0; } }
      if (!r.l.length && p.x === x0 && p.y === y0) { var ac = this.acoes(EST[r.id]); if (ac.u && ac.u[1] === 'abrir') abre = r.fez = true; else { this.rota = null; if (!r.fez && ac.p) { this.vira(EST[r.id]); ac.p[1](); } } }
    } else if (m > .05) { var n = VEL * (.35 + .65 * m) * dt; while (n > .01) { var t = Math.min(4, n); if (!passo(p, ix, iy, t)) break; n -= t; } }
    p.vx = (p.x - x0) / dt; p.vy = (p.y - y0) / dt;
    if (m > .05 && !p.vx && !p.vy && Math.abs(iy) > Math.abs(ix)) { p.dir = iy < 0 ? 'costas' : 'frente'; }   // sem saída: só olha para lá
    var vel = Math.hypot(p.vx, p.vy); if (vel > 30) { p.passo += vel * dt / 62; if (Math.abs(p.vx) > Math.abs(p.vy) * .8) { p.dir = 'lado'; p.esq = p.vx < 0; } else p.dir = p.vy < 0 ? 'costas' : 'frente'; } else p.passo = 0;
    if (this.msg && this.t > this.msg.ate) this.msg = null;
    this.resta -= dt; if (this.resta <= 0) { this.resta = 0; this.etapa = 'fim'; this.rota = null; this.uso = 0; this.tocando = false; this.msg = null; p.vx = p.vy = p.passo = 0; this.som('dinheiro'); return; }
    if (this.resta < 10 && Math.floor(this.resta) !== Math.floor(this.resta + dt)) this.som('tique');
    var e = this.perto(); this.alvo = e ? e.id : null; this.dica = e ? this.acoes(e) : {};
    if (abre && vel < 60 && this.dica.u && this.dica.u[1] === 'abrir') { this.vira(e); this.uso += dt / ABRE; if (this.uso >= 1) { this.uso = 0; this.mesas[e.i] = { t: 'pizza', ing: [], st: 'crua' }; this.som('pronto'); } } else if (!abre || !this.dica.u) this.uso = 0;
    this.fornos.forEach(function (f, i) { if (!f) return; var a = f.t; f.t += dt; if (a < ASSA && f.t >= ASSA) { f.z.st = 'assada'; s.som('forno_ok'); s.diz('Pizza pronta no forno ' + (i + 1), 'bom'); } if (a < ASSA + QUEIMA && f.t >= ASSA + QUEIMA) { f.z.st = 'queimada'; s.som('erro'); s.diz('Queimou a pizza do forno ' + (i + 1), 'ruim'); } });
    this.pedidos.slice().forEach(function (q) { q.p -= dt; if (q.p <= 0) { s.pedidos.splice(s.pedidos.indexOf(q), 1); s.tocando = s.pedidos.some(function (x) { return !x.ok; }); s.perdidos++; s.som('erro'); s.diz('O cliente ' + q.n + ' desistiu', 'ruim'); } });
    this.prox -= dt; if (this.prox <= 0 && this.pedidos.length < 3) { var L = Object.keys(SABOR); this.pedidos.push({ n: ++this.num, s: ORDEM[this.num - 1] || L[Math.floor(Math.random() * L.length)], p: PACIENCIA, ok: false }); this.tocando = true; this.prox = 26; }
    if (this.tocando && Math.floor(this.t / 2.4) !== Math.floor((this.t - dt) / 2.4)) this.som('toca');
  };
  F.vira = function (e) { var p = this.p, cy = (e.r[1] + e.r[3]) / 2; p.dir = cy < p.y ? 'costas' : 'frente'; };
  F.ve = function () {                                     // o que o celular precisa saber
    var d = this.dica || {}, ms = this.mesas.map(function (m) { return !m ? '' : m.t === 'pizza' ? 'pizza' : m.t === 'bola' ? 'massa' : NOME[m.k]; });
    return { d: [d.p ? d.p[0] : '', d.u ? d.u[0] : ''], a: this.alvo, r: this.rota ? this.rota.id : null, m: this.p.mao ? desc(this.p.mao) : '', pd: this.pedidos.map(function (q) { return [q.n, q.ok ? q.s : '', Math.round(q.p / PACIENCIA * 20) / 20]; }), g: this.msg ? [this.msg.n, this.msg.t, this.msg.k] : null, et: this.etapa, md: this.modo, tp: Math.ceil(this.resta), es: this.estrelas(), np: this.feitas, ms: ms, f: this.fornos.map(function (f) { return !f ? 0 : f.t < ASSA ? 1 : f.t < ASSA + QUEIMA ? 2 : 3; }), tl: this.tocando, din: this.din };
  };
  function desc(h) { return h.t === 'bola' ? 'massa' : h.t === 'ing' ? NOME[h.k] : h.st === 'queimada' ? 'pizza queimada' : h.cx ? 'pizza na caixa' : h.st === 'assada' ? 'pizza assada' : h.ing.length ? 'pizza crua com ' + h.ing.map(function (k) { return NOME[k]; }).join(', ') : 'massa aberta'; }
  G.Fase = Fase; G.PIZZA = { CORES: ['#4b3fe0', '#c2255c', '#1b7f4b', '#b4460f', '#0b6472', '#7a2fb5'], EST: EST, NOME: NOME, META: META, TEMPO: TEMPO, ASSA: ASSA, QUEIMA: QUEIMA, PACIENCIA: PACIENCIA, SABOR: SABOR, HOR: HOR, VER: VER, caminho: caminho };
})(typeof window !== 'undefined' ? window : globalThis);
