// Celular: escolha do boneco, sala (o administrador escolhe fase e modo) e o controle.
// Difícil: joystick ou setas (cada um escolhe) e dois botões. Fácil: tocar no desenho da cozinha e o boneco vai sozinho.
(function () {
  var $ = function (i) { return document.getElementById(i); }, app = $('app'), par = new URLSearchParams(location.search), EL = window.ELENCO;
  var mem = function (k, v) { try { if (v === undefined) return localStorage.getItem('pz_' + k); localStorage.setItem('pz_' + k, v); } catch (e) { } return null; };
  var vibra = function (p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { } }, esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var outro = null; try { outro = localStorage.getItem('es_boneco'); } catch (e) { } var boneco = mem('boneco') || outro || 'bigode', cod = (par.get('sala') || '').toUpperCase(), st = { a: 0, cm: 0, dn: 0 }, v = {}, tela = '', gira = false, inv = mem('inv') === '1', ctl = mem('ctl') === 'set' ? 'set' : 'joy', msgN = 0, tmsg = 0, dentro = false, solta = null;
  if (!EL.some(function (e) { return e[0] === boneco; })) boneco = 'bigode';
  var C = window.Rede.Celular({ view: function (x) { v = x; if (x.nm) NM = x.nm; mostra(); }, rede: function (t) { aviso(t, 'ruim', !t); }, fora: function (m) { dentro = false; escolha(m); } });
  window.__cel = C; if (cod.length === 5) C.banco().then(function (db) { window.Sessao.segue(db, cod); }, function () { });

  var nome = window.Sessao.nome();
  function escolha(erro, oc) {
    tela = '';
    app.innerHTML = '<form class="esc" id="f"><h1>Escolha seu boneco</h1><div' + (cod.length === 5 ? ' hidden' : '') + '><label for="cod">Código que aparece na TV</label><input id="cod" maxlength="4" autocomplete="off" autocapitalize="characters" value="' + esc(cod.slice(-4)) + '"></div><label for="nome">Seu nome</label><input id="nome" type="text" maxlength="14" autocomplete="off" spellcheck="false" value="' + esc(nome) + '"><p class="erro" role="alert" id="er">' + esc(erro || '') + '</p><div class="bon">' +
      EL.map(function (e, i) { return '<button type="button" data-b="' + e[0] + '" aria-pressed="' + (e[0] === boneco) + '"' + (oc && oc.indexOf(e[0]) >= 0 ? ' disabled' : '') + '><i style="background-position:-' + i * 72 + 'px 0"></i>' + e[1].replace(' Carmela', '') + '</button>'; }).join('') + '</div><button class="vai">Entrar</button><a class="outra" href="../entrar/">Digitar outro código</a></form>';
    app.querySelector('.bon').onclick = function (e) { var b = e.target.closest('[data-b]'); if (!b) return; boneco = b.dataset.b; mem('boneco', boneco); [].forEach.call(app.querySelectorAll('[data-b]'), function (x) { x.setAttribute('aria-pressed', x === b); }); };
    $('f').onsubmit = function (e) {
      e.preventDefault(); nome = window.Sessao.limpaNome($('nome').value); if (!nome) { $('er').textContent = 'Digite seu nome.'; $('nome').focus(); return; } window.Sessao.nome(nome); var dig = $('cod').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (cod.length !== 5 || dig !== cod.slice(1)) { if (dig.length === 4) return window.Sessao.entrar(dig); $('er').textContent = 'Digite o código de 4 letras que aparece na TV.'; return; }
      var b = app.querySelector('.vai'); b.disabled = true; b.textContent = 'Entrando…'; $('er').textContent = ''; trava();
      C.entra(cod, boneco, nome).then(function () { dentro = true; window.Sessao.lembra(cod); try { history.replaceState(null, '', '?sala=' + cod + (par.has('aba') ? '&aba=1' : '')); } catch (x) { } C.poe({ a: 0, cm: [0], d: [0, ''], x: 0, y: 0, u: 0 }); st = { a: 0, cm: 0, dn: 0 }; v = {}; tela = ''; app.innerHTML = '<p class="adm">Entrando…</p>';  }, function (x) { if (x.oc && x.oc.indexOf(boneco) >= 0) boneco = (EL.filter(function (e) { return x.oc.indexOf(e[0]) < 0; })[0] || EL[0])[0]; escolha(x.message, x.oc); });
    };
  }
  function trava() { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(function () { }); } catch (e) { } }
  document.addEventListener('visibilitychange', function () { if (dentro && document.visibilityState === 'visible') trava(); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('touchmove', function (e) { if (dentro && tela.indexOf('jogo') === 0) e.preventDefault(); }, { passive: false });

  function manda(c, x) { C.poe({ cm: [++st.cm, c, x || ''] }); }

  // ---- sala: o administrador (o primeiro da lista) escolhe fase e modo; os outros veem quem já chegou
  var FS = window.PIZZA.FASES, assina = '';
  var NM = {}; function nomeDe(b) { if (NM[b]) return esc(NM[b]); var e = EL.filter(function (x) { return x[0] === b; })[0]; return e ? e[1] : ''; }
  function estr(n) { var h = ''; for (var i = 0; i < 3; i++) h += '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l5 11 12 1.500-9 8 2.500 12L20 29.500 9.500 35.500 12 23.500l-9-8L15 14Z" fill="' + (i < n ? '#ffb703' : '#d5d0ea') + '"/></svg>'; return '<span class="estr" role="img" aria-label="' + n + ' de 3 estrelas">' + h + '</span>'; }
  var EQ = window.PIZZA.EQ;
  function cara(b) { var i = EL.findIndex(function (e) { return e[0] === b; }); return '<span' + (b === boneco ? ' class="eu"' : '') + '><i style="background-position:-' + i * 52 + 'px 0"></i>' + (b === boneco ? 'Você' : nomeDe(b).replace(' Carmela', '')) + '</span>'; }
  function meu() { return v.md !== 'dificil' ? '' : '<h2>Seu jeito de andar</h2><div class="par meu"><button class="modo" data-c="joy" aria-pressed="' + (ctl === 'joy') + '">' + I_JOY + '<b>Joystick</b></button><button class="modo" data-c="set" aria-pressed="' + (ctl === 'set') + '">' + I_SET + '<b>Setas</b></button></div>'; }
  function sala() {
    if (v.et === 'espera') { if (assina !== 'espera') { assina = 'espera'; app.innerHTML = '<div class="adm espera"><h1>Você já está na sala!</h1><p>Uma partida está no meio. Você entra na próxima. Enquanto isso, acompanhe pela TV.</p></div>'; } return; }
    var a = JSON.stringify([v.et, v.adm, v.md, v.fa, v.js, v.rec, v.eqs, v.mu, NM, ctl]); if (a === assina) return; assina = a;
    var fim = v.et === 'fim', n = v.js.length, F = FS.filter(function (x) { return x.id === v.fa; })[0], D = !!F.duelo, rec = v.rec || {}, eq = v.eqs || [], q0 = eq.filter(function (x) { return x === 0; }).length, q1 = eq.length - q0;
    var falta = D ? (n < 2 ? 'Falta mais 1 pessoa' : n > 8 ? 'No máximo 8 pessoas' : !q0 || !q1 ? 'Uma equipe está vazia' : q0 > 4 || q1 > 4 ? 'No máximo 4 por equipe' : '') : n < F.min ? 'Falta mais 1 pessoa' : '', placar = fim && D && v.pl;
    var h = '<div class="adm"><h1>' + (placar ? (v.pl[0] === v.pl[1] ? 'Empate!' : (v.pl[0] > v.pl[1]) === (v.eq === 0) ? 'Sua equipe venceu!' : 'Não foi dessa vez') : fim ? 'R$ ' + v.din + ' ' + estr(v.es) : v.adm ? 'Você é o administrador' : 'Tudo pronto!') + '</h1>' + (placar ? '<p>' + EQ[0][0] + ': R$ ' + v.pl[0] + '<br>' + EQ[1][0] + ': R$ ' + v.pl[1] + '</p>' : fim ? '<p>' + v.np + (v.np === 1 ? ' pizza entregue' : ' pizzas entregues') + '</p>' : '');
    h += D ? '<div class="eqs">' + EQ.map(function (e, i) { return '<div style="border-color:' + e[1] + '"><b style="color:' + e[1] + '">' + e[0] + '</b><div class="turma">' + (v.js.filter(function (b, k) { return eq[k] === i; }).map(cara).join('') || '<p>Vazia</p>') + '</div></div>'; }).join('') + '</div><button class="modo tro"' + ((v.eq ? q0 : q1) >= 4 ? ' disabled' : '') + '><b>Mudar para a ' + EQ[1 - v.eq][0] + '</b></button>' : '<div class="turma">' + v.js.map(cara).join('') + '</div>';
    if (v.adm) h += '<h2>Jeito de jogar</h2><div class="par"><button class="modo" data-f="' + (D ? 1 : F.id) + '" aria-pressed="' + !D + '"><b>Todos juntos</b>Uma cozinha para a turma.</button><button class="modo" data-f="' + (D ? F.id : 11) + '" aria-pressed="' + D + '"><b>Duas equipes</b>Tela dividida, até 4 em cada.</button></div>' +
      '<h2>Cozinha</h2><div class="fases">' + FS.filter(function (x) { return !!x.duelo === D; }).map(function (x) { var r = rec[x.id]; return '<button class="modo" data-f="' + x.id + '" aria-pressed="' + (x.id === v.fa) + '"><b>' + (D ? '' : x.id + '. ') + x.nome + '</b>' + (r ? estr(r[0]) : '') + '</button>'; }).join('') + '</div><p class="desc">' + F.desc + (rec[F.id] ? ' Recorde: R$ ' + rec[F.id][1] + '.' : '') + '</p>' +
      '<h2>Controle</h2><div class="par"><button class="modo" data-m="facil" aria-pressed="' + (v.md === 'facil') + '"><b>Fácil</b>Toque na cozinha e o boneco vai.</button><button class="modo" data-m="dificil" aria-pressed="' + (v.md === 'dificil') + '"><b>Difícil</b>Você anda e usa dois botões.</button></div>' + meu() + '<button class="modo mus" aria-pressed="' + !!v.mu + '"><b>Música da cantina: ' + (v.mu ? 'ligada' : 'desligada') + '</b></button>' +
      '<button class="vai"' + (falta ? ' disabled' : '') + '>' + (falta || (n === 1 ? 'Treinar sozinho' : fim ? 'Jogar de novo' : 'Começar com ' + n)) + '</button><button class="leve">Voltar ao menu na TV</button>';
    else h += '<p>' + (fim ? 'O administrador escolhe a próxima partida.' : nomeDe(v.js[0]) + ' escolhe a cozinha e começa a partida.') + '</p><div class="modo"><b>' + (D ? '' : F.id + '. ') + F.nome + '</b>' + F.desc + ' Controle ' + (v.md === 'facil' ? 'fácil' : 'difícil') + '.</div>' + meu();
    app.innerHTML = h + '</div>'; [].forEach.call(app.querySelectorAll('[data-c]'), function (b) { b.onclick = function () { ctl = b.dataset.c; mem('ctl', ctl); vibra(15); sala(); }; }); if (app.querySelector('.tro')) app.querySelector('.tro').onclick = function () { vibra(12); manda('eq'); }; if (!v.adm) return;
    [].forEach.call(app.querySelectorAll('[data-m],[data-f]'), function (b) { b.onclick = function () { vibra(12); if (b.dataset.m) manda('modo', b.dataset.m); else manda('fase', b.dataset.f); }; });
    app.querySelector('.mus').onclick = function () { vibra(12); manda('musica', v.mu ? '0' : '1'); };
    app.querySelector('.vai').onclick = function () { this.disabled = true; trava(); manda('comeca'); }; app.querySelector('.leve').onclick = function () { manda('sai'); };
  }

  // ---- jogo
  var IC = function (d) { return '<svg viewBox="0 0 28 28" aria-hidden="true">' + d + '</svg>'; };
  var I_INV = IC('<path d="M9 5L3 11l6 6M3 11h14M19 11l6 6-6 6M25 17H11"/>'), I_PAR = IC('<rect x="6" y="6" width="16" height="16" rx="3" fill="currentColor"/>');
  var I_DEIT = IC('<rect x="3" y="3" width="10" height="17" rx="2.500" opacity=".45"/><rect x="9" y="16" width="17" height="10" rx="2.500" fill="#fff"/><path d="M17 4q6 0 6 7M20 8.500l3 3 3-3"/>'), I_PE = IC('<rect x="2" y="15" width="17" height="10" rx="2.500" opacity=".45"/><rect x="15" y="8" width="10" height="17" rx="2.500" fill="#fff"/><path d="M4 11q0-7 7-7M8 1l3 3-3 3"/>');
  var I_JOY = IC('<circle cx="14" cy="14" r="11"/><circle cx="14" cy="14" r="4.500" fill="currentColor"/>'), I_SET = IC('<path d="M10 3h8v7h7v8h-7v7h-8v-7H3v-8h7Z"/>');
  var arruma = null, aberto = null;                                       // pedido com os ingredientes à mostra
  function controle() {
    aberto = arruma = null;
    ult = {}; usa(false);
    app.innerHTML = '<div class="jogo" id="jg"><div class="cima"><div class="topo' + (v.md === 'dificil' ? ' curto' : '') + '">' + (v.md === 'dificil' ? '<button id="troca"></button><button id="inv" aria-label="Trocar os botões de lado">' + I_INV + '<span>Inverter</span></button>' : '') + '<button id="vira"></button>' + (v.adm ? '<button id="qrtv" aria-label="Mostrar o QR code na TV">QR</button><button id="parar">' + I_PAR + '<span>Parar</span></button>' : '') + '</div><div id="peds"></div></div><div id="av" role="status"></div><div id="area"></div><div id="abre" hidden></div></div>';
    if ($('troca')) { var rot = function () { $('troca').innerHTML = (ctl === 'joy' ? I_SET : I_JOY) + '<span>' + (ctl === 'joy' ? 'Setas' : 'Joystick') + '</span>'; }; rot(); $('troca').onclick = function () { ctl = ctl === 'joy' ? 'set' : 'joy'; mem('ctl', ctl); vibra(15); anda(0, 0); usa(false); rot(); ult = {}; deslizar($('area')); mostra(); }; }
    if ($('inv')) $('inv').onclick = function () { inv = !inv; mem('inv', inv ? '1' : '0'); vibra(12); posicao(); };   // canhoto ou destro
    $('vira').onclick = function () { gira = !gira; posicao(); }; var ts = null; if ($('qrtv')) $('qrtv').onclick = function () { vibra(12); manda('qr'); }; if ($('parar')) $('parar').onclick = function () { var b = this; if (ts) { clearTimeout(ts); manda('para'); return; } b.lastChild.textContent = 'Certeza?'; ts = setTimeout(function () { ts = null; b.lastChild.textContent = 'Parar'; }, 2500); };
    $('abre').onpointerdown = function (e) { e.preventDefault(); aberto = null; mostra(); };
    $('peds').onclick = function (e) { var b = e.target.closest('[data-p]'); if (!b) return; aberto = aberto === +b.dataset.p ? null : +b.dataset.p; vibra(10); mostra(); };
    (v.md === 'facil' ? toque : deslizar)($('area')); posicao();
  }
  function posicao() { var j = $('jg'); if (!j) return; var W = innerWidth, H = innerHeight, deit = (W > H) !== gira; j.className = 'jogo' + (deit ? ' deit' : '') + (gira ? ' gira' : '') + (inv ? ' inv' : ''); j.style.width = (gira ? H : W) + 'px'; j.style.height = (gira ? W : H) + 'px'; $('vira').innerHTML = (deit ? I_PE : I_DEIT) + '<span>' + (deit ? 'Em pé' : 'Deitar') + '</span>'; if (arruma) arruma(); ult = {}; mostra(); }
  var larg = innerWidth > innerHeight; addEventListener('resize', function () { var l = innerWidth > innerHeight; if (l !== larg) { larg = l; gira = false; } posicao(); });   // girou o aparelho: volta ao natural
  function ponto(A, e) { var r = A.getBoundingClientRect(); return gira ? [e.clientY - r.top, r.right - e.clientX] : [e.clientX - r.left, e.clientY - r.top]; }
  function pega() { C.poe({ a: ++st.a }); vibra(18); }
  var tu = 0; function usa(on) { if (!!st.u === on) return; st.u = on; C.poe({ u: on ? 1 : 0 }); clearInterval(tu); if (on) { vibra(20); tu = setInterval(function () { if (v.d && v.d[1]) vibra(12); }, 240); } }   // enquanto o trabalho anda, o celular vibra de leve
  function anda(x, y) { C.poe({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 }); }
  function botao(b, on, off) { var i = null; b.onpointerdown = function (e) { e.preventDefault(); e.stopPropagation(); if (i !== null) return; i = e.pointerId; try { b.setPointerCapture(i); } catch (x) { } b.classList.add('ap'); on(); }; b.onpointerup = b.onpointercancel = function (e) { if (e.pointerId !== i) return; i = null; b.classList.remove('ap'); if (off) off(); }; b.onkeydown = function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { on(); if (off) setTimeout(off, 1400); } }; }

  // anda = para onde está indo, de 0 a 7 (um oitavo de volta cada), -1 parado
  var SETAS = '<svg viewBox="0 0 100 100" aria-hidden="true">' + [0, 90, 180, 270].map(function (a, i) { return '<g data-s="' + i + '" transform="rotate(' + a + ' 50 50)"><path class="cx" d="M66 34H91a6 6 0 0 1 6 6V60a6 6 0 0 1-6 6H66L52 50Z"/><path class="pt" d="M76 41l11 9-11 9Z"/></g>'; }).join('') + '</svg>';
  // joystick fixo, como o de um controle: a base nunca sai do lugar e a alavanca aponta para o dedo
  function deslizar(A) {
    var J = ctl === 'joy', oit = -1;
    A.innerHTML = (J ? '<div class="joy"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 5.500l6 7.500H44ZM50 94.500l6-7.500H44ZM5.500 50l7.500-6v12ZM94.500 50l-7.500-6v12Z"/></svg><div class="pino"></div></div>' : '<div class="joy set">' + SETAS + '</div>') + '<div class="bts"><button class="bt peg" id="peg"><span></span></button><button class="bt usa" id="usa"><span></span></button></div>';
    var joy = A.querySelector('.joy'), pino = A.querySelector('.pino'), bts = A.querySelector('.bts'), id = null, M = 54, c = [0, 0];
    arruma = function () {                                 // tamanhos conforme a tela: celular ou tablet, em pé ou deitado
      var W = A.clientWidth, H = A.clientHeight, g = Math.max(80, Math.min(180, W * .34, (H - 32) / 2)), t = Math.max(140, Math.min(270, W * .46, H - 16)), pe = Math.max(10, Math.min(H * .12, 110, H - g * 2 - 22)), meio = H - pe - g - 6;
      A.style.setProperty('--g', Math.round(g) + 'px'); A.style.setProperty('--t', Math.round(t) + 'px'); bts.style.bottom = pe + 'px'; M = t * .29;
      var x = Math.max(t / 2 + 10, Math.min(W * .22, 210)); c = [inv ? W - x : x, Math.max(t / 2 + 8, Math.min(H - t / 2 - 8, meio))]; joy.style.left = c[0] + 'px'; joy.style.top = c[1] + 'px';
    }; arruma();
    function move(e) {
      var p = ponto(A, e), dx = p[0] - c[0], dy = p[1] - c[1], d = Math.hypot(dx, dy), l = d > M ? M / d : 1, k = d * l / M, o = k < (J ? .18 : .3) ? -1 : Math.round(Math.atan2(dy, dx) / Math.PI * 4 + 8) % 8;   // k: 0 no centro, 1 na borda
      if (o !== oit) { if (o >= 0) vibra(J ? 9 : 16); oit = o; if (!J) [].forEach.call(joy.querySelectorAll('g'), function (g, i) { var q = Math.abs(o - i * 2); g.setAttribute('class', o >= 0 && (q < 2 || q === 7) ? 'on' : ''); }); }   // um toque a cada mudança de direção
      if (!J) return o < 0 ? anda(0, 0) : anda(Math.cos(o * Math.PI / 4), Math.sin(o * Math.PI / 4));
      pino.style.transform = 'translate(' + (dx * l).toFixed(1) + 'px,' + (dy * l).toFixed(1) + 'px)'; if (k < .18) return anda(0, 0);
      var f = Math.min(1, .45 + .55 * (k - .18) / .45); anda(dx / d * f, dy / d * f);                                        // velocidade cheia a uns 2/3 do curso
    }
    A.onpointerdown = function (e) { e.preventDefault(); if (id !== null) return; var x = ponto(A, e)[0], W = A.clientWidth; if ((inv ? W - x : x) > Math.max(W * .58, 0)) return; id = e.pointerId; try { A.setPointerCapture(id); } catch (z) { } joy.classList.add('on'); move(e); };
    A.onpointermove = function (e) { if (e.pointerId === id) move(e); };
    A.onpointerup = A.onpointercancel = function (e) { if (e.pointerId !== id) return; id = null; oit = -1; if (pino) pino.style.transform = ''; else [].forEach.call(joy.querySelectorAll('g'), function (g) { g.setAttribute('class', ''); }); joy.classList.remove('on'); anda(0, 0); };
    botao($('peg'), pega); botao($('usa'), function () { usa(true); }, function () { usa(false); });
  }

  function mini(k) { return '<s style="background-position:' + ['molho', 'queijo', 'calabresa', 'cebola', 'azeitona', 'manjericao'].indexOf(k) * 20 + '% 0"></s>'; }
  // modo fácil: o desenho da cozinha que está na TV. Em pé, a cozinha larga aparece em duas metades (esquerda em cima, direita embaixo)
  var img = {}, MP = null, NL = { massa: 'Massa', telefone: 'Telefone', caixas: 'Caixas', entrega: 'Entrega', lixeira: 'Lixo', estoque: 'Estoque', baldes: 'Baldes', gerador: 'Gerador' };
  function foto(n) { if (img[n]) return img[n] === 1 ? null : img[n]; img[n] = 1; var i = new Image(); i.onload = function () { img[n] = i; ult.cena = null; mostra(); }; i.onerror = function () { setTimeout(function () { img[n] = null; }, 3000); }; i.src = 'img/' + n + '.webp?v=6'; return null; }
  function faseAtual() { return FS.filter(function (x) { return x.id === v.fa; })[0]; }
  function lugar(id) {                                     // [nome, destaque] ou null se não aparece agora
    var falta = v.va || [], N = window.PIZZA.NOME, n = +id.slice(-1) - 1;
    if (N[id]) return falta.indexOf(id) >= 0 ? [cap(N[id]) + ' acabou', 'mal'] : [cap(N[id]), '']; if (id.indexOf('mesa') === 0) return ['Mesa ' + (n + 1), ''];
    if (id.indexOf('forno') === 0) return ['Forno ' + (n + 1) + ['', ': assando', ': pronta!', ': queimou'][v.f[n]], ['', '', 'pulsa', 'mal'][v.f[n]]];
    if (id.indexOf('goteira') === 0) { var g = (v.gt || [])[n]; return g ? [['', 'Goteira', 'Balde enchendo', 'Balde cheio'][g], ['', 'mal', '', 'pulsa'][g]] : null; }
    return [NL[id], id === 'telefone' && v.tl || id === 'estoque' && falta.length ? 'pulsa' : id === 'gerador' && !v.lz ? 'mal' : ''];
  }
  // divide a tela em uma ou duas partes; a divisão passa onde não há nenhum móvel no meio
  function arrumaMapa(W, H) {
    var F = faseAtual(), Q = {}; Object.keys(F.est).forEach(function (k) { var r = F.est[k].r, g = k.indexOf('goteira') === 0 ? 50 : 0, s = k === 'telefone' || k === 'caixas' || k === 'entrega' ? 1 : 0; Q[k] = s ? [r[0], F.H - 246, r[2], F.H - 122] : [r[0] - g, r[1] - g, r[2] + g, r[3] + g]; });
    var E = Object.keys(Q).map(function (k) { return Q[k]; }).concat((F.ilhas || []).map(function (b) { return [b[0] - 12, 0, b[0] + b[2] + 12, 0]; })), y0 = 165, y1 = F.H - 8, G = 8, alt = y1 - y0, partes = [];
    function escala(larg, altura, w, h) { var x = w / larg, y = h / altura; return x > y * 1.25 ? [y * 1.25, y] : y > x * 1.25 ? [x, x * 1.25] : [x, y]; }
    if (F.duelo || W > H * 1.2) { var e = escala(F.W, alt, W, H); partes.push({ a: 0, b: F.W, sx: e[0], sy: e[1], x: (W - F.W * e[0]) / 2, y: (H - alt * e[1]) / 2 }); }
    else {
      // o corte passa onde não há móvel; se não houver vão no meio, as metades se sobrepõem e o que está no meio aparece inteiro nas duas
      var c = 0, d, ok, fim = F.W / 2, ini = fim; for (d = 0; d < 420 && !c; d += 10) { ok = [fim + d, fim - d].filter(function (x) { return !E.some(function (r) { return r[0] < x && r[2] > x; }); }); c = ok[0] || 0; }
      E.forEach(function (r) { if (r[0] < F.W / 2 && r[2] > F.W / 2) { fim = Math.max(fim, r[2] + 10); ini = Math.min(ini, r[0] - 10); } });
      if (c && Math.max(c, F.W - c) <= Math.max(fim, F.W - ini)) fim = ini = c;
      e = escala(Math.max(fim, F.W - ini), alt, W, (H - G) / 2); var hh = alt * e[1], topo = (H - G - hh * 2) / 2; [[0, fim], [ini, F.W]].forEach(function (p, i) { partes.push({ a: p[0], b: p[1], sx: e[0], sy: e[1], x: (W - (p[1] - p[0]) * e[0]) / 2, y: topo + i * (hh + G) }); });
    }
    var M = { k: v.fa + ',' + W + ',' + H, F: F, W: W, H: H, y0: y0, h: alt, partes: partes };
    M.em = function (x, y) { var p = partes[partes.length > 1 && x >= partes[0].b ? 1 : 0]; return [p.x + (x - p.a) * p.sx, p.y + (y - y0) * p.sy, p]; };
    M.P = []; Object.keys(Q).forEach(function (k) { partes.forEach(function (p) { var r = Q[k], b = Math.min(y1, r[3]); if (r[0] >= p.a - 12 && r[2] <= p.b + 12) M.P.push({ id: k, x: p.x + (r[0] - p.a) * p.sx, y: p.y + (r[1] - y0) * p.sy, w: (r[2] - r[0]) * p.sx, h: (b - r[1]) * p.sy }); }); }); return M;
  }
  var ITN = ['bola', 'massa', 'molho', 'queijo', 'calabresa', 'manjericao', 'assada', 'queimada', 'caixa', 'ing_molho', 'ing_queijo', 'ing_calabresa', 'ing_manjericao', 'cebola', 'azeitona', 'ing_cebola', 'ing_azeitona', 'balde', 'balde_cheio', 'caixote'];
  function pinta() {                                       // mesma montagem da TV: fundo, fornos, balcões, mesas e a frente
    var c = $('cena'), x = c.getContext('2d'), q = Math.min(3, devicePixelRatio || 1), F = MP.F, n = F.id, W = MP.W, H = MP.H, falta = v.va || []; if (c.width !== Math.round(W * q) || c.height !== Math.round(H * q)) { c.width = Math.round(W * q); c.height = Math.round(H * q); }
    function it(k, a, b, s) { var i = foto('itens'), z = ITN.indexOf(k); if (i && z >= 0) x.drawImage(i, z % 5 * 150, Math.floor(z / 5) * 110, 150, 110, a - 75 * s, b - 62 * s, 150 * s, 110 * s); }
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
    MP.partes.forEach(function (p) {
      var i, B = F.H - 1080, folha = F.ilhas && foto('ilhas' + n); x.save(); x.setTransform(q, 0, 0, q, 0, 0); x.beginPath(); if (x.roundRect) x.roundRect(p.x, p.y, (p.b - p.a) * p.sx, MP.h * p.sy, 16); else x.rect(p.x, p.y, (p.b - p.a) * p.sx, MP.h * p.sy); x.clip(); x.translate(p.x, p.y); x.scale(p.sx, p.sy); x.translate(-p.a, -MP.y0);
      if ((i = foto('fundo' + n))) x.drawImage(i, 0, 0); if ((i = foto('fornos'))) v.f.forEach(function (s, k) { var a = F.fornos[k]; x.drawImage(i, [0, 1, 2, 2][s] * 320, 0, 320, 300, a - 160, 106, 320, 300); if (s > 1) it(s === 2 ? 'assada' : 'queimada', a - 5, 296, 1.25); });
      if (folha) x.drawImage(folha, 0, 0); else if (!F.ilhas && (i = foto('meio' + n))) { F.blocos.forEach(function (b) { x.drawImage(i, b[0] - 10, F.my - 6); }); if (v.po && (i = foto('portao'))) x.drawImage(i, F.portao[0] - 4, F.my - 6); }
      F.tm.forEach(function (t, k) { var z = v.ms[k]; x.textAlign = 'center'; x.fillStyle = '#7480a3'; x.font = '700 ' + (z ? 30 : 46) + 'px Outfit'; x.fillText(k + 1, t[0] - (z ? 62 : 0), t[1] + (z ? 0 : 16)); if (z) it(z === 'massa' ? 'bola' : z === 'pizza' ? 'massa' : z === 'caixote' ? z : 'ing_' + z, t[0] + 6, t[1], 1.15); });
      (v.ps || []).forEach(function (a, k) { if ((i = foto('portas'))) x.drawImage(i, a ? 0 : 160, 0, 160, 180, F.portas[k][0] - 10, 772, 160, 180); });
      if (!F.ilhas && (i = foto('baixo'))) x.drawImage(i, 50 + F.gx, 844); if ((i = foto('telefone'))) x.drawImage(i, F.pos.telefone[0] - 60, 838 + B);
      (v.gt || []).forEach(function (g, k) { if (!g) return; var o = F.goteiras[k]; x.fillStyle = 'rgba(80,170,235,.8)'; x.beginPath(); x.ellipse(o[0], o[1], 62, 28, 0, 0, 7); x.fill(); if (g > 1) it(g === 3 ? 'balde_cheio' : 'balde', o[0], o[1] - 30, 1.3); });
      if (F.apagao && (i = foto('gerador'))) x.drawImage(i, v.lz ? 0 : 210, 0, 210, 180, (F.pos.gerador ? F.pos.gerador[0] : 1821) - 105, F.pos.gerador ? 880 + B : 730, 210, 180);
      falta.forEach(function (k) { var r = F.est[k].r, a = (r[0] + r[2]) / 2, b = r[1] + 34; x.strokeStyle = '#e0304a'; x.lineWidth = 13; x.lineCap = 'round'; x.beginPath(); x.moveTo(a - 34, b - 24); x.lineTo(a + 34, b + 24); x.moveTo(a + 34, b - 24); x.lineTo(a - 34, b + 24); x.stroke(); });
      if (v.lz === 0 || v.lz === false) { x.fillStyle = 'rgba(16,10,44,.45)'; x.fillRect(0, 0, F.W, F.H); } x.restore();
    });
  }
  function cozinha() {
    var A = $('area'), W = A.clientWidth, H = A.clientHeight; if (!W || !H) return; if (!MP || MP.k !== v.fa + ',' + W + ',' + H) { MP = arrumaMapa(W, H); window.__mapa = MP; ult.cena = ult.mapa = null; }
    var ch = JSON.stringify([v.ms, v.f, v.gt, v.lz, v.va, v.po, v.ps]); if (ult.cena !== ch) { ult.cena = ch; pinta(); }
    poe('mapa', MP.P.map(function (p) { var l = lugar(p.id), longe = v.zo && !(MP.F.est[p.id].z & v.zo); return l ? '<button data-l="' + p.id + '" aria-label="' + l[0] + '" class="' + l[1] + (v.r === p.id ? ' indo' : '') + (longe ? ' longe' : '') + '" style="left:' + p.x.toFixed(1) + 'px;top:' + p.y.toFixed(1) + 'px;width:' + p.w.toFixed(1) + 'px;height:' + p.h.toFixed(1) + 'px"></button>' : ''; }).join(''));
    var e = $('eub'); if (v.xy) { var q = MP.em(v.xy[0], v.xy[1]), h = Math.max(52, 190 * q[2].sy), w = h * 160 / 190; e.hidden = false; e.style.cssText = 'width:' + w.toFixed(1) + 'px;height:' + h.toFixed(1) + 'px;background-size:' + (w * 6).toFixed(1) + 'px ' + (h * 3).toFixed(1) + 'px;background-image:url(img/b3_' + boneco + '.webp?v=6);transform:translate(' + (q[0] - w / 2).toFixed(1) + 'px,' + (q[1] - h * .94).toFixed(1) + 'px)'; }
  }
  function toque(A) {
    MP = null; A.innerHTML = '<canvas id="cena"></canvas><div id="eub" hidden></div><div class="mapa" id="mapa"></div>'; arruma = function () { MP = null; };
    A.onclick = A.onpointerdown = function (e) {           // tocar perto já vale: vai para o lugar mais próximo do dedo
      if (e.type === 'click' && e.detail) return; var b = e.target.closest('[data-l]'), id = b && b.dataset.l; if (!id && e.type === 'pointerdown' && MP) { var q = ponto(A, e), m = 36; MP.P.forEach(function (p) { if (!lugar(p.id)) return; var d = Math.hypot(Math.max(0, p.x - q[0], q[0] - p.x - p.w), Math.max(0, p.y - q[1], q[1] - p.y - p.h)); if (d < m) { m = d; id = p.id; } }); }
      if (!id) return; C.poe({ d: [++st.dn, id] }); vibra(22); aviso(lugar(id)[0], '');
    };
  }

  // retorno tátil do que acontece na TV: tombo, pegou ou largou, chegou perto de algo que dá para usar
  var sq = 0, sm = '', sd = ''; function sente() { var q = v.q || 0, m = v.m || '', d = (v.d || []).join(''); if (q && !sq) vibra([120, 50, 120]); else if (m !== sm) vibra(35); else if (d && !sd && v.md === 'dificil') vibra(14); sq = q; sm = m; sd = d; }
  // ---- o que a TV manda de volta
  var ult = {}, cap = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
  function poe(id, h) { var e = $(id); if (e && ult[id] !== h) { ult[id] = h; e.innerHTML = h; } }
  function aviso(t, k, limpa) { var a = $('av'); if (!a) return; if (limpa && a.className !== 'ruim') return; a.textContent = t; a.className = k || ''; tmsg = Date.now(); }
  function mostra() {
    if (!dentro || !v.et) return; var q = v.et === 'jogo' ? 'jogo' + v.md + (v.adm ? 1 : 0) : v.et; if (q !== tela) { tela = q; assina = ''; C.poe({ x: 0, y: 0, u: 0 }); if (v.et === 'jogo') controle(); else sala(); return; }
    if (v.et !== 'jogo') return sala(); if ($('qrtv')) $('qrtv').className = v.qr ? 'on' : '';
    var pd = v.pd || [], ab = pd.filter(function (q) { return q[0] === aberto && q[1]; })[0], CR = window.PIZZA.CORES; if (!ab) aberto = null;
    poe('peds', pd.map(function (q) { var n = '<em style="background:' + CR[q[0] % CR.length] + '">' + q[0] + '</em>'; return q[1] ? '<button data-p="' + q[0] + '" aria-expanded="' + (q[0] === aberto) + '">' + n + '<b>' + cap(q[1]) + '</b></button>' : '<div class="toca">' + n + '<b>Atenda!</b></div>'; }).join('') || '<p>Nenhum pedido agora</p>');
    $('peds').className = pd.length > 3 ? 'n' + pd.length : ''; $('abre').hidden = !ab; if (ab) { poe('abre', window.PIZZA.SABOR[ab[1]].map(function (k) { return '<span>' + mini(k) + cap(window.PIZZA.NOME[k]) + '</span>'; }).join('')); var rp = $('peds'); $('abre').style.top = (rp.offsetTop + rp.offsetHeight + 6) + 'px'; }
    if (v.g && v.g[0] !== msgN) { msgN = v.g[0]; aviso(v.g[1], v.g[2]); if (v.g[2] === 'bom') vibra([30, 40, 60]); else if (v.g[2] === 'ruim') vibra(90); } else if (Date.now() - tmsg > 2800) aviso(v.m ? 'Na mão: ' + v.m : '');
    sente(); if (v.md === 'dificil') { var p = $('peg'), u = $('usa'); p.firstChild.textContent = v.d[0] || 'Pegar'; u.firstChild.textContent = v.d[1] ? 'Segure: ' + v.d[1].toLowerCase() : 'Usar'; p.classList.toggle('nada', !v.d[0]); u.classList.toggle('nada', !v.d[1]); return; }
    cozinha();
  }
  setInterval(mostra, 700);
  escolha('');
})();
