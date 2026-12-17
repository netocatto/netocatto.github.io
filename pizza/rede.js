// Conexão TV <-> celular. O Firebase apresenta os dois; depois eles conversam direto (WebRTC). Sem conexão direta, segue pelo Firebase.
(function (G) {
  var GELO = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
  function banco() {
    if (G.__bancoTeste) return G.__bancoTeste();
    return new Promise(function (ok, nao) {
      var fb = G.firebase, aba = new URLSearchParams(location.search).has('aba'); if (!fb) return nao(new Error('Sem internet para abrir a sala.'));
      var app = fb.initializeApp(G.FIREBASE_CONFIG, aba ? 'aba' : '[DEFAULT]'), auth = fb.auth(app), db = fb.database(app), P = fb.auth.Auth.Persistence;
      auth.setPersistence(aba ? P.SESSION : P.LOCAL).catch(function () { }).then(function () { return new Promise(function (r) { var u = auth.onAuthStateChanged(function (x) { u(); r(x); }); }); })
        .then(function (u) { return u || auth.signInAnonymously().then(function (c) { return c.user; }); })
        .then(function (u) {
          var ref = function (p) { return db.ref(p); }, w = function (p) { return function (e) { console.warn('[sala]', p, e && e.message); }; }, ouve = function (ev, f) { return function (p, cb) { var r = ref(p), h = r.on(ev, function (s) { f(cb, s); }, w(p)); return function () { r.off(ev, h); }; }; };
          ok({ uid: u.uid, TS: fb.database.ServerValue.TIMESTAMP, set: function (p, v) { return ref(p).set(v); }, update: function (p, v) { return ref(p).update(v); }, push: function (p, v) { return ref(p).push(v); }, remove: function (p) { return ref(p).remove(); }, get: function (p) { return ref(p).get().then(function (s) { return s.val(); }); },
            onValue: ouve('value', function (cb, s) { cb(s.val()); }), onChildAdded: ouve('child_added', function (cb, s) { cb(s.key, s.val()); }), onChildRemoved: ouve('child_removed', function (cb, s) { cb(s.key); }),
            onDisconnectRemove: function (p) { return ref(p).onDisconnect().remove(); }, onDisconnectUpdate: function (p, v) { return ref(p).onDisconnect().update(v); }, onConnected: function (cb) { return ouve('value', function (c, s) { c(s.val() === true); })('.info/connected', cb); } });
        }).catch(function (e) { nao(new Error('Não consegui conectar: ' + (e && e.message || 'erro'))); });
    });
  }
  function gelo(pc) { return new Promise(function (ok) { if (pc.iceGatheringState === 'complete') return ok(); var t = setTimeout(ok, 1500); pc.addEventListener('icegatheringstatechange', function () { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); }); }
  function le(s) { try { return JSON.parse(s); } catch (e) { return null; } }

  // ---- TV: f = { sala(cod), entra(uid, dados) -> {ok} ou {erro, oc}, saiu(uid), estado(uid, obj) }. Uma ligação por celular.
  function TV(f) {
    var T = { cod: null, db: null }, gente = {};
    function base() { return 'salas/' + T.cod; }
    function objeto(k, v) { var o = {}; o[k] = v; return o; }
    function aberto(g) { return g.dc && g.dc.readyState === 'open'; }
    function chega(uid, o, por) { var g = gente[uid]; if (!g || !o) return; if (o.ss !== g.ss) { g.ss = o.ss; g.seq = -1; } if (o.q <= g.seq) return; g.seq = o.q; g.ultimo = Date.now(); g.modo = por; f.estado(uid, o); }
    function fecha(uid) { var g = gente[uid]; if (!g) return; if (g.pc) { try { g.pc.close(); } catch (e) { } } g.pc = g.dc = null; }
    function responde(uid, sdp) {
      var g = gente[uid]; if (!g || !G.RTCPeerConnection) return; fecha(uid); var c = g.pc = new RTCPeerConnection(GELO);
      c.ondatachannel = function (e) { var d = e.channel; d.onopen = function () { if (c === g.pc) { g.dc = d; g.ult = ''; } }; d.onmessage = function (m) { chega(uid, le(m.data), 'direto'); }; d.onclose = function () { if (g.dc === d) { g.dc = null; } }; };
      c.setRemoteDescription({ type: 'offer', sdp: sdp }).then(function () { return c.createAnswer(); }).then(function (a) { return c.setLocalDescription(a); }).then(function () { return gelo(c); })
        .then(function () { if (c === g.pc) return manda(uid, { a: 'sdp', n: Date.now(), sdp: c.localDescription.sdp }); }).catch(function (e) { console.warn('[direto]', e && e.message); });
    }
    function manda(uid, o) { return T.db.update(base() + '/views', objeto(uid + '/r', JSON.stringify(o))); }
    T.envia = function (uid, v, pong) {
      var g = gente[uid]; if (!g || !v) return; var agora = Date.now(), forca = pong !== g.pong, s = JSON.stringify(v);
      if (aberto(g)) { if (!forca && (agora - g.tView < 30 || s === g.ult && agora - g.tView < 250)) return; g.ult = s; g.pong = pong; g.tView = agora; v.pg = pong; try { g.dc.send(JSON.stringify(v)); } catch (e) { } }
      else { if (agora - g.tView < 220 || s === g.ult && !forca) return; g.ult = s; g.pong = pong; g.tView = agora; v.pg = pong; T.db.update(base() + '/views', objeto(uid + '/s', JSON.stringify(v))).catch(function () { }); }
    };
    T.parado = function (uid) { var g = gente[uid]; return !g || Date.now() - g.ultimo > (g.modo === 'direto' ? 700 : 2500); };
    T.diretos = function (l) { return l.filter(function (u) { return gente[u] && gente[u].modo === 'direto'; }).length; };
    T.fecha = function () { try { localStorage.removeItem('pz_sala'); } catch (e) { } if (!T.cod) return Promise.resolve(); var us = Object.keys(gente); var r = T.db.remove(base()).catch(function () { }); return Promise.race([r, new Promise(function (ok) { setTimeout(ok, 900); })]).then(function () { us.forEach(fecha); }); };
    T.abre = function () {
      return banco().then(function (db) {
        T.db = db; var v = null; try { v = le(localStorage.getItem('pz_sala')); } catch (e) { }
        var A = 'ABCDEFGHJKMNPQRTUVWXYZ', r = function (x) { return x[Math.floor(Math.random() * x.length)]; };
        function tenta(i) {
          var velho = i === 0 && v && v.uid === db.uid && v.cod && v.cod[0] === 'P' && Date.now() - v.em < 6 * 3600e3, c = velho ? v.cod : 'P' + r(A) + r(A) + r('23456789');   // a primeira letra diz o jogo (página /entrar)
          return db.get('salas/' + c + '/host').catch(function () { return null; }).then(function (h) { if (h && h.uid !== db.uid) return tenta(i + 1); return db.set('salas/' + c + '/host', { uid: db.uid, criado: db.TS, online: true }).then(function () { T.cod = c; }, function (e) { if (i > 5) throw e; return tenta(i + 1); }); });
        }
        return tenta(0).then(function () {
          try { localStorage.setItem('pz_sala', JSON.stringify({ cod: T.cod, uid: db.uid, em: Date.now() })); } catch (e) { }
          db.onChildAdded(base() + '/inbox', function (k, m) {
            db.remove(base() + '/inbox/' + k); var b = m && m.uid && le(m.corpo); if (!b || b.jogo !== 'pizza') return;
            if (b.a === 'entra') { var r = f.entra(m.uid, b) || {}; if (!r.ok) return manda(m.uid, { a: 'nao', req: m.req, m: r.erro, oc: r.oc, n: Date.now() }); var g = gente[m.uid] = gente[m.uid] || { pc: null, dc: null }; g.some = false; g.ss = b.ss; g.seq = -1; g.modo = 'internet'; g.ultimo = Date.now(); g.ult = ''; g.tView = 0; g.pong = 0; manda(m.uid, { a: 'ok', req: m.req, n: Date.now() }); }
            else if (b.a === 'sdp') responde(m.uid, b.sdp); else if (b.a === 'st') chega(m.uid, b.st, 'internet');
          });
          // quem perde a presença e também para de mandar sinal saiu de verdade (bateria, tela bloqueada, página fechada)
          db.onChildRemoved(base() + '/presenca', function (u) { if (gente[u]) gente[u].some = true; }); db.onChildAdded(base() + '/presenca', function (u) { if (gente[u]) gente[u].some = false; });
          setInterval(function () { Object.keys(gente).forEach(function (u) { if (gente[u].some && Date.now() - gente[u].ultimo > 3500) { fecha(u); delete gente[u]; f.saiu(u); } }); }, 800);
          db.onConnected(function (on) { if (on) { db.onDisconnectUpdate(base() + '/host', { online: false }); db.update(base() + '/host', { online: true }); } });
          f.sala(T.cod);
        });
      });
    };
    return T;
  }

  // ---- celular: f = { view(obj), rede(texto, modo), fora(msg) }
  function Celular(f) {
    var C = { modo: 'internet', ms: 0 }, db, cod, pc = null, dc = null, unsub = [], q = 0, ss = Math.random().toString(36).slice(2, 8), st = {}, ult = '', tEnv = 0, ping = 0, tPing = {}, criado = null, req = null, dentro = false, agenda = null, tent = 0, tRec = 0;
    function pede(tipo, b) { b.jogo = 'pizza'; var m = { uid: db.uid, tipo: tipo, corpo: JSON.stringify(b) }; if (tipo === 'join') m.req = req; return db.push('salas/' + cod + '/inbox', m).catch(function () { f.rede('Sem internet'); }); }
    function chama() { req = Math.random().toString(36).slice(2, 10); tRec = performance.now(); return pede('join', { a: 'entra', b: st.b, ss: ss, c: [st.a || 0, st.cm ? st.cm[0] : 0, st.d ? st.d[0] : 0] }); }
    function liga() {
      if (!G.RTCPeerConnection) return; if (pc) { try { pc.close(); } catch (e) { } } var c = pc = new RTCPeerConnection(GELO), d = c.createDataChannel('c', { ordered: false, maxRetransmits: 0 });
      d.onopen = function () { if (c !== pc) return; dc = d; C.modo = 'direto'; tent = 0; ult = ''; manda(true); }; d.onmessage = function (m) { recebe(le(m.data)); };
      d.onclose = function () { if (dc === d) { dc = null; C.modo = 'internet'; if (dentro && tent++ < 4) setTimeout(liga, 800 * tent); } };
      c.createOffer().then(function (o) { return c.setLocalDescription(o); }).then(function () { return gelo(c); }).then(function () { if (c === pc) pede('action', { a: 'sdp', sdp: c.localDescription.sdp }); }).catch(function (e) { console.warn('[direto]', e && e.message); });
    }
    function recebe(v) { if (!v) return; tRec = performance.now(); if (v.pg && tPing[v.pg]) { var m = performance.now() - tPing[v.pg]; C.ms = C.ms ? C.ms * .6 + m * .4 : m; delete tPing[v.pg]; } f.view(v); }
    function manda(forca) {
      if (!dentro) return; var s = JSON.stringify(st), n = performance.now(), direto = dc && dc.readyState === 'open', min = direto ? 14 : 90, bate = direto ? 90 : 1000;
      if (!forca && s === ult && n - tEnv < bate) return;
      if (n - tEnv < min) { if (!agenda) agenda = setTimeout(function () { agenda = null; manda(); }, min - (n - tEnv)); return; }
      ult = s; tEnv = n; var o = JSON.parse(s); o.q = ++q; o.ss = ss; o.pg = ping; o.r = Math.round(C.ms);
      if (direto) { try { dc.send(JSON.stringify(o)); } catch (e) { } } else pede('action', { a: 'st', st: o });
    }
    C.poe = function (o) { for (var k in o) st[k] = o[k]; manda(); };
    C.entra = function (c, b) {
      return (db ? Promise.resolve(db) : banco()).then(function (x) { db = x; return db.get('salas/' + c + '/host').catch(function () { return null; }); }).then(function (h) {
        if (!h || h.online === false) throw new Error('Sala ' + c + ' não encontrada. Confira o código na TV.');
        cod = c; unsub.forEach(function (u) { u(); }); unsub = []; st.b = b; criado = h.criado; var primeiro = true;
        return new Promise(function (ok, nao) {
          var t = setTimeout(function () { nao(new Error('A TV não respondeu. A página está aberta nela?')); }, 12000);
          unsub.push(db.onValue('salas/' + cod + '/views/' + db.uid + '/r', function (s) {
            var r = le(s); if (!r) return; if (r.a === 'ok' && r.req === req) { clearTimeout(t); dentro = true; liga(); ok(); } else if (r.a === 'nao' && r.req === req) { clearTimeout(t); var er = new Error(r.m || 'Não deu para entrar.'); er.oc = r.oc; if (dentro) { dentro = false; f.fora(er.message); } else nao(er); } else if (r.a === 'sdp' && pc && pc.signalingState === 'have-local-offer') pc.setRemoteDescription({ type: 'answer', sdp: r.sdp }).catch(function (e) { console.warn('[direto]', e && e.message); });
          }));
          unsub.push(db.onValue('salas/' + cod + '/views/' + db.uid + '/s', function (s) { if (!(dc && dc.readyState === 'open')) recebe(le(s)); }));
          unsub.push(db.onValue('salas/' + cod + '/host', function (h2) { if (!h2) return dentro && f.fora('A sala foi fechada na TV.'); f.rede(h2.online === false ? 'A TV está desconectada' : ''); if (h2.criado && h2.criado !== criado && h2.online !== false) { criado = h2.criado; if (!primeiro) chama(); } primeiro = false; }));
          unsub.push(db.onConnected(function (on) { if (on) { var p = 'salas/' + cod + '/presenca/' + db.uid; db.onDisconnectRemove(p); db.set(p, true); if (dentro) chama(); } else if (!dc) f.rede('Sem internet. Tentando voltar…'); }));
          chama();
        });
      });
    };
    setInterval(function () { manda(); }, 45);
    setInterval(function () { if (!dentro) return; ping++; tPing[ping] = performance.now(); delete tPing[ping - 8]; manda(true); if (document.visibilityState === 'visible' && performance.now() - tRec > 5000) { tent = 0; chama(); } }, 1500);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && dentro) { if (!dc || dc.readyState !== 'open') { tent = 0; chama(); } } else C.poe({ x: 0, y: 0, u: 0 }); });
    return C;
  }
  G.Rede = { TV: TV, Celular: Celular };
})(window);
