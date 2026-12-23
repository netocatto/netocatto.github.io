// Código único da sessão: a TV usa o mesmo código em todos os jogos e os celulares seguem a TV de um jogo para o outro.
// No banco, cada jogo abre a sala LETRA+CÓDIGO (ex.: PKT7M é a Pizzaria da sessão KT7M). A sala só com o código (KT7M) marca que a sessão existe.
(function (G) {
  var JOGOS = {                                            // letra: nome e endereço no celular
    D: ['Desenha Aí!', '../desenha-ai/?sala='], T: ['Telefone sem fio', '../desenha-ai/?jogo=telefone&sala='], B: ['Jogo das Bandeiras', '../desenha-ai/?jogo=bandeiras&sala='],
    M: ['Qual é a música?', '../qual-e-a-musica-tv/?sala='], P: ['Pizzaria', '../pizza/celular.html?sala='], E: ['Escape', '../escape/celular.html?sala='], C: ['Dominó de baralho', '../domino-baralho/celular.html?sala='], R: ['Rummikub', '../rummikub/celular.html?sala='], K: ['Truco', '../truco-boteco/celular.html?sala='], N: ['Nave Dorme', '../nave-dorme/celular.html?sala='], S: ['Sherlock', '../detetive/celular.html?sala='], J: ['Pirata Maluco', '../pirata-maluco/celular.html?sala='], G: ['Brasil em Jogo', '../brasil-em-jogo/celular.html?sala='], F: ['Segue o Fluxo', '../segue-o-fluxo/celular.html?sala='], X: ['Não Pode', '../nao-pode/celular.html?sala='], V: ['Escape 3D (teste)', '../escape/novo/celular.html?sala=']
  };
  var RENOVA = 2 * 3600e3, VELHA = 12 * 3600e3, S = { JOGOS: JOGOS }, atual = null, saindo = false;
  function le(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function grava(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function host(c) { return 'salas/' + c + '/host'; }

  // ---------------------------------------------------------------- TV
  function nova(tira) {                                    // tira = códigos antigos que ainda precisam sair do banco
    var A = 'ABCDEFGHJKMNPQRTUVWXYZ', r = function (x) { return x[Math.floor(Math.random() * x.length)]; };
    atual = { cod: r(A) + r(A) + r(A) + r('23456789'), em: Date.now(), ord: [], tira: tira || [] }; grava('ses_tv', atual); return atual;
  }
  function tv(limite) {
    var s = le('ses_tv') || atual; if (!s || !/^[A-Z]{3}[2-9]$/.test(s.cod) || !s.ord) return nova();
    var idade = Date.now() - s.em; if (idade > limite || idade < -60000) return nova((s.tira || []).concat(s.cod).slice(-6)); return atual = s;
  }
  // no menu, o código vale 2 horas. Dentro de um jogo ele nunca muda (só descarta o de outro dia).
  S.menu = function () { return tv(RENOVA).cod; };
  S.tv = function () { return tv(VELHA).cod; };
  // ordem de chegada na sessão: quem chegou antes é o administrador em todos os jogos
  S.ordem = function (uid) { var s = tv(VELHA), i = s.ord.indexOf(uid); if (i < 0) { i = s.ord.push(uid) - 1; grava('ses_tv', s); } return i; };
  function apaga(db, sala) { return Promise.resolve(db.get(host(sala))).then(function (h) { if (h && h.uid === db.uid) return db.remove('salas/' + sala); }).catch(function () { }); }
  // a TV só tem um jogo aberto por vez: apaga as salas dos outros, que podem ter sobrado se a página foi fechada de repente
  S.limpa = function (db, menos) { var c = atual.cod; return Promise.all(Object.keys(JOGOS).filter(function (l) { return l !== menos; }).map(function (l) { return apaga(db, l + c); })); };
  // marca a sessão no banco e apaga as antigas desta TV
  S.marca = function (db) {
    var s = atual; s.tira.forEach(function (c) { [''].concat(Object.keys(JOGOS)).forEach(function (l) { apaga(db, l + c); }); });
    if (s.tira.length) { s.tira = []; grava('ses_tv', s); }
    return Promise.resolve(db.get(host(s.cod))).catch(function () { return null; }).then(function (h) {
      if (h && h.uid !== db.uid) { nova(); return S.marca(db); }                                   // outra casa já usa esse código
      return h ? s.cod : Promise.resolve(db.set(host(s.cod), { uid: db.uid, criado: db.TS, online: true })).then(function () { return s.cod; });
    });
  };
  // ---------------------------------------------------------------- senha: a sessão só vale depois que alguém digita a senha no celular
  // Guarda-se só um resumo (SHA-256) da senha. A liberação vale para o código da sessão: quando o código muda, pede de novo.
  var CHAVE = '3f184aedcb1f865b3f68af696cc70bdf3ef6798b658f6d0703b39778e964871f';
  function hex(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function sha(t) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)).then(hex); }
  var CHAVE_DEV = 'e7fbd70d16709eac23e85b3b52b34ba1e449b45912b5ed4bb2cded73dabfa55c';   // senha do modo de testes: mostra também os jogos em desenvolvimento
  function selo(cod) { return sha(CHAVE + '|' + cod); }
  function seloDev(cod) { return sha(CHAVE_DEV + '|' + cod); }
  // o celular deixa o selo na própria presença; a TV confere e copia para o host da sessão, que todos podem ler
  S.libera = function (db, cod, senha) {                // celular: confere a senha e pede a liberação
    return sha('jogos-na-tv|' + String(senha || '').trim()).then(function (h) { if (h !== CHAVE && h !== CHAVE_DEV) return false; return Promise.all([selo(cod), seloDev(cod)]).then(function (s) { var o = { libera: s[0], nm: S.nome() || '', vivo: db.TS || Date.now() }; if (h === CHAVE_DEV) o.dev = s[1]; return Promise.resolve(db.set('salas/' + cod + '/presenca/' + db.uid, o)).then(function () { return true; }); }); });
  };
  S.vigia = function (db, cod) {                        // TV: quem mandou o selo certo libera a sessão e vira o administrador
    return db.onValue('salas/' + cod + '/presenca', function (x) { Promise.all([selo(cod), seloDev(cod)]).then(function (s) { var v = s[0], k = Object.keys(x || {}).filter(function (k) { return x[k] && x[k].libera === v; }); if (!k.length) return; var dev = k.some(function (q) { return x[q].dev === s[1]; }); Promise.resolve(db.get(host(cod))).then(function (h) { if (!h || h.uid !== db.uid) return; var m = { ok: v }; if (!h.adm || !x[h.adm]) m.adm = k[0]; if (dev && h.dev !== s[1]) m.dev = s[1]; if (h.ok !== v || m.adm || m.dev) return db.update(host(cod), m); }).catch(function () { }); }); });
  };
  S.liberada = function (db, cod, cb) {                 // avisa (true/false) sempre que muda; devolve a função que para de ouvir
    return db.onValue(host(cod), function (x) { if (!x || !x.ok) return cb(false, false); Promise.all([selo(cod), seloDev(cod)]).then(function (s) { cb(x.ok === s[0], x.dev === s[1]); }); });   // segundo valor: modo de testes
  };
  function confere(db, cod) { if (G.__bancoTeste && !G.__testaSenha) return Promise.resolve(true); return Promise.resolve(db.get(host(cod))).catch(function () { return null; }).then(function (x) { return x && x.ok ? selo(cod).then(function (v) { return x.ok === v; }) : false; }); }

  // ---------------------------------------------------------------- administrador da sessão (quem digitou a senha)
  // Cada celular marca na presença a hora do último toque. Sem toque do administrador por 20 minutos, a TV passa o posto
  // para quem tocou por último; se ninguém tocou nesse tempo, a TV encerra a sessão. O administrador manda comandos pela presença.
  var PARADO = 20 * 60e3;
  S.encerra = function () { var c = tv(VELHA).cod; nova([c].concat(atual.tira || []).slice(-6)); };       // a TV troca de código; o antigo sai do banco no próximo S.marca
  S.cuida = function (db, cod, cmd, fim) {              // TV. cmd(a, v): comando do administrador. fim(): a sessão acabou
    var pres = {}, h = null, feito = 0, acabou = false;
    function ve() {                                     // o último comando feito fica no host, para não repetir quando a TV volta ao menu
      if (!h || !h.ok || !h.adm || h.uid !== db.uid) return; var c = pres[h.adm] && pres[h.adm].cmd;
      if (!c || !c.n || c.n === h.cmd || c.n === feito) return; feito = c.n; Promise.resolve(db.update(host(cod), { cmd: c.n })).then(function () { cmd(c.a, c.v); }, function () { });
    }
    var a = db.onValue('salas/' + cod + '/presenca', function (x) { pres = x || {}; ve(); });
    var b = db.onValue(host(cod), function (x) { h = x; ve(); });
    function confere() {
      if (acabou || !h || !h.ok || h.uid !== db.uid) return; var agora = Date.now(), vivos = Object.keys(pres).filter(function (u) { return pres[u] && agora - (pres[u].vivo || 0) < PARADO; });
      if (!vivos.length) { acabou = true; S.encerra(); return fim(); }
      if (vivos.indexOf(h.adm) < 0) { vivos.sort(function (p, q) { return pres[q].vivo - pres[p].vivo; }); Promise.resolve(db.update(host(cod), { adm: vivos[0] })).catch(function () { }); }
    }
    var t = setInterval(confere, 30000);
    return function () { a(); b(); clearInterval(t); };
  };
  // celular: marca que está ativo (ao abrir e a cada toque, no máximo uma vez por minuto)
  S.ativo = function (db, cod) {
    var ult = 0, p = 'salas/' + S.curto(cod) + '/presenca/' + db.uid;
    function marca() { var n = Date.now(); if (n - ult < 60000) return; ult = n; try { Promise.resolve(db.set(p + '/vivo', db.TS || n)).catch(function () { }); if (S.nome()) Promise.resolve(db.set(p + '/nm', S.nome())).catch(function () { }); } catch (e) { } }
    marca(); ['pointerdown', 'keydown'].forEach(function (e) { addEventListener(e, marca, true); });
  };
  S.manda = function (db, cod, a, v) { return db.set('salas/' + S.curto(cod) + '/presenca/' + db.uid + '/cmd', { a: a, v: v || '', n: Date.now() }); };

  // abre a sala de um jogo e devolve o código inteiro (letra + sessão). limpa = joga fora o que sobrou de uma sala anterior
  S.abre = function (db, letra, limpa) {
    S.tv(); return S.marca(db).then(function (c) { return confere(db, c).then(function (ok) { if (!ok) { location.replace(location.origin + '/'); return new Promise(function () { }); } return c; }); }).then(function (c) {   // sem senha, a TV volta ao menu
      S.limpa(db, letra); var sala = letra + c, dados = { uid: db.uid, criado: db.TS, online: true };
      return (limpa ? Promise.resolve(db.remove('salas/' + sala)).catch(function () { }) : Promise.resolve()).then(function () { return db.set(host(sala), dados); }).then(function () {
        // a despedida da página anterior pode chegar atrasada e marcar a sala nova como fechada: corrige
        db.onValue(host(sala), function (h) { if (saindo) return; if (!h) Promise.resolve(db.set(host(sala), dados)).catch(function () { }); else if (h.online === false) Promise.resolve(db.update(host(sala), { online: true })).catch(function () { }); });
        if (!G.__bancoTeste) S.cuida(db, c, function () { }, function () { saindo = true; location.replace(location.origin + '/'); });
        return sala;
      });
    });
  };
  S.fecha = function () { saindo = true; };
  if (G.addEventListener) { addEventListener('pagehide', function () { saindo = true; }); }

  // ---------------------------------------------------------------- celular
  var par = new URLSearchParams(G.location ? location.search : ''), aba = par.has('aba') ? '&aba=1' : '', foi = false;
  S.curto = function (sala) { return String(sala || '').slice(-4); };
  function vai(u) { if (foi) return; foi = true; location.replace(u); }
  S.vai = function (sala) { vai(JOGOS[sala[0]][1] + sala + aba); };
  S.entrar = function (cod) { vai('../entrar/?sala=' + S.curto(cod) + aba); };
  // avisa quando algum jogo da sessão abre na TV; fora = letra que não interessa. Devolve uma função que para de ouvir
  S.ouve = function (db, cod, fora, cb) {
    var para = Object.keys(JOGOS).filter(function (l) { return l !== fora; }).map(function (l) { return db.onValue(host(l + cod), function (h) { if (h && h.online !== false) cb(l + cod, h); }); });
    return function () { para.forEach(function (p) { p(); }); };
  };
  // dentro de um jogo: quando a TV fecha este e abre outro, o celular vai junto
  S.segue = function (db, sala) {
    if (!JOGOS[sala[0]] || sala.length !== 5) return; var cod = S.curto(sala), para = null, t = 0, h = null; S.ativo(db, cod);
    db.onValue(host(sala), function (x) {
      h = x; clearTimeout(t); if (x && x.online !== false) { if (para) para(); para = null; return; }
      if (!para) para = S.ouve(db, cod, sala[0], function (nova) { if (!h || h.online === false) S.vai(nova); });
      if (!x) t = setTimeout(function () { vai('../entrar/?de=jogo&sala=' + cod + aba); }, 1500);
    });
  };
  // quem já entrou com nome nesta sessão não precisa digitar de novo no jogo seguinte
  var MEM = function () { return aba ? sessionStorage : localStorage; };       // ?aba=1 é outra pessoa no mesmo navegador
  function pega(m, k) { try { return m().getItem(k); } catch (e) { return null; } }
  S.lembra = function (sala) { try { MEM().setItem('ses_cel', S.curto(sala)); } catch (e) { } };
  S.conhece = function (sala) { return pega(MEM, 'ses_cel') === S.curto(sala) && !!S.nome() && S.temBoneco(); };
  // a figurinha também é escolhida uma vez só, ao entrar na sessão, e vale para todos os jogos (a Pizzaria tem os bonecos dela)
  S.boneco = function (b) { if (b === undefined) return pega(MEM, 'ses_bon') || ''; try { MEM().setItem('ses_bon', b); } catch (e) { } };
  S.temBoneco = function () { var b = S.boneco(), L = G.JOGAVEIS || G.ELENCO; return !!b && (!L || L.some(function (e) { return e[0] === b; })); };
  S.limpaNome = function (t) { return String(t || '').replace(/\s+/g, ' ').trim().slice(0, 14); };
  // um nome só para todos os jogos (os nomes guardados antes desta versão também valem)
  S.nome = function (n) {
    if (n === undefined) { var L = function () { return localStorage; }; return S.limpaNome(pega(MEM, 'ses_nome') || pega(L, 'ses_nome') || pega(L, 'qm_nome') || pega(L, 'da_name')); }
    try { MEM().setItem('ses_nome', S.limpaNome(n)); } catch (e) { }
  };

  // ---------------------------------------------------------------- banco, para o menu e a página de entrar
  function carrega(src) { return new Promise(function (ok, nao) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = nao; document.head.appendChild(s); }); }
  S.conecta = function (raiz) {
    if (G.__bancoTeste) return G.__bancoTeste(); var F = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
    return carrega(F + 'app-compat.js').then(function () { return Promise.all([carrega(F + 'auth-compat.js'), carrega(F + 'database-compat.js'), carrega(raiz + 'pizza/firebase-config.js')]); }).then(function () {
      var fb = G.firebase, app = fb.initializeApp(G.FIREBASE_CONFIG, aba ? 'aba' : '[DEFAULT]'), auth = fb.auth(app), P = fb.auth.Auth.Persistence;
      return auth.setPersistence(aba ? P.SESSION : P.LOCAL).catch(function () { }).then(function () { return new Promise(function (r) { var u = auth.onAuthStateChanged(function (x) { u(); r(x); }); }); }).then(function (u) { return u || auth.signInAnonymously().then(function (c) { return c.user; }); }).then(function (u) {
        var ref = function (p) { return fb.database(app).ref(p); };
        return { uid: u.uid, TS: fb.database.ServerValue.TIMESTAMP, set: function (p, v) { return ref(p).set(v); }, update: function (p, v) { return ref(p).update(v); }, remove: function (p) { return ref(p).remove(); }, get: function (p) { return ref(p).get().then(function (s) { return s.val(); }); },
          onValue: function (p, cb) { var r = ref(p), h = r.on('value', function (s) { cb(s.val()); }, function () { }); return function () { r.off('value', h); }; } };
      });
    });
  };
  G.Sessao = S;
})(window);
