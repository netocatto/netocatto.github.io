// Cozinha de teste: regras puras (sem tela nem rede). Mundo de 1920x1080.
(function (G) {
  var R = 27, VEL = 440, ALC = 64;
  var SABOR = { mussarela: ['molho', 'queijo'], calabresa: ['molho', 'queijo', 'calabresa'], marguerita: ['molho', 'queijo', 'manjericao'] };
  var NOME = { molho: 'molho', queijo: 'queijo', calabresa: 'calabresa', manjericao: 'manjericão' };
  var ASSA = 8, QUEIMA = 12, ABRE = 1.2, PACIENCIA = 150;
  var PAREDES = [[0, 0, 946, 312], [0, 0, 1920, 205], [1175, 0, 1465, 365], [1505, 0, 1795, 365], [548, 594, 1352, 686], [58, 914, 962, 1080], [1136, 912, 1226, 962], [1832, 670, 1920, 712]];
  var EST = {};
  function est(id, tipo, x, y0, y1, l, pontos, o) { var e = { id: id, tipo: tipo, x: x, r: [x - l, y0, x + l, y1], pontos: pontos }; for (var k in o || {}) e[k] = o[k]; EST[id] = e; }
  est('massa', 'massa', 130, 200, 312, 80, [[130, 345]], { ty: 200 });
  [['molho', 310], ['queijo', 490], ['calabresa', 670], ['manjericao', 850]].forEach(function (a) { est(a[0], 'ing', a[1], 200, 312, 80, [[a[1], 345]], { k: a[0], ty: 200 }); });
  est('forno1', 'forno', 1320, 200, 365, 130, [[1320, 398]], { i: 0, ty: 130 }); est('forno2', 'forno', 1650, 200, 365, 130, [[1650, 398]], { i: 1, ty: 130 });
  [650, 850, 1050, 1250].forEach(function (x, i) { est('mesa' + (i + 1), 'mesa', x, 594, 686, 90, [[x, 718], [x, 562]], { i: i, ty: 560 }); });
  est('telefone', 'telefone', 150, 914, 1080, 70, [[150, 882]], { ty: 868 }); est('caixas', 'caixas', 431, 914, 1080, 110, [[431, 882]], { ty: 876 });
  est('entrega', 'entrega', 785, 914, 1080, 140, [[785, 882]], { ty: 884 }); est('lixeira', 'lixeira', 1181, 912, 962, 45, [[1181, 994], [1181, 880], [1100, 938], [1262, 938]], { ty: 862 });
  var MOEDAS = [[230, 470], [1010, 470], [1650, 480], [1450, 650], [1720, 960], [1330, 990], [450, 790], [1010, 790]];

  function bate(x, y) { if (x < 45 || x > 1875 || y > 1045) return true; for (var i = 0; i < PAREDES.length; i++) { var p = PAREDES[i], dx = x - Math.max(p[0], Math.min(x, p[2])), dy = y - Math.max(p[1], Math.min(y, p[3])); if (dx * dx + dy * dy < R * R) return true; } return false; }
  function livre(a, b) { var d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 12); for (var i = 1; i < n; i++) if (bate(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; }
  // caminho numa grade de 40 px, depois esticado em linhas retas
  function caminho(de, ate) {
    if (livre(de, ate)) return [ate];
    var C = 40, W = 48, H = 27, k = function (i, j) { return j * W + i; }, c = function (i, j) { return [i * C + 20, j * C + 20]; };
    function perto(p) { var m = null, md = 1e9; for (var j = 0; j < H; j++) for (var i = 0; i < W; i++) { var q = c(i, j), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < md && d < 130 && !bate(q[0], q[1]) && livre(p, q)) { md = d; m = [i, j]; } } return m; }
    var a = perto(de), b = perto(ate); if (!a || !b) return null;
    var dist = {}, vem = {}, ab = [[0, a[0], a[1]]]; dist[k(a[0], a[1])] = 0;
    while (ab.length) {
      ab.sort(function (p, q) { return q[0] - p[0]; }); var n = ab.pop(), i = n[1], j = n[2]; if (i === b[0] && j === b[1]) break;
      for (var dx = -1; dx < 2; dx++) for (var dy = -1; dy < 2; dy++) {
        var x = i + dx, y = j + dy; if ((!dx && !dy) || x < 0 || y < 0 || x >= W || y >= H) continue; var q = c(x, y); if (bate(q[0], q[1]) || !livre(c(i, j), q)) continue;
        var g = dist[k(i, j)] + (dx && dy ? 1.42 : 1); if (dist[k(x, y)] !== undefined && dist[k(x, y)] <= g) continue; dist[k(x, y)] = g; vem[k(x, y)] = [i, j]; ab.push([g + Math.hypot(x - b[0], y - b[1]), x, y]);
      }
    }
    if (dist[k(b[0], b[1])] === undefined) return null;
    var l = [ate], p = b; while (p) { l.unshift(c(p[0], p[1])); p = vem[k(p[0], p[1])]; } l.unshift(de);
    var o = [], s = 0; while (s < l.length - 1) { var e = l.length - 1; while (e > s + 1 && !livre(l[s], l[e])) e--; o.push(l[e]); s = e; } return o;
  }

  function Fase(som) {
    this.som = som || function () { }; this.recorde = {}; this.feitas = {}; this.ctl = 1; this.msgN = 0; this.t = 0; this.reinicia();
  }
  var F = Fase.prototype;
  F.reinicia = function () {
    this.p = { x: 960, y: 480, vx: 0, vy: 0, dir: 'frente', esq: false, passo: 0, mao: null }; this.mesas = [null, null, null, null]; this.fornos = [null, null]; this.pedidos = []; this.prox = 2.5; this.num = 0; this.din = 0; this.msg = null; this.prova = null; this.rota = null; this.uso = 0; this.alvo = null; this.tocando = false;
  };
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
    else if (e.tipo === 'telefone' && this.tocando) { var at = function () { var q = s.pedidos.filter(function (x) { return !x.ok; })[0]; if (!q) return; q.ok = true; s.tocando = s.pedidos.some(function (x) { return !x.ok; }); s.som('pega'); s.diz('Pedido ' + q.n + ': pizza de ' + q.s, 'pedido'); }; o.p = ['Atender', at]; }
    return o;
  };
  F.entrega = function (z) {
    if (!z.cx) return this.diz(z.st === 'crua' ? 'Essa ainda está crua' : 'Falta pôr na caixa', 'ruim');
    var q = this.pedidos.filter(function (x) { var r = SABOR[x.s]; return x.ok && r.length === z.ing.length && r.every(function (k) { return z.ing.indexOf(k) >= 0; }); }).sort(function (a, b) { return a.p - b.p; })[0];
    this.p.mao = null; if (!q) { this.din = Math.max(0, this.din - 10); this.som('erro'); return this.diz('Ninguém pediu essa pizza', 'ruim'); }
    var g = Math.round(20 * q.p / PACIENCIA); this.din += 40 + g; this.feitas[this.ctl] = (this.feitas[this.ctl] || 0) + 1; this.pedidos.splice(this.pedidos.indexOf(q), 1); this.som('dinheiro'); this.diz('Entregue! R$ 40 + R$ ' + g + ' de gorjeta', 'bom');
  };
  F.aperta = function () { if (this.prova) return; var e = this.perto(); if (!e) return; var a = this.acoes(e); if (a.p) a.p[1](); else if (a.u && a.u[1] !== 'abrir') a.u[1](); };
  F.vai = function (id) {                                  // controle 3: anda sozinho e faz a ação
    var e = id === 'moeda' && this.prova ? { id: 'moeda', pontos: [MOEDAS[this.prova.i]] } : EST[id]; if (!e) return; var p = this.p, m = null, ml = 1e9;
    e.pontos.forEach(function (q) { var c = caminho([p.x, p.y], q); if (!c) return; var l = 0, a = [p.x, p.y]; c.forEach(function (b) { l += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; }); if (l < ml) { ml = l; m = c; } });
    if (m) this.rota = { id: id, l: m, preso: 0 };
  };
  F.comecaProva = function () { if (this.prova) { this.prova = null; return; } this.prova = { i: 0, t: 0, on: false }; this.rota = null; this.p.x = 960; this.p.y = 480; this.p.vx = this.p.vy = 0; this.diz('Pegue as 8 moedas! O tempo conta quando você andar', 'pedido'); };
  F.anda = function (dt, c) {
    c = c || { x: 0, y: 0, u: 0 }; this.t += dt; var p = this.p, s = this, ix = c.x || 0, iy = c.y || 0, m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; m = 1; }
    if (m > .05) this.rota = null; var abre = !!c.u;
    if (this.rota) {
      var r = this.rota, q = r.l[0], dx = q ? q[0] - p.x : 0, dy = q ? q[1] - p.y : 0, d = Math.hypot(dx, dy);
      if (q && d < (r.l.length > 1 ? 22 : 12)) { r.l.shift(); q = r.l[0]; if (q) { dx = q[0] - p.x; dy = q[1] - p.y; d = Math.hypot(dx, dy); } }
      if (q) { var v = r.l.length > 1 ? 1 : Math.min(1, .25 + d / 70); ix = dx / d * v; iy = dy / d * v; m = v; r.preso = Math.hypot(p.vx, p.vy) < 20 ? r.preso + dt : 0; if (r.preso > .8) this.rota = null; }
      else if (r.id === 'moeda') this.rota = null;
      else { var ac = this.acoes(EST[r.id]); if (ac.u && ac.u[1] === 'abrir') abre = true; else { this.rota = null; if (!r.fez && ac.p) { this.vira(EST[r.id]); ac.p[1](); } } if (abre) r.fez = true; }
    }
    var al = Math.min(1, dt * 14); p.vx += (ix * VEL - p.vx) * al; p.vy += (iy * VEL - p.vy) * al; if (m < .05 && Math.hypot(p.vx, p.vy) < 12) p.vx = p.vy = 0;
    var n = Math.ceil(Math.max(Math.abs(p.vx), Math.abs(p.vy)) * dt / 9) || 1;
    for (var i = 0; i < n; i++) {
      var nx = p.x + p.vx * dt / n, ny = p.y + p.vy * dt / n;
      if (!bate(nx, ny)) { p.x = nx; p.y = ny; } else if (!bate(nx, p.y)) { p.x = nx; } else if (!bate(p.x, ny)) { p.y = ny; }
    }
    var vel = Math.hypot(p.vx, p.vy); if (vel > 30) { p.passo += vel * dt / 62; if (Math.abs(p.vx) > Math.abs(p.vy) * .8) { p.dir = 'lado'; p.esq = p.vx < 0; } else p.dir = p.vy < 0 ? 'costas' : 'frente'; } else p.passo = 0;
    if (this.msg && this.t > this.msg.ate) this.msg = null;
    if (this.prova) {
      var v2 = this.prova, a = MOEDAS[v2.i]; if (vel > 30) v2.on = true; if (v2.on) v2.t += dt; this.alvo = null;
      if (Math.hypot(a[0] - p.x, a[1] - p.y) < 52) { v2.i++; this.som('moeda'); if (v2.i === MOEDAS.length) { var b = this.recorde[this.ctl], novo = !b || v2.t < b; if (novo) this.recorde[this.ctl] = v2.t; this.prova = null; this.rota = null; this.diz('Tempo: ' + v2.t.toFixed(1).replace('.', ',') + ' s' + (b && novo ? '. Novo recorde!' : ''), 'bom'); this.som('dinheiro'); } }
      return;
    }
    var e = this.perto(); this.alvo = e ? e.id : null; this.dica = e ? this.acoes(e) : {};
    if (abre && vel < 60 && this.dica.u && this.dica.u[1] === 'abrir') { this.vira(e); this.uso += dt / ABRE; if (this.uso >= 1) { this.uso = 0; this.mesas[e.i] = { t: 'pizza', ing: [], st: 'crua' }; this.som('pronto'); } } else if (!abre || !this.dica.u) this.uso = 0;
    this.fornos.forEach(function (f, i) { if (!f) return; var a = f.t; f.t += dt; if (a < ASSA && f.t >= ASSA) { f.z.st = 'assada'; s.som('forno_ok'); s.diz('Pizza pronta no forno ' + (i + 1), 'bom'); } if (a < ASSA + QUEIMA && f.t >= ASSA + QUEIMA) { f.z.st = 'queimada'; s.som('erro'); s.diz('Queimou a pizza do forno ' + (i + 1), 'ruim'); } });
    this.pedidos.slice().forEach(function (q) { q.p -= dt; if (q.p <= 0) { s.pedidos.splice(s.pedidos.indexOf(q), 1); s.tocando = s.pedidos.some(function (x) { return !x.ok; }); s.som('erro'); s.diz('O cliente ' + q.n + ' desistiu', 'ruim'); } });
    this.prox -= dt; if (this.prox <= 0 && this.pedidos.length < 3) { var L = Object.keys(SABOR); this.pedidos.push({ n: ++this.num, s: this.num === 1 ? 'mussarela' : L[Math.floor(Math.random() * 3)], p: PACIENCIA, ok: false }); this.tocando = true; this.prox = 32; }
    if (this.tocando && Math.floor(this.t / 2.4) !== Math.floor((this.t - dt) / 2.4)) this.som('toca');
  };
  F.vira = function (e) { var p = this.p, cy = (e.r[1] + e.r[3]) / 2; p.dir = cy < p.y ? 'costas' : 'frente'; };
  F.ve = function () {                                     // o que o celular precisa saber
    var d = this.dica || {}, ms = this.mesas.map(function (m) { return !m ? '' : m.t === 'pizza' ? 'pizza' : m.t === 'bola' ? 'massa' : NOME[m.k]; });
    return { d: [d.p ? d.p[0] : '', d.u ? d.u[0] : ''], a: this.alvo, r: this.rota ? this.rota.id : null, m: this.p.mao ? desc(this.p.mao) : '', pd: this.pedidos.map(function (q) { return [q.n, q.ok ? q.s : '', Math.round(q.p / PACIENCIA * 20) / 20]; }), g: this.msg ? [this.msg.n, this.msg.t, this.msg.k] : null, pv: this.prova ? [this.prova.i, Math.round(this.prova.t)] : null, ms: ms, f: this.fornos.map(function (f) { return !f ? 0 : f.t < ASSA ? 1 : f.t < ASSA + QUEIMA ? 2 : 3; }), tl: this.tocando, rc: this.recorde, $: this.din };
  };
  function desc(h) { return h.t === 'bola' ? 'massa' : h.t === 'ing' ? NOME[h.k] : h.st === 'queimada' ? 'pizza queimada' : h.cx ? 'pizza na caixa' : h.st === 'assada' ? 'pizza assada' : h.ing.length ? 'pizza crua com ' + h.ing.map(function (k) { return NOME[k]; }).join(', ') : 'massa aberta'; }
  G.Fase = Fase; G.PIZZA = { EST: EST, MOEDAS: MOEDAS, ASSA: ASSA, QUEIMA: QUEIMA, PACIENCIA: PACIENCIA, SABOR: SABOR, bate: bate, caminho: caminho };
})(typeof window !== 'undefined' ? window : globalThis);
