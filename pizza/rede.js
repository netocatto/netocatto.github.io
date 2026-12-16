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

  // ---- TV: f = { sala(cod), entrou(uid), saiu(), estado(obj) }
  function TV(f) {
    var T = { cod: null, modo: null, db: null }, eu = null, pc = null, dc = null, ultimo = 0, ultView = '', tView = 0, seq = -1, sess = null;
    function base() { return 'salas/' + T.cod; }
    function chega(uid, o, por) { if (uid !== eu || !o) return; if (o.ss !== sess) { sess = o.ss; seq = -1; } if (o.q <= seq) return; seq = o.q; ultimo = Date.now(); T.modo = por; f.estado(o); }
    function fecha() { if (pc) { try { pc.close(); } catch (e) { } } pc = dc = null; }
    function responde(uid, sdp) {
      fecha(); if (!G.RTCPeerConnection) return; var c = pc = new RTCPeerConnection(GELO);
      c.ondatachannel = function (e) { var d = e.channel; d.onopen = function () { if (c === pc) { dc = d; ultView = ''; } }; d.onmessage = function (m) { chega(uid, le(m.data), 'direto'); }; d.onclose = function () { if (dc === d) dc = null; }; };
      c.setRemoteDescription({ type: 'offer', sdp: sdp }).then(function () { return c.createAnswer(); }).then(function (a) { return c.setLocalDescription(a); }).then(function () { return gelo(c); })
        .then(function () { if (c === pc) return T.db.update(base() + '/views', objeto(uid + '/r', JSON.stringify({ a: 'sdp', n: Date.now(), sdp: c.localDescription.sdp }))); }).catch(function (e) { console.warn('[direto]', e && e.message); });
    }
    function objeto(k, v) { var o = {}; o[k] = v; return o; }
    T.envia = function (v, forca) {
      if (!eu) return; var s = JSON.stringify(v), agora = Date.now(), direto = dc && dc.readyState === 'open';
      if (direto) { if (s === ultView && agora - tView < 250 && !forca) return; if (agora - tView < 30 && !forca) return; ultView = s; tView = agora; try { dc.send(s); } catch (e) { } }
      else { if (s === ultView || agora - tView < 220) return; ultView = s; tView = agora; T.db.update(base() + '/views', objeto(eu + '/s', s)).catch(function () { }); }
    };
    T.fecha = function () { try { localStorage.removeItem('pz_sala'); } catch (e) { } if (!T.cod) return Promise.resolve(); eu = null; var r = T.db.remove(base()).catch(function () { }); return Promise.race([r, new Promise(function (ok) { setTimeout(ok, 900); })]).then(fecha); };
    T.parado = function () { return Date.now() - ultimo > (T.modo === 'direto' ? 700 : 2500); };
    T.abre = function () {
      return banco().then(function (db) {
        T.db = db; var v = null; try { v = le(localStorage.getItem('pz_sala')); } catch (e) { }
        var A = 'ABCDEFGHJKMNPQRTUVWXYZ', r = function (x) { return x[Math.floor(Math.random() * x.length)]; };
        function tenta(i) {
          var velho = i === 0 && v && v.uid === db.uid && Date.now() - v.em < 6 * 3600e3, c = velho ? v.cod : r(A) + r(A) + r(A) + r('23456789');
          return db.get('salas/' + c + '/host').catch(function () { return null; }).then(function (h) { if (h && h.uid !== db.uid) return tenta(i + 1); return db.set('salas/' + c + '/host', { uid: db.uid, criado: db.TS, online: true }).then(function () { T.cod = c; }, function (e) { if (i > 5) throw e; return tenta(i + 1); }); });
        }
        return tenta(0).then(function () {
          try { localStorage.setItem('pz_sala', JSON.stringify({ cod: T.cod, uid: db.uid, em: Date.now() })); } catch (e) { }
          db.onChildAdded(base() + '/inbox', function (k, m) {
            db.remove(base() + '/inbox/' + k); var b = m && m.uid && le(m.corpo); if (!b || b.jogo !== 'pizza') return;
            if (b.a === 'entra') { if (eu && eu !== m.uid) db.update(base() + '/views', objeto(eu + '/r', JSON.stringify({ a: 'fora', n: Date.now() }))); eu = m.uid; ultView = ''; seq = -1; sess = b.ss; T.modo = 'internet'; ultimo = Date.now(); db.update(base() + '/views', objeto(eu + '/r', JSON.stringify({ a: 'ok', req: m.req, n: Date.now() }))); f.entrou(eu, b); }
            else if (b.a === 'sdp' && m.uid === eu) responde(m.uid, b.sdp); else if (b.a === 'st') chega(m.uid, b.st, 'internet');
          });
          db.onChildRemoved(base() + '/presenca', function (u) { if (u === eu && !(dc && dc.readyState === 'open')) { eu = null; fecha(); f.saiu(); } });
          db.onConnected(function (on) { if (on) { db.onDisconnectUpdate(base() + '/host', { online: false }); db.update(base() + '/host', { online: true }); } });
          f.sala(T.cod);
        });
      });
    };
    return T;
  }

  // ---- celular: f = { view(obj), rede(texto, modo), fora(msg) }
  function Celular(f) {
    var C = { modo: 'internet', ms: 0 }, db, cod, pc = null, dc = null, unsub = [], q = 0, ss = Math.random().toString(36).slice(2, 8), st = {}, ult = '', tEnv = 0, ping = 0, tPing = {}, criado = null, req = null, dentro = false, agenda = null, tent = 0;
    function pede(tipo, b) { b.jogo = 'pizza'; var m = { uid: db.uid, tipo: tipo, corpo: JSON.stringify(b) }; if (tipo === 'join') m.req = req; return db.push('salas/' + cod + '/inbox', m).catch(function () { f.rede('Sem internet'); }); }
    function liga() {
      if (!G.RTCPeerConnection) return; if (pc) { try { pc.close(); } catch (e) { } } var c = pc = new RTCPeerConnection(GELO), d = c.createDataChannel('c', { ordered: false, maxRetransmits: 0 });
      d.onopen = function () { if (c !== pc) return; dc = d; C.modo = 'direto'; tent = 0; ult = ''; manda(true); }; d.onmessage = function (m) { recebe(le(m.data)); };
      d.onclose = function () { if (dc === d) { dc = null; C.modo = 'internet'; if (dentro && tent++ < 4) setTimeout(liga, 800 * tent); } };
      c.createOffer().then(function (o) { return c.setLocalDescription(o); }).then(function () { return gelo(c); }).then(function () { if (c === pc) pede('action', { a: 'sdp', sdp: c.localDescription.sdp }); }).catch(function (e) { console.warn('[direto]', e && e.message); });
    }
    function recebe(v) { if (!v) return; if (v.pg && tPing[v.pg]) { var m = performance.now() - tPing[v.pg]; C.ms = C.ms ? C.ms * .6 + m * .4 : m; delete tPing[v.pg]; } f.view(v); }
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
        function chama() { req = Math.random().toString(36).slice(2, 10); return pede('join', { a: 'entra', b: st.b, ss: ss }); }
        return new Promise(function (ok, nao) {
          var t = setTimeout(function () { nao(new Error('A TV não respondeu. A página está aberta nela?')); }, 12000);
          unsub.push(db.onValue('salas/' + cod + '/views/' + db.uid + '/r', function (s) {
            var r = le(s); if (!r) return; if (r.a === 'ok' && r.req === req) { clearTimeout(t); dentro = true; liga(); ok(); } else if (r.a === 'sdp' && pc && pc.signalingState === 'have-local-offer') pc.setRemoteDescription({ type: 'answer', sdp: r.sdp }).catch(function (e) { console.warn('[direto]', e && e.message); }); else if (r.a === 'fora' && dentro) { dentro = false; if (pc) pc.close(); f.fora('Outro celular assumiu o controle.'); }
          }));
          unsub.push(db.onValue('salas/' + cod + '/views/' + db.uid + '/s', function (s) { if (!(dc && dc.readyState === 'open')) recebe(le(s)); }));
          unsub.push(db.onValue('salas/' + cod + '/host', function (h2) { if (!h2) return dentro && f.fora('A sala foi fechada na TV.'); f.rede(h2.online === false ? 'A TV está desconectada' : ''); if (h2.criado && h2.criado !== criado && h2.online !== false) { criado = h2.criado; if (!primeiro) chama(); } primeiro = false; }));
          unsub.push(db.onConnected(function (on) { if (on) { var p = 'salas/' + cod + '/presenca/' + db.uid; db.onDisconnectRemove(p); db.set(p, true); if (dentro) chama(); } else if (!dc) f.rede('Sem internet. Tentando voltar…'); }));
          chama();
        });
      });
    };
    setInterval(function () { manda(); }, 45);
    setInterval(function () { if (!dentro) return; ping++; tPing[ping] = performance.now(); delete tPing[ping - 8]; manda(true); }, 1500);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && dentro) { if (!dc || dc.readyState !== 'open') { tent = 0; pede('join', { a: 'entra', b: st.b, ss: ss }); liga(); } } else C.poe({ x: 0, y: 0, u: 0 }); });
    return C;
  }
  G.Rede = { TV: TV, Celular: Celular };
})(window);
