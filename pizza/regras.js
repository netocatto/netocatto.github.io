// Pizzaria: regras puras (sem tela nem rede). Todos juntos: 1 (treino) a 10 jogadores, 6 fases, mundo de 1920x1080.
// Duas equipes: até 4 em cada, 3 cozinhas de 1200x1350 (meia tela cada); a Fase principal guarda a turma e cria uma Fase por equipe.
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
    { id: 3, nome: 'Apagão', desc: 'O balcão divide a turma e a luz acaba. Cuidado com o gato!', min: 2, area: [90, 400, 1690, 890], my: 560, blocos: [[40, 1540]], mesas: [180, 430, 680, 930, 1180, 1430], fornos: [1320, 1650], ix: 120, gx: 0, lixo: 1200, hor: [405, 750, 868], ver: [400, 950, 1500], vaos: [1650], nos: [[1650, 500], [1650, 760]], portao: [1580, 196], apagao: true },
    // daqui para baixo: ilhas = balcões soltos [x, y, largura, altura]; tm = tampos [x, y, 1 se a bancada é em pé]; pos = lugares [x, y da ilha, 1 se em pé]
    { id: 4, nome: 'Hora do rush', desc: 'Cinco ilhas no caminho, cliente que muda de ideia e ingrediente que acaba.', min: 2, area: [60, 400, 1860, 890], hor: [405, 868], ver: [], fornos: [700, 1220], ilhas: [[225, 440, 210, 138], [535, 620, 210, 138], [855, 470, 210, 138], [1175, 620, 210, 138], [1485, 440, 210, 138]], tm: [[330, 474], [640, 654], [960, 504], [1280, 654], [1590, 474]],
      pos: { cebola: [130], azeitona: [280], manjericao: [430], massa: [960], molho: [1490], queijo: [1640], calabresa: [1790], telefone: [200], lixeira: [560], caixas: [960], estoque: [1330], entrega: [1700] }, muda: true, acaba: true, nasce: [[850, 740], [1070, 740], [430, 740], [1490, 740], [640, 800], [1280, 800], [960, 800], [200, 700], [1720, 700], [330, 800]] },
    { id: 5, nome: 'Olha o fiscal', desc: 'Três corredores. O fiscal multa comida largada nas mesas.', min: 2, area: [40, 400, 1880, 890], hor: [405, 868], ver: [], fornos: [805, 1115], ilhas: [[520, 200, 140, 560], [1260, 200, 140, 560], [860, 520, 200, 138]], tm: [[590, 420, 1], [590, 530, 1], [590, 640, 1], [1330, 420, 1], [1330, 530, 1], [1330, 640, 1]],
      pos: { molho: [115], queijo: [265], manjericao: [415], massa: [960, 520], calabresa: [1505], cebola: [1655], azeitona: [1805], entrega: [200], lixeira: [560], caixas: [960], telefone: [1700] }, fiscal: true, nasce: [[960, 750], [300, 700], [1620, 700], [780, 750], [1140, 750], [200, 780], [1720, 780], [400, 780], [1500, 780], [960, 820]] },
    { id: 6, nome: 'Dia da pizza', desc: 'Três salas e duas portas que se revezam. Passe tudo por cima das bancadas!', min: 2, area: [40, 400, 1880, 890], hor: [405, 868], ver: [], fornos: [790, 1130], ilhas: [[500, 200, 140, 590], [1280, 200, 140, 590], [790, 500, 340, 138]], tm: [[570, 420, 1], [570, 530, 1], [570, 640, 1], [1350, 420, 1], [1350, 530, 1], [1350, 640, 1], [1045, 534]],
      pos: { massa: [115], molho: [265], queijo: [415], manjericao: [875, 500], calabresa: [1505], cebola: [1655], azeitona: [1805], lixeira: [150], estoque: [380], telefone: [960], caixas: [1540], entrega: [1755] }, portas: [[500, 778, 640, 930], [1280, 778, 1420, 930]], cortes: [570, 1350], muda: true, acaba: true, nasce: [[270, 700], [1650, 700], [960, 760], [400, 760], [1520, 760], [780, 760], [150, 760], [1780, 760], [1140, 760], [270, 800]] },
    // duas equipes
    { id: 11, duelo: true, nome: 'Cozinha clássica', desc: 'As duas equipes recebem os mesmos pedidos. Quem faz mais dinheiro ganha.', min: 2, W: 1200, H: 1350, area: [50, 400, 1150, 1160], hor: [405, 735, 1138], ver: [600], fornos: [190, 1010], ilhas: [[120, 520, 300, 138], [780, 520, 300, 138], [130, 790, 380, 138], [690, 790, 380, 138]], tm: [[230, 824], [410, 824], [790, 824], [970, 824]],
      pos: { molho: [450], massa: [600], queijo: [750], calabresa: [195, 520], cebola: [345, 520], azeitona: [855, 520], manjericao: [1005, 520], telefone: [130], caixas: [420], entrega: [760], lixeira: [1060] }, nasce: [[540, 1010], [660, 1010], [420, 1010], [780, 1010]] },
    { id: 12, duelo: true, nome: 'Debaixo de chuva', desc: 'Os mesmos pedidos, e goteiras nas duas cozinhas.', min: 2, W: 1200, H: 1350, area: [50, 400, 1150, 1160], hor: [405, 1138], ver: [600], fornos: [190, 490], ilhas: [[300, 470, 140, 400], [760, 470, 140, 400], [130, 920, 380, 138], [690, 920, 380, 138]], tm: [[230, 954], [410, 954], [790, 954], [970, 954]],
      pos: { massa: [725], molho: [875], queijo: [1025], calabresa: [370, 520, 1], cebola: [370, 660, 1], azeitona: [830, 520, 1], manjericao: [830, 660, 1], telefone: [130], caixas: [400], entrega: [700], baldes: [920], lixeira: [1080] }, goteiras: [[600, 620], [180, 720], [1020, 700], [600, 880], [600, 1075]], nasce: [[560, 760], [660, 760], [180, 840], [1020, 840]] },
    { id: 13, duelo: true, nome: 'No escuro', desc: 'Os mesmos pedidos, com apagão e gato nas duas cozinhas.', min: 2, W: 1200, H: 1350, area: [50, 400, 1150, 1160], hor: [405, 1138], ver: [], fornos: [190, 1010], ilhas: [[530, 470, 140, 520], [130, 620, 300, 138], [770, 620, 300, 138]], tm: [[600, 540, 1], [600, 640, 1], [600, 740, 1], [600, 840, 1]],
      pos: { cebola: [450], azeitona: [600], manjericao: [750], massa: [205, 620], molho: [355, 620], queijo: [845, 620], calabresa: [995, 620], telefone: [130], caixas: [370], entrega: [620], lixeira: [850], gerador: [1040] }, apagao: true, nasce: [[440, 900], [760, 900], [300, 1000], [900, 1000]] }
  ];
  var ING = ['molho', 'queijo', 'calabresa', 'cebola', 'azeitona', 'manjericao'], LB = { telefone: 70, caixas: 110, entrega: 120, lixeira: 60, estoque: 85, baldes: 62, gerador: 90 };
  function monta(L) {
    var E = {}, P = L.pos, est = function (id, tipo, x, y0, y1, l, pontos, o) { var e = { id: id, tipo: tipo, x: x, r: [x - l, y0, x + l, y1], pontos: pontos }; for (var k in o || {}) e[k] = o[k]; E[id] = e; }; L.W = L.W || 1920; L.H = L.H || 1080;
    var emPe = function (x, y, l) { return [[x - l - 45, y + 40], [x + l + 45, y + 40]]; }, B = L.H - 1080;
    if (!P) {                                              // fases 1 a 3: lugares em linha
      var ix = L.ix, gx = L.gx; P = L.pos = { massa: [ix], telefone: [150 + gx], caixas: [431 + gx], entrega: [785 + gx], lixeira: [L.lixo] }; ING.forEach(function (k, i) { P[k] = [ix + 150 * (i + 1)]; });
      L.tm = L.mesas.map(function (x) { return [x, L.my + 34]; }); L.muros = L.blocos.map(function (b) { return [b[0] + 2, L.my + 34, b[0] + b[1] - 2, L.my + 126]; });
      if (L.goteiras) est('baldes', 'baldes', 109, 560, 680, 75, [[240, 640]]); if (L.apagao) est('gerador', 'gerador', 1821, 760, 890, 95, [[1680, 840]], { v: 1 });
    } else {
      L.muros = L.ilhas.map(function (b) { return [b[0] + 2, b[1] + 34, b[0] + b[2] - 2, b[1] + b[3] - 12]; }); L.nos = [];
      L.muros.forEach(function (m) { [[m[0] - 36, m[1] - 34], [m[2] + 36, m[1] - 34], [m[0] - 36, m[3] + 36], [m[2] + 36, m[3] + 36]].forEach(function (q) { if (q[0] >= L.area[0] && q[0] <= L.area[2] && q[1] >= L.area[1] && q[1] <= L.area[3]) L.nos.push(q); }); });
    }
    ['massa'].concat(ING).forEach(function (k) { var q = P[k], x = q[0], y = q[1], t = k === 'massa' ? 'massa' : 'ing', o = { k: k, v: q[2], y: y }; if (y === undefined) est(k, t, x, 244, 356, 66, [[x, 405]], o); else if (q[2]) est(k, t, x, y, y + 90, 70, emPe(x, y, 70), o); else est(k, t, x, y + 34, y + 126, 66, [[x, y + 190], [x, y]], o); });
    L.fornos.forEach(function (x, i) { est('forno' + (i + 1), 'forno', x, 200, 365, 130, [[x, 405]], { i: i }); });
    L.tm.forEach(function (q, i) { if (q[2]) est('mesa' + (i + 1), 'mesa', q[0], q[1] - 10, q[1] + 70, 70, emPe(q[0], q[1], 70), { i: i, v: 1 }); else est('mesa' + (i + 1), 'mesa', q[0], q[1], q[1] + 92, 80, [[q[0], q[1] + 156], [q[0], q[1] - 34]], { i: i }); });
    for (var k in LB) if (P[k]) est(k, k, P[k][0], (k === 'lixeira' ? 912 : 914) + B, 1080 + B, k === 'entrega' && !L.ilhas ? 140 : k === 'lixeira' && !L.ilhas ? 70 : LB[k], [[P[k][0], 868 + B]]);
    (L.goteiras || []).forEach(function (g, i) { est('goteira' + (i + 1), 'goteira', g[0], g[1] - 8, g[1] + 8, 10, [[g[0] - 76, g[1]], [g[0] + 76, g[1]], [g[0], g[1] + 62], [g[0], g[1] - 62]], { i: i }); });
    // salas: cada lugar sabe de quais salas é alcançado (bits)
    for (k in E) E[k].z = E[k].pontos.reduce(function (a, q) { return a | 1 << sala(L, q[0], q[1]); }, 0);
    return E;
  }
  function sala(L, x, y) { return L.portao ? (y < L.my + 80 ? 0 : 1) : L.cortes ? (x < L.cortes[0] ? 0 : x < L.cortes[1] ? 1 : 2) : 0; }
  FASES.forEach(function (L) { L.est = monta(L); });

  function Fase(som) { this.som = som || function () { }; this.modo = 'dificil'; this.etapa = 'sala'; this.msgN = 0; this.t = 0; this.js = []; this.L = FASES[0]; this.times = null; this.card = []; this.esp = []; this.reinicia(); }
  var F = Fase.prototype;
  F.fase = function (n) { var L = FASES.filter(function (x) { return x.id === n; })[0]; if (L && this.etapa !== 'jogo') { this.L = L; this.times = null; this.reinicia(); } };
  F.casa = function (uid) { return this.times ? this.times.filter(function (t) { return t.j(uid); })[0] || null : this; };     // a cozinha em que a pessoa está
  F.naEquipe = function (e) { return this.ativos().filter(function (p) { return p.eq === e; }); };
  F.troca = function (uid) { var p = this.j(uid); if (!p || this.etapa === 'jogo' || this.naEquipe(1 - p.eq).length >= 4) return; p.eq = 1 - p.eq; };
  F.pode = function () { var n = this.ativos().length, a = this.naEquipe(0).length, b = this.naEquipe(1).length; return this.L.duelo ? a > 0 && b > 0 && a < 5 && b < 5 : n >= this.L.min; };
  F.j = function (uid) { return this.js.filter(function (p) { return p.uid === uid; })[0]; };
  F.ativos = function () { return this.js.filter(function (p) { return p.on; }); };
  // quem chega no meio da partida fica na lista de espera e entra quando ela acaba; quem só caiu da internet volta na hora
  F.espera = function (uid) { return this.esp.filter(function (x) { return x.uid === uid; })[0]; };
  F.libera = function () { var s = this, l = this.esp; this.esp = []; this.soltando = true; l.forEach(function (x) { s.entra(x.uid, x.b); }); this.soltando = false; };
  F.entra = function (uid, boneco) {
    var p = this.j(uid), ocup = this.ativos().concat(this.esp).filter(function (x) { return x.uid !== uid; });
    if (ocup.some(function (x) { return x.b === boneco; })) return { erro: 'Esse boneco já foi escolhido. Pegue outro.', oc: ocup.map(function (x) { return x.b; }) };
    var E = this.espera(uid); if (!p && this.etapa === 'jogo' && !this.soltando && (E || this.ativos().length)) { if (!E && this.js.length + this.esp.length >= MAX) return { erro: 'A cozinha está cheia: são 10 pessoas no máximo.' }; if (!E) this.esp.push(E = { uid: uid }); E.b = boneco; return { ok: true, esp: true }; }
    if (!p && ocup.length >= MAX) return { erro: 'A cozinha está cheia: são 10 pessoas no máximo.' };
    if (this.times && this.etapa === 'jogo' && !(p && this.casa(uid))) { var e = this.times[0].ativos().length <= this.times[1].ativos().length ? 0 : 1; if (this.times[e].ativos().length >= 4) return { erro: 'As duas equipes estão cheias. Espere a próxima partida.' }; if (p) p.eq = e; }
    if (!p) { p = { uid: uid, eq: e !== undefined ? e : this.naEquipe(0).length <= this.naEquipe(1).length ? 0 : 1 }; this.js.push(p); this.poeNoLugar(p, this.js.length - 1); } p.b = boneco; p.on = true; p.c = null;
    if (this.times && this.etapa === 'jogo') (this.casa(uid) || this.times[p.eq]).entra(uid, boneco); return { ok: true };
  };
  F.sai = function (uid) { this.esp = this.esp.filter(function (x) { return x.uid !== uid; }); var p = this.j(uid); if (!p) return; p.on = false; p.c = null; p.rota = null; if (this.times) this.times.forEach(function (t) { t.sai(uid); }); if (this.etapa !== 'jogo') this.js = this.js.filter(function (x) { return x !== p; }); };
  F.poeNoLugar = function (p, i) {
    var L = this.L, cima = L.portao && i % 2 === 0, n = L.portao ? Math.floor(i / 2) : i, x = L.ver[1] + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 110;
    p.x = x; p.y = cima ? 470 : L.my + 190 + (n > 5 ? 90 : 0); if (L.nasce) { var q = L.nasce[i % L.nasce.length]; p.x = q[0]; p.y = q[1]; } p.espera = null; p.vx = p.vy = 0; p.dir = 'frente'; p.esq = false; p.passo = 0; p.mao = null; p.rota = p.ima = null; p.andou = false; p.alvo = null; p.dica = {}; p.msg = null; p.cai = 0; p.imune = 0; p.faz = 0; p.n = { ent: 0, abriu: 0, ing: 0, tombo: 0, luz: 0, agua: 0, gato: 0, rep: 0 };
  };
  F.reinicia = function () {
    var s = this; this.js = this.js.filter(function (p) { return p.on; }); this.js.forEach(function (p, i) { s.poeNoLugar(p, i); });
    this.mesas = this.L.tm.map(function () { return null; }); this.fornos = [null, null]; this.pedidos = []; this.prox = 1.5; this.num = 0; this.din = 0; this.feitas = 0; this.perdidos = 0; this.resta = TEMPO; this.msg = null; this.tocando = false;
    this.gots = (this.L.goteiras || []).map(function () { return null; }); this.proxGota = 8; this.luz = { on: true, prox: 25, g: 0 }; this.gato = null; this.portao = this.ehFechado();
    this.portas = (this.L.portas || []).map(function (x, i) { return i > 0; }); this.proxPorta = 10; this.falta = {}; this.proxFalta = 28; this.proxMuda = 40; this.fis = { e: null, t: 32, x: 0 };
  };
  // na fase do balcão, a passagem só fica fechada se houver gente dos dois lados (ninguém fica preso sozinho)
  F.lado = function (p) { return this.L.portao ? sala(this.L, p.x, p.y) : -1; };
  F.alcance = function (p) { var m = 1 << sala(this.L, p.x, p.y); if (this.L.portao) return this.portao ? m : 3; if (!this.portas.length) return 1; if (!this.portas[0] && m & 3) m |= 3; if (!this.portas[1] && m & 6) m |= 6; if (!this.portas[0] && m & 3) m |= 3; return m; };
  F.ehFechado = function () { if (!this.L.portao) return false; var s = this, a = this.ativos(); return a.some(function (p) { return s.lado(p) === 0; }) && a.some(function (p) { return s.lado(p) === 1; }); };
  F.fator = function () { return .55 + .45 * Math.max(1, this.nBase || this.ativos().length); };
  F.metas = function () { var f = this.fator0 || this.fator(); return META.map(function (m) { return Math.round(m * f / 10) * 10; }); };
  F.estrelas = function () { var d = this.din; return this.metas().filter(function (m) { return d >= m; }).length; };
  F.comeca = function () {
    this.reinicia(); this.card = this.card0 || [];
    if (this.L.duelo && !this.card0) {                     // duas equipes: uma cozinha para cada, com os mesmos pedidos na mesma ordem
      var s = this, n = Math.max(this.naEquipe(0).length, this.naEquipe(1).length), card = [];
      this.times = [0, 1].map(function (e) { var t = new Fase(s.som); t.card0 = card; t.nBase = n; t.modo = s.modo; t.fase(s.L.id); s.naEquipe(e).forEach(function (p) { t.entra(p.uid, p.b); }); t.comeca(); return t; }); this.etapa = 'jogo'; return;
    } this.fator0 = this.fator(); this.etapa = 'jogo'; this.diz('Valendo! Atenda o telefone', 'pedido'); this.som('pronto'); };
  F.diz = function (t, tipo) { this.msg = { n: ++this.msgN, t: t, k: tipo || '', ate: this.t + 2.8 }; };
  F.avisa = function (p, t, tipo) { p.msg = { n: ++this.msgN, t: t, k: tipo || 'ruim', ate: this.t + 2 }; };

  // ---- chão, caminhos e movimento
  F.muros = function () { var L = this.L, y = L.my, m = L.muros; if (!this.portao && !this.portas.length) return m; m = m.slice(); this.portas.forEach(function (f, i) { if (f) m.push(L.portas[i]); }); if (this.portao) m.push([L.portao[0], y + 34, L.portao[0] + L.portao[1], y + 126]); return m; };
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
      if (L.ilhas) { this.contorna(p, ax, ay, dx, dy, v * dt / n); continue; }
      if (ay > ax && !this.portao && (g = perto1(L.vaos, p.x, CURVA)) !== null && p.y > L.my - R && p.y < L.my + 160) { var s = limita(g - p.x, v * dt / n); if (!this.bate(p.x + s, p.y)) p.x += s; }
    }
  };

  // nas fases de ilhas: se bateu na quina de uma bancada, escorrega para o lado mais curto
  F.contorna = function (p, ax, ay, dx, dy, v) {
    var x = p.x + dx, y = p.y + dy, b = this.muros().filter(function (m) { var a = x - Math.max(m[0], Math.min(x, m[2])), c = y - Math.max(m[1], Math.min(y, m[3])); return a * a + c * c < R * R; })[0]; if (!b) return;
    var e = ay > ax ? 0 : 1, o = [p.x, p.y][e], c = b[e] - R - 2, d = b[e + 2] + R + 2, A = this.L.area, g = c < A[e] || d <= A[e + 2] && d - o < o - c ? d : c; if (Math.abs(g - o) > (e ? 75 : CURVA)) return;
    var s = limita(g - o, v), q = e ? [p.x, p.y + s] : [p.x + s, p.y]; if (!this.bate(q[0], q[1])) { p.x = q[0]; p.y = q[1]; }
  };

  // ---- o que dá para fazer em cada lugar: { p: [texto, função], u: [texto, 'abrir' ou 'gera'] }
  function tem(o) { return !!(o.p || o.u); }
  F.perto = function (p) {
    var m = null, ms = 1e9, E = this.L.est; for (var id in E) {
      var e = E[id], r = e.r, d = Math.hypot(p.x - Math.max(r[0], Math.min(p.x, r[2])), p.y - Math.max(r[1], Math.min(p.y, r[3]))); if (d > ALC) continue; if (e.tipo === 'goteira' && !this.gots[e.i]) continue;
      var s = d + Math.abs(p.x - e.x) * .25 - (p.alvo === id ? 10 : 0) + (tem(this.acoes(p, e)) ? 0 : 60); if (s < ms) { ms = s; m = e; }
    } return m;
  };
  F.temCaixote = function (k) { var c = function (h) { return h && h.t === 'caixote' && h.k === k; }; return this.js.some(function (p) { return c(p.mao); }) || this.mesas.some(c); };
  F.baldesFora = function () { return this.js.filter(function (p) { return p.mao && p.mao.t === 'balde'; }).length + this.gots.filter(function (g) { return g && g.balde; }).length; };
  F.acoes = function (p, e) {
    var s = this, h = p.mao, o = {}, pz = h && h.t === 'pizza' ? h : null;
    var poe = function (z, k) { if (z.st !== 'crua') return s.avisa(p, 'Essa já foi ao forno'); if (z.ing.indexOf(k) >= 0) return s.avisa(p, 'Já tem ' + NOME[k]); if (k !== 'molho' && z.ing.indexOf('molho') < 0) return s.avisa(p, 'Primeiro o molho'); z.ing.push(k); p.n.ing++; s.som('poe'); return true; };
    if (e.tipo === 'massa' && !h) o.p = ['Pegar massa', function () { p.mao = { t: 'bola', a: 0 }; s.som('pega'); }];
    else if (e.tipo === 'ing') {
      if (h && h.t === 'caixote') { if (h.k === e.k) o.p = [this.falta[e.k] ? 'Repor ' + NOME[e.k] : 'Devolver', function () { if (s.falta[e.k]) { delete s.falta[e.k]; p.n.rep++; s.diz('Chegou ' + NOME[e.k] + '!', 'bom'); } p.mao = null; s.som('pronto'); }]; }
      else if (this.falta[e.k]) o.p = ['Acabou!', function () { s.avisa(p, 'Acabou ' + NOME[e.k] + '! Busque no estoque'); }];
      else if (!h) o.p = ['Pegar ' + NOME[e.k], function () { p.mao = { t: 'ing', k: e.k }; s.som('pega'); }];
      else if (pz && pz.st === 'crua' && pz.ing.indexOf(e.k) < 0) o.p = ['Pôr ' + NOME[e.k], function () { poe(pz, e.k); }];
      else if (h.t === 'ing' && h.k === e.k) o.p = ['Devolver', function () { p.mao = null; s.som('poe'); }];
    } else if (e.tipo === 'mesa') {
      var m = this.mesas[e.i];
      if (h && h.t === 'balde') return o;
      if (h && !m) o.p = ['Pôr na mesa', function () { s.mesas[e.i] = h; p.mao = null; s.som('poe'); }];
      else if (h && h.t === 'ing' && m && m.t === 'pizza') o.p = ['Pôr ' + NOME[h.k], function () { if (poe(m, h.k)) p.mao = null; }];
      else if (h && h.t === 'ing' && m && m.t === 'bola') o.p = ['Abra a massa antes', function () { s.avisa(p, 'Abra a massa antes'); }];
      else if (!h && m) { if (m.t === 'bola') o.u = ['Abrir massa', 'abrir']; o.p = [m.t === 'pizza' ? 'Pegar pizza' : m.t === 'bola' ? 'Pegar massa' : 'Pegar ' + (m.t === 'caixote' ? 'caixote' : NOME[m.k]), function () { p.mao = m; s.mesas[e.i] = null; s.som('pega'); }]; }
    } else if (e.tipo === 'estoque') {
      var fk = Object.keys(this.falta).filter(function (k) { return !s.temCaixote(k); })[0];
      if (!h && fk) o.p = ['Pegar caixote', function () { p.mao = { t: 'caixote', k: fk }; s.som('pega'); s.avisa(p, 'Leve até ' + (/^(molho|queijo|manj)/.test(fk) ? 'o ' : 'a ') + NOME[fk], 'pedido'); }]; else if (h && h.t === 'caixote') o.p = ['Devolver', function () { p.mao = null; s.som('poe'); }];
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
  F.vai = function (uid, id, quieto) {                             // modo fácil: anda sozinho e faz a ação
    var p = this.j(uid), e = this.L.est[id], s = this; if (!p || !e || this.etapa !== 'jogo') return; var m = null, ml = 1e9; p.espera = null;
    e.pontos.forEach(function (q) { if (s.bate(q[0], q[1])) return; var c = s.caminho([p.x, p.y], q); if (!c) return; var l = 0, a = [p.x, p.y]; c.forEach(function (b) { l += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; }); if (l < ml) { ml = l; m = c; } });
    if (m) p.rota = { id: id, l: m }; else if (this.portas.length) {                         // vai de sala em sala: passa pela porta aberta ou espera na frente da fechada
      var a = sala(this.L, p.x, p.y), z = [0, 1, 2].filter(function (k) { return e.z & 1 << k; }).sort(function (x, y) { return Math.abs(x - a) - Math.abs(y - a); })[0], d = z > a ? 1 : -1, i = d > 0 ? a : a - 1, r = this.L.portas[i]; if (!r) return;
      var alvo = [this.portas[i] ? (d > 0 ? r[0] - 60 : r[2] + 60) : (d > 0 ? r[2] + 60 : r[0] - 60), 862 - this.js.indexOf(p) % 3 * 22], c = this.caminho([p.x, p.y], alvo); p.espera = id; p.tEsp = this.t + .3; p.rota = c && Math.hypot(alvo[0] - p.x, alvo[1] - p.y) > 4 ? { id: id, l: c, meio: true } : null; if (!quieto && this.portas[i]) this.avisa(p, 'Esperando a porta abrir', 'pedido');
    } else this.avisa(p, 'Fica do outro lado do balcão. Peça ajuda!');
  };
  F.vira = function (p, e) { if (e.v) { p.dir = 'lado'; p.esq = p.x > e.x; return; } p.dir = (e.r[1] + e.r[3]) / 2 < p.y ? 'costas' : 'frente'; };

  F.move = function (p, dt) {
    var c = p.c || { x: 0, y: 0, u: 0 }, s = this, ix = c.x || 0, iy = c.y || 0, m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; m = 1; } var abre = !!c.u, x0 = p.x, y0 = p.y, vel0 = Math.hypot(p.vx, p.vy);
    if (p.msg && this.t > p.msg.ate) p.msg = null; if (p.imune > 0) p.imune -= dt;
    if (p.cai > 0) { p.cai -= dt; if (p.cai > .6) { var ex = p.ex * dt * 260, ey = p.ey * dt * 260; if (!this.bate(p.x + ex, p.y + ey)) { p.x += ex; p.y += ey; } } p.vx = p.vy = p.passo = 0; p.rota = p.ima = null; p.faz = 0; if (p.cai <= 0) p.imune = 1.6; return; }
    var poca = this.gots.some(function (g, i) { if (!g || g.r < 22) return false; var q = s.L.goteiras[i], dx = (p.x - q[0]) / g.r, dy = (p.y - q[1]) / (g.r * .45); return dx * dx + dy * dy < 1; }), v = VEL;
    if (poca) { if (this.modo === 'facil') v *= .45; else if (p.imune <= 0 && vel0 > 120) { p.cai = 1.1; p.ex = p.vx / vel0; p.ey = p.vy / vel0; p.n.tombo++; this.som('tombo'); return; } }
    if (m > .05) p.rota = p.espera = null; if (p.espera && !p.rota && this.t > p.tEsp) this.vai(p.uid, p.espera, true);
    if (p.rota) {
      var r = p.rota, falta = v * dt;
      while (r.l.length && falta > 0) { var q = r.l[0], dx = q[0] - p.x, dy = q[1] - p.y, d = Math.hypot(dx, dy), w = Math.min(1, falta / (d || 1)); if (this.portas.length && d && this.bate(p.x + dx * w, p.y + dy * w)) { this.vai(p.uid, r.id, true); break; } if (d <= falta) { p.x = q[0]; p.y = q[1]; falta -= d; r.l.shift(); } else { p.x += dx / d * falta; p.y += dy / d * falta; falta = 0; } }
      if (p.rota === r && r.meio) { if (!r.l.length) p.rota = null; }
      else if (p.rota === r && !r.l.length && p.x === x0 && p.y === y0) { var ac = this.acoes(p, this.L.est[r.id]); p.alvo = r.id; if (ac.u) abre = r.fez = true; else { p.rota = null; if (!r.fez && ac.p) { this.vira(p, this.L.est[r.id]); ac.p[1](); } } }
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
    this.t += dt; if (this.etapa !== 'jogo') return; var s = this, at = this.ativos(), n = this.nBase || at.length; if (!n) return;
    if (this.times) { if (!at.length) return; this.times.forEach(function (t) { t.anda(dt); }); if (this.times[0].etapa === 'fim') this.etapa = 'fim'; return; } this.portao = this.ehFechado();
    at.forEach(function (p) { s.move(p, dt); });
    if (this.msg && this.t > this.msg.ate) this.msg = null;
    this.resta -= dt; if (this.resta <= 0) { this.resta = 0; this.etapa = 'fim'; this.tocando = false; this.msg = null; this.fis.e = null; this.js.forEach(function (p) { p.rota = null; p.vx = p.vy = p.passo = p.faz = p.cai = 0; p.msg = null; }); this.som('dinheiro'); return; }
    if (this.resta < 10 && Math.floor(this.resta) !== Math.floor(this.resta + dt)) this.som('tique');
    this.fornos.forEach(function (f, i) { if (!f) return; var a = f.t; f.t += dt; if (a < ASSA && f.t >= ASSA) { f.z.st = 'assada'; s.som('forno_ok'); s.diz('Pizza pronta no forno ' + (i + 1), 'bom'); } if (a < ASSA + QUEIMA && f.t >= ASSA + QUEIMA) { f.z.st = 'queimada'; s.som('erro'); s.diz('Queimou a pizza do forno ' + (i + 1), 'ruim'); } });
    this.pedidos.slice().forEach(function (q) { q.p -= dt; if (q.p <= 0) { s.pedidos.splice(s.pedidos.indexOf(q), 1); s.tocando = s.pedidos.some(function (x) { return !x.ok; }); s.perdidos++; s.som('erro'); s.diz('O cliente ' + q.n + ' desistiu', 'ruim'); } });
    var max = n < 3 ? 3 : n < 6 ? 4 : 5; this.prox -= dt; if (this.prox <= 0 && this.pedidos.length < max) { var L = Object.keys(SABOR); var ks = this.num++; if (!this.card[ks]) this.card[ks] = ORDEM[ks] || L[Math.floor(Math.random() * L.length)]; this.pedidos.push({ n: this.num, s: this.card[ks], p: PACIENCIA, ok: false }); this.tocando = true; this.prox = Math.max(7, 26 / (.6 + .4 * n)); }
    if (this.tocando && Math.floor(this.t / 2.4) !== Math.floor((this.t - dt) / 2.4)) this.som('toca');
    if (this.L.goteiras) this.chove(dt, n); if (this.L.apagao) this.escurece(dt); if (this.L.portas) this.reveza(dt); if (this.L.acaba) this.esgota(dt, n); if (this.L.muda) this.mudaPedido(dt); if (this.L.fiscal) this.fiscaliza(dt);
  };
  F.reveza = function (dt) {                               // uma porta abre quando a outra fecha; não fecha em cima de ninguém
    var s = this; this.proxPorta -= dt; if (this.proxPorta > 0) return; var i = this.portas[0] ? 1 : 0, r = this.L.portas[i];
    if (this.ativos().some(function (p) { return p.x > r[0] - R - 2 && p.x < r[2] + R + 2 && p.y > r[1] - R - 2; })) return;
    this.portas = [i === 0, i === 1]; this.proxPorta = 10; s.som('forno');
  };
  F.esgota = function (dt, n) {
    this.proxFalta -= dt; if (this.proxFalta > 0) return; this.proxFalta = n < 5 ? 34 : 24; if (Object.keys(this.falta).length >= (n < 5 ? 1 : 2)) return;
    var s = this, L = ING.filter(function (k) { return !s.falta[k]; }), k = L[Math.floor(Math.random() * L.length)]; this.falta[k] = true; this.som('erro'); this.diz('Acabou ' + NOME[k] + '! Busque no estoque', 'ruim');
  };
  F.mudaPedido = function (dt) {
    this.proxMuda -= dt; if (this.proxMuda > 0) return; var q = this.pedidos.filter(function (x) { return x.ok && !x.mudou && x.p > PACIENCIA * .55; })[0]; if (!q) { this.proxMuda = 3; return; }
    var L = Object.keys(SABOR).filter(function (k) { return k !== q.s; }); q.s = L[Math.floor(Math.random() * L.length)]; q.mudou = this.t; q.p = Math.min(PACIENCIA, q.p + 25); this.proxMuda = 38; this.som('toca'); this.diz('O cliente ' + q.n + ' mudou: agora quer ' + q.s, 'pedido');
  };
  F.fiscaliza = function (dt) {                            // avisa, entra, olha as mesas, multa ou elogia, vai embora
    var z = this.fis; z.t -= dt;
    if (!z.e) { if (z.t <= 0 && this.resta > 25) { z.e = 'aviso'; z.t = 11; z.x = -90; this.som('toca'); } }
    else if (z.e === 'aviso') { if (!this.msg) this.diz('Fiscal chegando! Esvazie as mesas', 'ruim'); if (z.t <= 0) z.e = 'entra'; }
    else if (z.e === 'entra') { z.x += dt * 420; if (z.x >= 960) { z.x = 960; z.e = 'olha'; z.t = 1.6; } }
    else if (z.e === 'olha') {
      if (z.t > 0) return; var m = this.mesas.filter(Boolean).length, g = Math.min(60, m * 15); z.e = 'sai'; z.ok = !m;
      if (m) { this.din = Math.max(0, this.din - g); this.som('erro'); this.diz('Multa de R$ ' + g + ': ' + m + (m === 1 ? ' mesa suja' : ' mesas sujas'), 'ruim'); } else { this.din += 20; this.som('dinheiro'); this.diz('Tudo limpo! O fiscal deu R$ 20', 'bom'); }
    } else { z.x += dt * 420; if (z.x > 2010) { z.e = null; z.t = 36; } }
  };
  F.chove = function (dt, n) {
    var s = this; this.proxGota -= dt;
    if (this.proxGota <= 0) { var v = []; this.gots.forEach(function (g, i) { if (!g) v.push(i); }); if (this.gots.length - v.length < (n < 5 ? 3 : 4)) { var i = this.num < 2 && !this.gots[0] ? 0 : v[Math.floor(Math.random() * v.length)]; this.gots[i] = { r: 12, balde: null, t: 0 }; this.som('gota'); this.diz('Nova goteira! Leve um balde', 'ruim'); } this.proxGota = n < 5 ? 15 : 11; }
    this.gots.forEach(function (g) { if (!g) return; if (!g.balde) g.r = Math.min(66, g.r + dt * 7); else { g.r = Math.max(0, g.r - dt * 30); if (!g.fim) { g.balde.n = Math.min(1, g.balde.n + dt / 14); if (g.balde.n >= 1) { g.fim = true; s.som('agua'); } } } });
  };
  F.escurece = function (dt) {
    var s = this, z = this.luz, W = this.L.W; if (z.on) { z.prox -= dt; if (z.prox <= 0) { z.on = false; z.g = 0; this.som('apaga'); this.diz('Apagão! Corra até o gerador', 'ruim'); this.proxGato = 3; } }
    var G = this.gato;
    if (!G) { if (z.on) return; this.proxGato -= dt; if (this.proxGato > 0) return; this.proxGato = 2; var c = []; this.mesas.forEach(function (m, i) { if (m) c.push(i); }); if (!c.length) return; var i = c[Math.floor(Math.random() * c.length)], x = this.L.tm[i][0]; this.gato = { x: x > W / 2 ? W + 80 : -80, y: this.L.tm[i][1] + 26, i: i, e: 'vem', t: 0 }; this.som('gato'); return; }
    var alvo = G.e === 'foge' ? G.sx : this.L.tm[G.i][0], d = alvo - G.x; G.esq = d < 0; if (Math.abs(d) > 4) { G.x += Math.sign(d) * Math.min(Math.abs(d), dt * (G.e === 'foge' ? 620 : 300)); } else if (G.e === 'foge') { this.gato = null; return; }
    else { G.t += dt; if (!this.mesas[G.i]) { G.e = 'foge'; G.sx = G.x > W / 2 ? W + 80 : -80; } else if (G.t > 1.6) { G.leva = this.mesas[G.i]; this.mesas[G.i] = null; G.e = 'foge'; G.sx = G.x > W / 2 ? W + 80 : -80; this.som('gato'); this.diz('O gato roubou da mesa!', 'ruim'); } }
    if (G.e === 'vem') this.ativos().some(function (p) { if (Math.abs(p.x - G.x) < 95 && Math.abs(p.y - G.y) < 150) { G.e = 'foge'; G.sx = G.x > W / 2 ? W + 80 : -80; p.n.gato++; s.som('gato'); s.diz('O gato fugiu!', 'bom'); return true; } });
  };
  F.premios = function () {                                // brincadeira do final: cada pessoa ganha no máximo um
    if (this.times) return this.times[0].premios().slice(0, 2).concat(this.times[1].premios().slice(0, 2)); var A = this.js, dados = [['ent', 'Entregador da noite', 1], ['rep', 'Rei do estoque', 2], ['luz', 'Eletricista', 2], ['gato', 'Espanta-gato', 1], ['agua', 'Caça-goteira', 2], ['tombo', 'Patinador', 1], ['abriu', 'Mão na massa', 2], ['ing', 'Rei do recheio', 4]], ja = [], o = [];
    dados.forEach(function (d) { var m = null; A.forEach(function (p) { if (ja.indexOf(p) < 0 && p.n[d[0]] >= d[2] && (!m || p.n[d[0]] > m.n[d[0]])) m = p; }); if (m && o.length < 4) { ja.push(m); o.push([m.b, d[1]]); } }); return o;
  };

  F.ve = function (uid) {                                  // o que cada celular precisa saber
    var p = this.j(uid), s = this, E = this.espera(uid); if (E) return { et: 'espera', js: this.ativos().map(function (x) { return x.b; }) }; if (!p) return null; var a = this.ativos(), c = this.times && this.etapa === 'jogo' && this.casa(uid); if (c) { o = c.ve(uid); o.adm = a[0] === p; o.eq = p.eq; return o; }
    var o = { et: this.etapa, md: this.modo, fa: this.L.id, adm: a[0] === p, js: a.map(function (x) { return x.b; }) };
    if (this.L.duelo) { o.eq = p.eq; if (this.etapa !== 'jogo') { o.eqs = a.map(function (x) { return x.eq; }); if (this.times) o.pl = this.times.map(function (t) { return t.din; }); } }
    if (this.etapa !== 'jogo') { o.din = this.din; o.es = this.estrelas(); o.np = this.feitas; return o; }
    var d = p.dica || {}, g = p.msg || (this.msg && this.msg.k !== 'ruim' || this.msg && /Apagão|goteira|gato|Acabou|iscal|Multa/.test(this.msg.t) ? this.msg : null);
    o.d = [d.p ? d.p[0] : '', d.u ? d.u[0] : '']; o.r = p.rota ? p.rota.id : p.espera; o.m = p.mao ? desc(p.mao) : ''; o.pd = this.pedidos.map(function (q) { return [q.n, q.ok ? q.s : '']; }); o.g = g ? [g.n, g.t, g.k] : null; o.tl = this.tocando; if (p.cai > 0) o.q = 1;
    if (this.modo === 'facil') {
      o.xy = [Math.round(p.x / 12) * 12, Math.round(p.y / 12) * 12]; if (this.L.portao) o.po = this.portao ? 1 : 0; if (this.portas.length) o.ps = this.portas.map(function (x) { return x ? 1 : 0; });
      o.ms = this.mesas.map(function (m) { return !m ? '' : m.t === 'pizza' ? 'pizza' : m.t === 'bola' ? 'massa' : m.t === 'caixote' ? 'caixote' : m.k; }); o.f = this.fornos.map(function (f) { return !f ? 0 : f.t < ASSA ? 1 : f.t < ASSA + QUEIMA ? 2 : 3; });
      if (this.portao || this.portas.length) o.zo = this.alcance(p); if (this.L.acaba) o.va = Object.keys(this.falta); if (this.L.goteiras) o.gt = this.gots.map(function (x) { return !x ? 0 : !x.balde ? 1 : x.fim ? 3 : 2; }); if (this.L.apagao) o.lz = this.luz.on;
    } return o;
  };
  function desc(h) { return h.t === 'balde' ? (h.n > .1 ? 'balde com água' : 'balde vazio') : h.t === 'bola' ? 'massa' : h.t === 'caixote' ? 'caixote de ' + NOME[h.k] : h.t === 'ing' ? NOME[h.k] : h.st === 'queimada' ? 'pizza queimada' : h.cx ? 'pizza na caixa' : h.st === 'assada' ? 'pizza assada' : h.ing.length ? 'pizza crua com ' + h.ing.map(function (k) { return NOME[k]; }).join(', ') : 'massa aberta'; }
  G.Fase = Fase; G.PIZZA = { CORES: CORES, FASES: FASES, NOME: NOME, TEMPO: TEMPO, ASSA: ASSA, QUEIMA: QUEIMA, PACIENCIA: PACIENCIA, SABOR: SABOR, MAX: MAX, EQ: [['Equipe Tomate', '#c92a2a'], ['Equipe Manjericão', '#1b7f4b']] };
})(typeof window !== 'undefined' ? window : globalThis);
