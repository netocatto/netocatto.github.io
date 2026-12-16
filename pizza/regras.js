// Pizzaria: regras puras (sem tela nem rede), de 1 (treino) a 10 jogadores e 3 fases. Mundo de 1920x1080.
(function (G) {
  var R = 27, VEL = 420, ALC = 72, GUIA = 55, CURVA = 130, IMA = 42;
  var SABOR = { mussarela: ['molho', 'queijo'], marguerita: ['molho', 'queijo', 'manjericao'], calabresa: ['molho', 'queijo', 'calabresa', 'cebola'], vegetariana: ['molho', 'queijo', 'cebola', 'azeitona', 'manjericao'], 'da casa': ['molho', 'queijo', 'calabresa', 'azeitona'] };
  var ORDEM = ['mussarela', 'marguerita', 'calabresa'];     // os três primeiros pedidos ensinam; depois é sorteio
  var NOME = { molho: 'molho', queijo: 'queijo', calabresa: 'calabresa', cebola: 'cebola', azeitona: 'azeitona', manjericao: 'manjericão' };
  var ASSA = 8, QUEIMA = 14, ABRE = 1.2, GERA = 5, PACIENCIA = 130, TEMPO = 240, META = [100, 200, 320], MAX = 10;
  var CORES = ['#4b3fe0', '#c2255c', '#1b7f4b', '#b4460f', '#0b6472', '#7a2fb5'];

  // ---- as fases. blocos = balcões do meio [x, largura]; my = altura deles; vaos = passagens; gx = quanto o balcão de baixo anda para a direita
  var FASES = [
    { id: 1, nome: 'Sexta à noite', desc: 'Cozinha aberta, para pegar o ritmo.', min: 1, area: [90, 400, 1690, 890], my: 500, blocos: [[500, 380], [1020, 380]], mesas: [600, 780, 1120, 1300], fornos: [1320, 1650], ix: 120, gx: 0, lixo: 1200, hor: [405, 690, 868], ver: [400, 950, 1500], vaos: [450, 950, 1450], nos: [[450, 455], [950, 455], [1450, 455], [450, 690], [950, 690], [1450, 690]] },
    { id: 2, nome: 'Temporal', desc: 'Goteiras pelo chão: ponha baldes ou vai ter tombo.', min: 2, area: [230, 400, 1830, 890], my: 500, blocos: [[520, 380], [1040, 380]], mesas: [620, 800, 1140, 1320], fornos: [270, 600], ix: 888, gx: 900, lixo: 720, hor: [405, 690, 868], ver: [420, 970, 1520], vaos: [470, 970, 1470], nos: [[470, 455], [970, 455], [1470, 455], [470, 690], [970, 690], [1470, 690]], goteiras: [[970, 585], [430, 640], [1530, 690], [740, 780], [1230, 780]] },
    { id: 3, nome: 'Apagão', desc: 'O balcão divide a turma e a luz acaba. Cuidado com o gato!', min: 2, area: [90, 400, 1690, 890], my: 560, blocos: [[40, 1540]], mesas: [180, 430, 680, 930, 1180, 1430], fornos: [1320, 1650], ix: 120, gx: 0, lixo: 1200, hor: [405, 750, 868], ver: [400, 950, 1500], vaos: [1650], nos: [[1650, 500], [1650, 760]], portao: [1580, 196], apagao: true }
  ];
  function monta(L) {
    var E = {}, est = function (id, tipo, x, y0, y1, l, pontos, o) { var e = { id: id, tipo: tipo, x: x, r: [x - l, y0, x + l, y1], pontos: pontos }; for (var k in o || {}) e[k] = o[k]; E[id] = e; }, ix = L.ix, gx = L.gx;
    est('massa', 'massa', ix, 244, 356, 66, [[ix, 405]]);
    ['molho', 'queijo', 'calabresa', 'cebola', 'azeitona', 'manjericao'].forEach(function (k, i) { var x = ix + 150 * (i + 1); est(k, 'ing', x, 244, 356, 66, [[x, 405]], { k: k }); });
    L.fornos.forEach(function (x, i) { est('forno' + (i + 1), 'forno', x, 200, 365, 130, [[x, 405]], { i: i }); });
    L.mesas.forEach(function (x, i) { est('mesa' + (i + 1), 'mesa', x, L.my + 34, L.my + 126, 80, [[x, L.my + 190], [x, L.my]], { i: i }); });
    est('telefone', 'telefone', 150 + gx, 914, 1080, 70, [[150 + gx, 868]]); est('caixas', 'caixas', 431 + gx, 914, 1080, 110, [[431 + gx, 868]]); est('entrega', 'entrega', 785 + gx, 914, 1080, 140, [[785 + gx, 868]]);
    est('lixeira', 'lixeira', L.lixo, 912, 962, 70, [[L.lixo, 868]]);
    if (L.goteiras) { est('baldes', 'baldes', 109, 560, 680, 75, [[240, 640]]); L.goteiras.forEach(function (g, i) { est('goteira' + (i + 1), 'goteira', g[0], g[1] - 8, g[1] + 8, 10, [[g[0] - 76, g[1]], [g[0] + 76, g[1]], [g[0], g[1] + 62], [g[0], g[1] - 62]], { i: i }); }); }
    if (L.apagao) est('gerador', 'gerador', 1821, 760, 890, 95, [[1680, 840]]);
    return E;
  }
  FASES.forEach(function (L) { L.est = monta(L); });

  function Fase(som) { this.som = som || function () { }; this.modo = 'dificil'; this.etapa = 'sala'; this.msgN = 0; this.t = 0; this.js = []; this.L = FASES[0]; this.reinicia(); }
  var F = Fase.prototype;
  F.fase = function (n) { var L = FASES.filter(function (x) { return x.id === n; })[0]; if (L && this.etapa !== 'jogo') { this.L = L; this.reinicia(); } };
  F.j = function (uid) { return this.js.filter(function (p) { return p.uid === uid; })[0]; };
  F.ativos = function () { return this.js.filter(function (p) { return p.on; }); };
  F.entra = function (uid, boneco) {
    var p = this.j(uid), ocup = this.ativos().filter(function (x) { return x.uid !== uid; });
    if (ocup.some(function (x) { return x.b === boneco; })) return { erro: 'Esse boneco já foi escolhido. Pegue outro.', oc: ocup.map(function (x) { return x.b; }) };
    if (!p && ocup.length >= MAX) return { erro: 'A cozinha está cheia: são 10 pessoas no máximo.' };
    if (!p) { p = { uid: uid }; this.js.push(p); this.poeNoLugar(p, this.js.length - 1); } p.b = boneco; p.on = true; p.c = null; return { ok: true };
  };
  F.sai = function (uid) { var p = this.j(uid); if (!p) return; p.on = false; p.c = null; p.rota = null; if (this.etapa !== 'jogo') this.js = this.js.filter(function (x) { return x !== p; }); };
  F.poeNoLugar = function (p, i) {
    var L = this.L, cima = L.portao && i % 2 === 0, n = L.portao ? Math.floor(i / 2) : i, x = L.ver[1] + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 110;
    p.x = x; p.y = cima ? 470 : L.my + 190 + (n > 5 ? 90 : 0); p.vx = p.vy = 0; p.dir = 'frente'; p.esq = false; p.passo = 0; p.mao = null; p.rota = p.ima = null; p.andou = false; p.alvo = null; p.dica = {}; p.msg = null; p.cai = 0; p.imune = 0; p.faz = 0; p.n = { ent: 0, abriu: 0, ing: 0, tombo: 0, luz: 0, agua: 0, gato: 0 };
  };
  F.reinicia = function () {
    var s = this; this.js = this.js.filter(function (p) { return p.on; }); this.js.forEach(function (p, i) { s.poeNoLugar(p, i); });
    this.mesas = this.L.mesas.map(function () { return null; }); this.fornos = [null, null]; this.pedidos = []; this.prox = 1.5; this.num = 0; this.din = 0; this.feitas = 0; this.perdidos = 0; this.resta = TEMPO; this.msg = null; this.tocando = false;
    this.gots = (this.L.goteiras || []).map(function () { return null; }); this.proxGota = 8; this.luz = { on: true, prox: 25, g: 0 }; this.gato = null; this.portao = this.ehFechado();
  };
  // na fase do balcão, a passagem só fica fechada se houver gente dos dois lados (ninguém fica preso sozinho)
  F.lado = function (p) { return this.L.portao ? (p.y < this.L.my + 80 ? 0 : 1) : -1; };
  F.ehFechado = function () { if (!this.L.portao) return false; var s = this, a = this.ativos(); return a.some(function (p) { return s.lado(p) === 0; }) && a.some(function (p) { return s.lado(p) === 1; }); };
  F.fator = function () { return .55 + .45 * Math.max(1, this.ativos().length); };
  F.metas = function () { var f = this.fator0 || this.fator(); return META.map(function (m) { return Math.round(m * f / 10) * 10; }); };
  F.estrelas = function () { var d = this.din; return this.metas().filter(function (m) { return d >= m; }).length; };
  F.comeca = function () { this.reinicia(); this.fator0 = this.fator(); this.etapa = 'jogo'; this.diz('Valendo! Atenda o telefone', 'pedido'); this.som('pronto'); };
  F.diz = function (t, tipo) { this.msg = { n: ++this.msgN, t: t, k: tipo || '', ate: this.t + 2.8 }; };
  F.avisa = function (p, t, tipo) { p.msg = { n: ++this.msgN, t: t, k: tipo || 'ruim', ate: this.t + 2 }; };

  // ---- chão, caminhos e movimento
  F.muros = function () { var L = this.L, y = L.my, m = L.blocos.map(function (b) { return [b[0] + 2, y + 34, b[0] + b[1] - 2, y + 126]; }); if (this.portao) m.push([L.portao[0], y + 34, L.portao[0] + L.portao[1], y + 126]); return m; };
  F.bate = function (x, y) { var A = this.L.area; if (x < A[0] || x > A[2] || y < A[1] || y > A[3]) return true; return this.muros().some(function (p) { var dx = x - Math.max(p[0], Math.min(x, p[2])), dy = y - Math.max(p[1], Math.min(y, p[3])); return dx * dx + dy * dy < R * R; }); };
  F.livre = function (a, b) { var d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 10); for (var i = 1; i < n; i++) if (this.bate(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
  F.caminho = function (de, ate) {                         // reto quando dá; senão, contornando os balcões
    if (this.livre(de, ate)) return [ate]; var P = [de, ate].concat(this.L.nos), i, j, d = P.map(function () { return 1e9; }), vem = [], feito = []; d[0] = 0;
    for (;;) { var m = -1; for (i = 0; i < P.length; i++) if (!feito[i] && d[i] < 1e9 && (m < 0 || d[i] < d[m])) m = i; if (m < 0) return null; if (m === 1) break; feito[m] = 1; for (j = 0; j < P.length; j++) if (!feito[j] && this.livre(P[m], P[j])) { var g = d[m] + Math.hypot(P[m][0] - P[j][0], P[m][1] - P[j][1]); if (g < d[j]) { d[j] = g; vem[j] = m; } } }
    var l = []; for (i = 1; i; i = vem[i]) l.unshift(P[i]); return l;
  };
  function perto1(L, v, max) { var m = null; L.forEach(function (x) { if (Math.abs(x - v) <= max && (m === null || Math.abs(x - v) < Math.abs(m - v))) m = x; }); return m; }
  function limita(v, m) { return Math.max(-m, Math.min(m, v)); }
  // anda um quadro com ajuda: alinha ao corredor invisível e, se o balcão barrar, escorrega para a passagem mais próxima
  F.passo = function (p, ix, iy, v, dt) {
    var L = this.L, vx = ix * v, vy = iy * v, ax = Math.abs(ix), ay = Math.abs(iy), g;
    if (ax > 2 * ay) { g = perto1(L.hor, p.y, GUIA); if (g !== null) vy = limita((g - p.y) * 7, 170); } else if (ay > 2 * ax) { g = perto1(L.ver, p.x, GUIA); if (g !== null) vx = limita((g - p.x) * 7, 170); }
    var n = Math.ceil(Math.max(Math.abs(vx), Math.abs(vy)) * dt / 6) || 1, i, dx = vx * dt / n, dy = vy * dt / n;
    for (i = 0; i < n; i++) {
      if (!this.bate(p.x + dx, p.y + dy)) { p.x += dx; p.y += dy; continue; } var foi = false;
      if (dx && !this.bate(p.x + dx, p.y)) { p.x += dx; foi = ax > .3; } else if (dy && !this.bate(p.x, p.y + dy)) { p.y += dy; foi = ay > .3; } if (foi) continue;
      if (ay > ax && !this.portao && (g = perto1(L.vaos, p.x, CURVA)) !== null && p.y > L.my - R && p.y < L.my + 160) { var s = limita(g - p.x, v * dt / n); if (!this.bate(p.x + s, p.y)) p.x += s; }
    }
  };

  // ---- o que dá para fazer em cada lugar: { p: [texto, função], u: [texto, 'abrir' ou 'gera'] }
  function tem(o) { return !!(o.p || o.u); }
  F.perto = function (p) {
    var m = null, ms = 1e9, E = this.L.est; for (var id in E) {
      var e = E[id], r = e.r, d = Math.hypot(p.x - Math.max(r[0], Math.min(p.x, r[2])), p.y - Math.max(r[1], Math.min(p.y, r[3]))); if (d > ALC) continue; if (e.tipo === 'goteira' && !this.gots[e.i]) continue;
      var s = d + Math.abs(p.x - e.x) * .25 - (p.alvo === id ? 10 : 0) + (tem(this.acoes(p, e)) ? 0 : 60); if (s < ms) { ms = s; m = e; }
    } return m;
  };
  F.baldesFora = function () { return this.js.filter(function (p) { return p.mao && p.mao.t === 'balde'; }).length + this.gots.filter(function (g) { return g && g.balde; }).length; };
  F.acoes = function (p, e) {
    var s = this, h = p.mao, o = {}, pz = h && h.t === 'pizza' ? h : null;
    var poe = function (z, k) { if (z.st !== 'crua') return s.avisa(p, 'Essa já foi ao forno'); if (z.ing.indexOf(k) >= 0) return s.avisa(p, 'Já tem ' + NOME[k]); if (k !== 'molho' && z.ing.indexOf('molho') < 0) return s.avisa(p, 'Primeiro o molho'); z.ing.push(k); p.n.ing++; s.som('poe'); return true; };
    if (e.tipo === 'massa' && !h) o.p = ['Pegar massa', function () { p.mao = { t: 'bola', a: 0 }; s.som('pega'); }];
    else if (e.tipo === 'ing') {
      if (!h) o.p = ['Pegar ' + NOME[e.k], function () { p.mao = { t: 'ing', k: e.k }; s.som('pega'); }];
      else if (pz && pz.st === 'crua' && pz.ing.indexOf(e.k) < 0) o.p = ['Pôr ' + NOME[e.k], function () { poe(pz, e.k); }];
      else if (h.t === 'ing' && h.k === e.k) o.p = ['Devolver', function () { p.mao = null; s.som('poe'); }];
    } else if (e.tipo === 'mesa') {
      var m = this.mesas[e.i];
      if (h && h.t === 'balde') return o;
      if (h && !m) o.p = ['Pôr na mesa', function () { s.mesas[e.i] = h; p.mao = null; s.som('poe'); }];
      else if (h && h.t === 'ing' && m && m.t === 'pizza') o.p = ['Pôr ' + NOME[h.k], function () { if (poe(m, h.k)) p.mao = null; }];
      else if (h && h.t === 'ing' && m && m.t === 'bola') o.p = ['Abra a massa antes', function () { s.avisa(p, 'Abra a massa antes'); }];
      else if (!h && m) { if (m.t === 'bola') o.u = ['Abrir massa', 'abrir']; o.p = [m.t === 'pizza' ? 'Pegar pizza' : m.t === 'bola' ? 'Pegar massa' : 'Pegar ' + NOME[m.k], function () { p.mao = m; s.mesas[e.i] = null; s.som('pega'); }]; }
    } else if (e.tipo === 'forno') {
      var f = this.fornos[e.i];
      if (pz && pz.st === 'crua' && !f) o.p = ['Pôr no forno', function () { if (pz.ing.length < 2) return s.avisa(p, pz.ing.length ? 'Falta o queijo' : 'Falta o molho'); s.fornos[e.i] = { z: pz, t: 0 }; p.mao = null; s.som('forno'); }];
      else if (!h && f) o.p = [f.t < ASSA ? 'Ainda está assando' : 'Tirar do forno', function () { if (f.t < ASSA) return s.avisa(p, 'Ainda está assando'); p.mao = f.z; s.fornos[e.i] = null; s.som('pega'); }];
    } else if (e.tipo === 'caixas' && pz && !pz.cx && pz.st !== 'crua') o.p = ['Pôr na caixa', function () { if (pz.st === 'queimada') return s.avisa(p, 'Queimou! Jogue no lixo'); pz.cx = true; s.som('poe'); }];
    else if (e.tipo === 'entrega' && pz) o.p = ['Entregar', function () { s.entrega(p, pz); }];
    else if (e.tipo === 'lixeira' && h) { if (h.t !== 'balde') o.p = ['Jogar fora', function () { p.mao = null; s.som('lixo'); }]; else if (h.n > .1) o.p = ['Esvaziar balde', function () { h.n = 0; s.som('agua'); }]; }
    else if (e.tipo === 'telefone' && this.tocando) o.p = ['Atender', function () { var q = s.pedidos.filter(function (x) { return !x.ok; })[0]; if (!q) return; q.ok = true; s.tocando = s.pedidos.some(function (x) { return !x.ok; }); s.som('pega'); s.diz('Pedido ' + q.n + ': ' + q.s, 'pedido'); }];
    else if (e.tipo === 'baldes') { if (h && h.t === 'balde') o.p = h.n > .1 ? ['Esvazie no lixo', function () { s.avisa(p, 'Esvazie no lixo primeiro'); }] : ['Guardar balde', function () { p.mao = null; s.som('poe'); }]; else if (!h && this.baldesFora() < 5) o.p = ['Pegar balde', function () { p.mao = { t: 'balde', n: 0 }; s.som('pega'); }]; }
    else if (e.tipo === 'goteira') {
      var g = this.gots[e.i]; if (!g) return o;
      if (!g.balde && h && h.t === 'balde') o.p = ['Pôr balde', function () { if (h.n > .1) return s.avisa(p, 'Esvazie no lixo primeiro'); g.balde = h; p.mao = null; p.n.agua++; s.som('poe'); }];
      else if (g.balde && !h && g.fim) o.p = ['Pegar balde cheio', function () { p.mao = g.balde; s.gots[e.i] = null; s.som('pega'); }];
    } else if (e.tipo === 'gerador' && !this.luz.on) o.u = ['Ligar gerador', 'gera'];
    return o;
  };
  F.entrega = function (p, z) {
    if (!z.cx) return this.avisa(p, z.st === 'crua' ? 'Essa ainda está crua' : 'Falta pôr na caixa');
    var q = this.pedidos.filter(function (x) { var r = SABOR[x.s]; return x.ok && r.length === z.ing.length && r.every(function (k) { return z.ing.indexOf(k) >= 0; }); }).sort(function (a, b) { return a.p - b.p; })[0];
    p.mao = null; if (!q) { this.din = Math.max(0, this.din - 10); this.som('erro'); return this.diz('Ninguém pediu essa pizza', 'ruim'); }
    var g = Math.round(20 * q.p / PACIENCIA); this.din += 40 + g; this.feitas++; p.n.ent++; this.pedidos.splice(this.pedidos.indexOf(q), 1); this.som('dinheiro'); this.diz('Pedido ' + q.n + ' entregue! R$ ' + (40 + g), 'bom');
  };
  F.aperta = function (uid) { var p = this.j(uid); if (!p || this.etapa !== 'jogo' || p.cai > 0) return; var e = this.perto(p); if (!e) return; var a = this.acoes(p, e); if (a.p) a.p[1](); };
  F.vai = function (uid, id) {                             // modo fácil: anda sozinho e faz a ação
    var p = this.j(uid), e = this.L.est[id], s = this; if (!p || !e || this.etapa !== 'jogo') return; var m = null, ml = 1e9;
    e.pontos.forEach(function (q) { if (s.bate(q[0], q[1])) return; var c = s.caminho([p.x, p.y], q); if (!c) return; var l = 0, a = [p.x, p.y]; c.forEach(function (b) { l += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; }); if (l < ml) { ml = l; m = c; } });
    if (m) p.rota = { id: id, l: m }; else this.avisa(p, 'Fica do outro lado do balcão. Peça ajuda!');
  };
  F.vira = function (p, e) { if (e.tipo === 'gerador') { p.dir = 'lado'; p.esq = false; return; } p.dir = (e.r[1] + e.r[3]) / 2 < p.y ? 'costas' : 'frente'; };

  F.move = function (p, dt) {
    var c = p.c || { x: 0, y: 0, u: 0 }, s = this, ix = c.x || 0, iy = c.y || 0, m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; m = 1; } var abre = !!c.u, x0 = p.x, y0 = p.y, vel0 = Math.hypot(p.vx, p.vy);
    if (p.msg && this.t > p.msg.ate) p.msg = null; if (p.imune > 0) p.imune -= dt;
    if (p.cai > 0) { p.cai -= dt; if (p.cai > .6) { var ex = p.ex * dt * 260, ey = p.ey * dt * 260; if (!this.bate(p.x + ex, p.y + ey)) { p.x += ex; p.y += ey; } } p.vx = p.vy = p.passo = 0; p.rota = p.ima = null; p.faz = 0; if (p.cai <= 0) p.imune = 1.6; return; }
    var poca = this.gots.some(function (g, i) { if (!g || g.r < 22) return false; var q = s.L.goteiras[i], dx = (p.x - q[0]) / g.r, dy = (p.y - q[1]) / (g.r * .45); return dx * dx + dy * dy < 1; }), v = VEL;
    if (poca) { if (this.modo === 'facil') v *= .45; else if (p.imune <= 0 && vel0 > 120) { p.cai = 1.1; p.ex = p.vx / vel0; p.ey = p.vy / vel0; p.n.tombo++; this.som('tombo'); return; } }
    if (m > .05) p.rota = null;
    if (p.rota) {
      var r = p.rota, falta = v * dt;
      while (r.l.length && falta > 0) { var q = r.l[0], dx = q[0] - p.x, dy = q[1] - p.y, d = Math.hypot(dx, dy); if (d <= falta) { p.x = q[0]; p.y = q[1]; falta -= d; r.l.shift(); } else { p.x += dx / d * falta; p.y += dy / d * falta; falta = 0; } }
      if (!r.l.length && p.x === x0 && p.y === y0) { var ac = this.acoes(p, this.L.est[r.id]); p.alvo = r.id; if (ac.u) abre = r.fez = true; else { p.rota = null; if (!r.fez && ac.p) { this.vira(p, this.L.est[r.id]); ac.p[1](); } } }
    } else if (m > .05) { this.passo(p, ix, iy, v * (.35 + .65 * m), dt); p.andou = true; p.ima = null; }
    else {
      if (p.andou) {                                       // soltou bem perto (42 px) de um lugar em que dá para fazer algo: encosta nele. Longe, fica onde parou.
        p.andou = false; var tr = Math.min(.15, (p.atraso || 0) / 1000), rx = p.x - p.vx * tr, ry = p.y - p.vy * tr, md = 1e9, im = null, E = this.L.est;
        for (var id in E) { if (!tem(this.acoes(p, E[id]))) continue; E[id].pontos.forEach(function (q) { var w = Math.min(Math.hypot(q[0] - rx, q[1] - ry), Math.hypot(q[0] - p.x, q[1] - p.y)); if (w <= IMA && w < md && !s.bate(q[0], q[1]) && s.livre([p.x, p.y], q)) { md = w; im = q; } }); } p.ima = im;
      }
      if (p.ima) { var qx = p.ima[0] - p.x, qy = p.ima[1] - p.y, w = Math.hypot(qx, qy), z = 330 * dt; if (w <= z) { p.x = p.ima[0]; p.y = p.ima[1]; p.ima = null; } else { p.x += qx / w * z; p.y += qy / w * z; } }
    }
    p.vx = (p.x - x0) / dt; p.vy = (p.y - y0) / dt; var vel = Math.hypot(p.vx, p.vy);
    if (m > .05 && vel < 1 && Math.abs(iy) > Math.abs(ix)) p.dir = iy < 0 ? 'costas' : 'frente';
    if (vel > 30) { p.passo += vel * dt / 62; if (Math.abs(p.vx) > Math.abs(p.vy) * .8) { p.dir = 'lado'; p.esq = p.vx < 0; } else p.dir = p.vy < 0 ? 'costas' : 'frente'; } else p.passo = 0;
    var e = p.rota && !p.rota.l.length ? this.L.est[p.rota.id] : this.perto(p); p.alvo = e ? e.id : null; p.dica = e ? this.acoes(p, e) : {}; p.faz = 0;
    if (abre && vel < 60 && p.dica.u) {                    // segurar: dois no mesmo lugar fazem na metade do tempo
      this.vira(p, e);
      if (p.dica.u[1] === 'abrir') { var b = this.mesas[e.i]; b.a = (b.a || 0) + dt / ABRE; p.faz = b.a; if (b.a >= 1) { this.mesas[e.i] = { t: 'pizza', ing: [], st: 'crua' }; p.n.abriu++; p.faz = 0; this.som('pronto'); } }
      else { this.luz.g += dt / GERA; p.n.luz += dt; p.faz = this.luz.g; if (this.luz.g >= 1) { this.luz = { on: true, prox: 32 + Math.random() * 10, g: 0 }; p.faz = 0; this.som('luz'); this.diz('A luz voltou!', 'bom'); } }
    }
  };

  F.anda = function (dt) {
    this.t += dt; if (this.etapa !== 'jogo') return; var s = this, at = this.ativos(), n = at.length; if (!n) return; this.portao = this.ehFechado();
    at.forEach(function (p) { s.move(p, dt); });
    if (this.msg && this.t > this.msg.ate) this.msg = null;
    this.resta -= dt; if (this.resta <= 0) { this.resta = 0; this.etapa = 'fim'; this.tocando = false; this.msg = null; this.js.forEach(function (p) { p.rota = null; p.vx = p.vy = p.passo = p.faz = p.cai = 0; p.msg = null; }); this.som('dinheiro'); return; }
    if (this.resta < 10 && Math.floor(this.resta) !== Math.floor(this.resta + dt)) this.som('tique');
    this.fornos.forEach(function (f, i) { if (!f) return; var a = f.t; f.t += dt; if (a < ASSA && f.t >= ASSA) { f.z.st = 'assada'; s.som('forno_ok'); s.diz('Pizza pronta no forno ' + (i + 1), 'bom'); } if (a < ASSA + QUEIMA && f.t >= ASSA + QUEIMA) { f.z.st = 'queimada'; s.som('erro'); s.diz('Queimou a pizza do forno ' + (i + 1), 'ruim'); } });
    this.pedidos.slice().forEach(function (q) { q.p -= dt; if (q.p <= 0) { s.pedidos.splice(s.pedidos.indexOf(q), 1); s.tocando = s.pedidos.some(function (x) { return !x.ok; }); s.perdidos++; s.som('erro'); s.diz('O cliente ' + q.n + ' desistiu', 'ruim'); } });
    var max = n < 3 ? 3 : n < 6 ? 4 : 5; this.prox -= dt; if (this.prox <= 0 && this.pedidos.length < max) { var L = Object.keys(SABOR); this.pedidos.push({ n: ++this.num, s: ORDEM[this.num - 1] || L[Math.floor(Math.random() * L.length)], p: PACIENCIA, ok: false }); this.tocando = true; this.prox = Math.max(7, 26 / (.6 + .4 * n)); }
    if (this.tocando && Math.floor(this.t / 2.4) !== Math.floor((this.t - dt) / 2.4)) this.som('toca');
    if (this.L.goteiras) this.chove(dt, n); if (this.L.apagao) this.escurece(dt);
  };
  F.chove = function (dt, n) {
    var s = this; this.proxGota -= dt;
    if (this.proxGota <= 0) { var v = []; this.gots.forEach(function (g, i) { if (!g) v.push(i); }); if (this.gots.length - v.length < (n < 5 ? 3 : 4)) { var i = this.num < 2 && !this.gots[0] ? 0 : v[Math.floor(Math.random() * v.length)]; this.gots[i] = { r: 12, balde: null, t: 0 }; this.som('gota'); this.diz('Nova goteira! Leve um balde', 'ruim'); } this.proxGota = n < 5 ? 15 : 11; }
    this.gots.forEach(function (g) { if (!g) return; if (!g.balde) g.r = Math.min(66, g.r + dt * 7); else { g.r = Math.max(0, g.r - dt * 30); if (!g.fim) { g.balde.n = Math.min(1, g.balde.n + dt / 14); if (g.balde.n >= 1) { g.fim = true; s.som('agua'); } } } });
  };
  F.escurece = function (dt) {
    var s = this, z = this.luz; if (z.on) { z.prox -= dt; if (z.prox <= 0) { z.on = false; z.g = 0; this.som('apaga'); this.diz('Apagão! Corra até o gerador', 'ruim'); this.proxGato = 3; } }
    var G = this.gato;
    if (!G) { if (z.on) return; this.proxGato -= dt; if (this.proxGato > 0) return; this.proxGato = 2; var c = []; this.mesas.forEach(function (m, i) { if (m) c.push(i); }); if (!c.length) return; var i = c[Math.floor(Math.random() * c.length)], x = this.L.mesas[i]; this.gato = { x: x > 800 ? 2000 : -80, y: this.L.my + 60, i: i, e: 'vem', t: 0 }; this.som('gato'); return; }
    var alvo = G.e === 'foge' ? (G.sx) : this.L.mesas[G.i], d = alvo - G.x; G.esq = d < 0; if (Math.abs(d) > 4) { G.x += Math.sign(d) * Math.min(Math.abs(d), dt * (G.e === 'foge' ? 620 : 300)); } else if (G.e === 'foge') { this.gato = null; return; }
    else { G.t += dt; if (!this.mesas[G.i]) { G.e = 'foge'; G.sx = G.x > 800 ? 2000 : -80; } else if (G.t > 1.6) { G.leva = this.mesas[G.i]; this.mesas[G.i] = null; G.e = 'foge'; G.sx = G.x > 800 ? 2000 : -80; this.som('gato'); this.diz('O gato roubou da mesa!', 'ruim'); } }
    if (G.e === 'vem') this.ativos().some(function (p) { if (Math.abs(p.x - G.x) < 95 && Math.abs(p.y - G.y) < 150) { G.e = 'foge'; G.sx = G.x > 800 ? 2000 : -80; p.n.gato++; s.som('gato'); s.diz('O gato fugiu!', 'bom'); return true; } });
  };
  F.premios = function () {                                // brincadeira do final: cada pessoa ganha no máximo um
    var A = this.js, dados = [['ent', 'Entregador da noite', 1], ['luz', 'Eletricista', 2], ['gato', 'Espanta-gato', 1], ['agua', 'Caça-goteira', 2], ['tombo', 'Patinador', 1], ['abriu', 'Mão na massa', 2], ['ing', 'Rei do recheio', 4]], ja = [], o = [];
    dados.forEach(function (d) { var m = null; A.forEach(function (p) { if (ja.indexOf(p) < 0 && p.n[d[0]] >= d[2] && (!m || p.n[d[0]] > m.n[d[0]])) m = p; }); if (m && o.length < 4) { ja.push(m); o.push([m.b, d[1]]); } }); return o;
  };

  F.ve = function (uid) {                                  // o que cada celular precisa saber
    var p = this.j(uid), s = this; if (!p) return null; var a = this.ativos(), o = { et: this.etapa, md: this.modo, fa: this.L.id, adm: a[0] === p, js: a.map(function (x) { return x.b; }) };
    if (this.etapa !== 'jogo') { o.din = this.din; o.es = this.estrelas(); o.np = this.feitas; return o; }
    var d = p.dica || {}, g = p.msg || (this.msg && this.msg.k !== 'ruim' || this.msg && /Apagão|goteira|gato/.test(this.msg.t) ? this.msg : null);
    o.d = [d.p ? d.p[0] : '', d.u ? d.u[0] : '']; o.r = p.rota ? p.rota.id : null; o.m = p.mao ? desc(p.mao) : ''; o.pd = this.pedidos.map(function (q) { return [q.n, q.ok ? q.s : '']; }); o.g = g ? [g.n, g.t, g.k] : null; o.tl = this.tocando;
    if (this.modo === 'facil') {
      o.ms = this.mesas.map(function (m) { return !m ? '' : m.t === 'pizza' ? 'pizza' : m.t === 'bola' ? 'massa' : m.k; }); o.f = this.fornos.map(function (f) { return !f ? 0 : f.t < ASSA ? 1 : f.t < ASSA + QUEIMA ? 2 : 3; });
      o.ld = this.portao ? this.lado(p) : -1; if (this.L.goteiras) o.gt = this.gots.map(function (x) { return !x ? 0 : !x.balde ? 1 : x.fim ? 3 : 2; }); if (this.L.apagao) o.lz = this.luz.on;
    } return o;
  };
  function desc(h) { return h.t === 'balde' ? (h.n > .1 ? 'balde com água' : 'balde vazio') : h.t === 'bola' ? 'massa' : h.t === 'ing' ? NOME[h.k] : h.st === 'queimada' ? 'pizza queimada' : h.cx ? 'pizza na caixa' : h.st === 'assada' ? 'pizza assada' : h.ing.length ? 'pizza crua com ' + h.ing.map(function (k) { return NOME[k]; }).join(', ') : 'massa aberta'; }
  G.Fase = Fase; G.PIZZA = { CORES: CORES, FASES: FASES, NOME: NOME, TEMPO: TEMPO, ASSA: ASSA, QUEIMA: QUEIMA, PACIENCIA: PACIENCIA, SABOR: SABOR, MAX: MAX };
})(typeof window !== 'undefined' ? window : globalThis);
