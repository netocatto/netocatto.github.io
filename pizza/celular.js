// Celular: escolha do boneco, sala (o administrador escolhe fase e modo) e o controle.
// Difícil: arrastar para andar e dois botões. Fácil: tocar no lugar e o boneco vai sozinho.
(function () {
  var $ = function (i) { return document.getElementById(i); }, app = $('app'), par = new URLSearchParams(location.search), EL = window.ELENCO;
  var mem = function (k, v) { try { if (v === undefined) return localStorage.getItem('pz_' + k); localStorage.setItem('pz_' + k, v); } catch (e) { } return null; };
  var vibra = function (p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { } }, esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var outro = null; try { outro = localStorage.getItem('es_boneco'); } catch (e) { } var boneco = mem('boneco') || outro || 'bigode', cod = (par.get('sala') || '').toUpperCase(), st = { a: 0, cm: 0, dn: 0 }, v = {}, tela = '', gira = false, inv = mem('inv') === '1', msgN = 0, tmsg = 0, dentro = false, solta = null;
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
  function sala() {
    if (v.et === 'espera') { if (assina !== 'espera') { assina = 'espera'; app.innerHTML = '<div class="adm espera"><h1>Você já está na sala!</h1><p>Uma partida está no meio. Você entra na próxima. Enquanto isso, acompanhe pela TV.</p></div>'; } return; }
    var a = JSON.stringify([v.et, v.adm, v.md, v.fa, v.js, v.rec, v.eqs, v.mu, NM]); if (a === assina) return; assina = a;
    var fim = v.et === 'fim', n = v.js.length, F = FS.filter(function (x) { return x.id === v.fa; })[0], D = !!F.duelo, rec = v.rec || {}, eq = v.eqs || [], q0 = eq.filter(function (x) { return x === 0; }).length, q1 = eq.length - q0;
    var falta = D ? (n < 2 ? 'Falta mais 1 pessoa' : n > 8 ? 'No máximo 8 pessoas' : !q0 || !q1 ? 'Uma equipe está vazia' : q0 > 4 || q1 > 4 ? 'No máximo 4 por equipe' : '') : n < F.min ? 'Falta mais 1 pessoa' : '', placar = fim && D && v.pl;
    var h = '<div class="adm"><h1>' + (placar ? (v.pl[0] === v.pl[1] ? 'Empate!' : (v.pl[0] > v.pl[1]) === (v.eq === 0) ? 'Sua equipe venceu!' : 'Não foi dessa vez') : fim ? 'R$ ' + v.din + ' ' + estr(v.es) : v.adm ? 'Você é o administrador' : 'Tudo pronto!') + '</h1>' + (placar ? '<p>' + EQ[0][0] + ': R$ ' + v.pl[0] + '<br>' + EQ[1][0] + ': R$ ' + v.pl[1] + '</p>' : fim ? '<p>' + v.np + (v.np === 1 ? ' pizza entregue' : ' pizzas entregues') + '</p>' : '');
    h += D ? '<div class="eqs">' + EQ.map(function (e, i) { return '<div style="border-color:' + e[1] + '"><b style="color:' + e[1] + '">' + e[0] + '</b><div class="turma">' + (v.js.filter(function (b, k) { return eq[k] === i; }).map(cara).join('') || '<p>Vazia</p>') + '</div></div>'; }).join('') + '</div><button class="modo tro"' + ((v.eq ? q0 : q1) >= 4 ? ' disabled' : '') + '><b>Mudar para a ' + EQ[1 - v.eq][0] + '</b></button>' : '<div class="turma">' + v.js.map(cara).join('') + '</div>';
    if (v.adm) h += '<h2>Jeito de jogar</h2><div class="par"><button class="modo" data-f="' + (D ? 1 : F.id) + '" aria-pressed="' + !D + '"><b>Todos juntos</b>Uma cozinha para a turma.</button><button class="modo" data-f="' + (D ? F.id : 11) + '" aria-pressed="' + D + '"><b>Duas equipes</b>Tela dividida, até 4 em cada.</button></div>' +
      '<h2>Cozinha</h2><div class="fases">' + FS.filter(function (x) { return !!x.duelo === D; }).map(function (x) { var r = rec[x.id]; return '<button class="modo" data-f="' + x.id + '" aria-pressed="' + (x.id === v.fa) + '"><b>' + (D ? '' : x.id + '. ') + x.nome + '</b>' + (r ? estr(r[0]) : '') + '</button>'; }).join('') + '</div><p class="desc">' + F.desc + (rec[F.id] ? ' Recorde: R$ ' + rec[F.id][1] + '.' : '') + '</p>' +
      '<h2>Controle</h2><div class="par"><button class="modo" data-m="facil" aria-pressed="' + (v.md === 'facil') + '"><b>Fácil</b>Toque no lugar e o boneco vai.</button><button class="modo" data-m="dificil" aria-pressed="' + (v.md === 'dificil') + '"><b>Difícil</b>Joystick e botões.</button></div><button class="modo mus" aria-pressed="' + !!v.mu + '"><b>Música da cantina: ' + (v.mu ? 'ligada' : 'desligada') + '</b></button>' +
      '<button class="vai"' + (falta ? ' disabled' : '') + '>' + (falta || (n === 1 ? 'Treinar sozinho' : fim ? 'Jogar de novo' : 'Começar com ' + n)) + '</button><button class="leve">Voltar ao menu na TV</button>';
    else h += '<p>' + (fim ? 'O administrador escolhe a próxima partida.' : nomeDe(v.js[0]) + ' escolhe a cozinha e começa a partida.') + '</p><div class="modo"><b>' + (D ? '' : F.id + '. ') + F.nome + '</b>' + F.desc + ' Controle ' + (v.md === 'facil' ? 'fácil' : 'difícil') + '.</div>';
    app.innerHTML = h + '</div>'; if (app.querySelector('.tro')) app.querySelector('.tro').onclick = function () { vibra(12); manda('eq'); }; if (!v.adm) return;
    [].forEach.call(app.querySelectorAll('[data-m],[data-f]'), function (b) { b.onclick = function () { vibra(12); if (b.dataset.m) manda('modo', b.dataset.m); else manda('fase', b.dataset.f); }; });
    app.querySelector('.mus').onclick = function () { vibra(12); manda('musica', v.mu ? '0' : '1'); };
    app.querySelector('.vai').onclick = function () { this.disabled = true; trava(); manda('comeca'); }; app.querySelector('.leve').onclick = function () { manda('sai'); };
  }

  // ---- jogo
  var IC = function (d) { return '<svg viewBox="0 0 28 28" aria-hidden="true">' + d + '</svg>'; };
  var I_INV = IC('<path d="M9 5L3 11l6 6M3 11h14M19 11l6 6-6 6M25 17H11"/>'), I_PAR = IC('<rect x="6" y="6" width="16" height="16" rx="3" fill="currentColor"/>');
  var I_DEIT = IC('<rect x="3" y="3" width="10" height="17" rx="2.500" opacity=".45"/><rect x="9" y="16" width="17" height="10" rx="2.500" fill="#fff"/><path d="M17 4q6 0 6 7M20 8.500l3 3 3-3"/>'), I_PE = IC('<rect x="2" y="15" width="17" height="10" rx="2.500" opacity=".45"/><rect x="15" y="8" width="10" height="17" rx="2.500" fill="#fff"/><path d="M4 11q0-7 7-7M8 1l3 3-3 3"/>');
  var arruma = null, aberto = null;                                       // pedido com os ingredientes à mostra
  function controle() {
    aberto = arruma = null;
    ult = {}; st.u = false;
    app.innerHTML = '<div class="jogo" id="jg"><div class="cima"><div class="topo">' + (v.md === 'dificil' ? '<button id="inv" aria-label="Trocar os botões de lado">' + I_INV + '<span>Inverter</span></button>' : '') + '<button id="vira"></button>' + (v.adm ? '<button id="qrtv" aria-label="Mostrar o QR code na TV">QR</button><button id="parar">' + I_PAR + '<span>Parar</span></button>' : '') + '</div><div id="peds"></div></div><div id="av" role="status"></div><div id="area"></div><div id="abre" hidden></div></div>';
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
  function usa(on) { if (!!st.u === on) return; st.u = on; C.poe({ u: on ? 1 : 0 }); if (on) vibra(12); }
  function anda(x, y) { C.poe({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 }); }
  function botao(b, on, off) { var i = null; b.onpointerdown = function (e) { e.preventDefault(); e.stopPropagation(); if (i !== null) return; i = e.pointerId; try { b.setPointerCapture(i); } catch (x) { } b.classList.add('ap'); on(); }; b.onpointerup = b.onpointercancel = function (e) { if (e.pointerId !== i) return; i = null; b.classList.remove('ap'); if (off) off(); }; b.onkeydown = function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { on(); if (off) setTimeout(off, 1400); } }; }

  // joystick fixo, como o de um controle: a base nunca sai do lugar e a alavanca aponta para o dedo
  function deslizar(A) {
    A.innerHTML = '<div class="joy"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 5.500l6 7.500H44ZM50 94.500l6-7.500H44ZM5.500 50l7.500-6v12ZM94.500 50l-7.500-6v12Z"/></svg><div class="pino"></div></div><div class="bts"><button class="bt usa" id="usa"><span></span></button><button class="bt peg" id="peg"><span></span></button></div>';
    var joy = A.querySelector('.joy'), pino = A.querySelector('.pino'), bts = A.querySelector('.bts'), id = null, M = 54, c = [0, 0];
    arruma = function () {                                 // tamanhos conforme a tela: celular ou tablet, em pé ou deitado
      var W = A.clientWidth, H = A.clientHeight, g = Math.max(80, Math.min(180, W * .34, (H - 32) / 2)), t = Math.max(140, Math.min(270, W * .46, H - 16)), pe = Math.max(10, Math.min(H * .12, 110, H - g * 2 - 22)), meio = H - pe - g - 6;
      A.style.setProperty('--g', Math.round(g) + 'px'); A.style.setProperty('--t', Math.round(t) + 'px'); bts.style.bottom = pe + 'px'; M = t * .29;
      var x = Math.max(t / 2 + 10, Math.min(W * .22, 210)); c = [inv ? W - x : x, Math.max(t / 2 + 8, Math.min(H - t / 2 - 8, meio))]; joy.style.left = c[0] + 'px'; joy.style.top = c[1] + 'px';
    }; arruma();
    function move(e) {
      var p = ponto(A, e), dx = p[0] - c[0], dy = p[1] - c[1], d = Math.hypot(dx, dy), l = d > M ? M / d : 1, k = d * l / M;   // k: 0 no centro, 1 na borda
      pino.style.transform = 'translate(' + (dx * l).toFixed(1) + 'px,' + (dy * l).toFixed(1) + 'px)'; if (k < .18) return anda(0, 0);
      var f = Math.min(1, .45 + .55 * (k - .18) / .45); anda(dx / d * f, dy / d * f);                                        // velocidade cheia a uns 2/3 do curso
    }
    A.onpointerdown = function (e) { e.preventDefault(); if (id !== null) return; var x = ponto(A, e)[0], W = A.clientWidth; if ((inv ? W - x : x) > Math.max(W * .58, 0)) return; id = e.pointerId; try { A.setPointerCapture(id); } catch (z) { } joy.classList.add('on'); vibra(8); move(e); };
    A.onpointermove = function (e) { if (e.pointerId === id) move(e); };
    A.onpointerup = A.onpointercancel = function (e) { if (e.pointerId !== id) return; id = null; pino.style.transform = ''; joy.classList.remove('on'); anda(0, 0); };
    botao($('peg'), pega); botao($('usa'), function () { usa(true); }, function () { usa(false); });
  }

  var ICO = { tel: '<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M4 31q0-13 10-14h12q10 1 10 14v2H4Z" fill="#c92a2a"/><circle cx="20" cy="26" r="6" fill="#fff"/><path d="M1 13Q2 4 9 4h22q7 0 8 9l-9 1v-4H10v4Z" fill="#e03131"/></svg>', forno: '<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M3 34V18a17 15 0 0 1 34 0v16Z" fill="#b34a33"/><path d="M10 34V21a10 9 0 0 1 20 0v13Z" fill="#2e120e"/><path class="fg" d="M13 34q-1-8 5-12 1 4 3 5 1-3 3-5 5 6 3 12Z" fill="#ff8a1f"/></svg>', lixo: '<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M9 11h22l-2 23H11Z" fill="#6f7d99"/><path d="M6 6h28v5H6ZM16 2h8v4h-8Z" fill="#4a5674"/></svg>', ok: '<svg viewBox="0 0 40 36" aria-hidden="true"><rect x="3" y="5" width="34" height="27" rx="8" fill="#2fb866"/><path d="M12 18l6 6 11-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>' };
  var IT = ['bola', 'massa', 'molho', 'queijo', 'calabresa', 'manjericao', 'assada', 'queimada', 'caixa', 'ing_molho', 'ing_queijo', 'ing_calabresa', 'ing_manjericao', 'cebola', 'azeitona', 'ing_cebola', 'ing_azeitona', 'balde', 'balde_cheio', 'caixote'];
  function ic(n) { var i = IT.indexOf(n); return '<i style="background-position:' + (i % 5) * 25 + '% ' + Math.floor(i / 5) * 100 / 3 + '%"></i>'; }
  function mini(k) { return '<s style="background-position:' + ['molho', 'queijo', 'calabresa', 'cebola', 'azeitona', 'manjericao'].indexOf(k) * 20 + '% 0"></s>'; }
  // um botão por lugar da fase: [lugar, colunas em pé (de 12), colunas deitado (de 28), conteúdo, destaque]
  var ICM = { mesa: function (z, i) { return z ? ic(z === 'massa' ? 'bola' : z === 'pizza' ? 'massa' : z === 'caixote' ? z : 'ing_' + z) + cap(window.PIZZA.NOME[z] || z) : 'Mesa ' + (i + 1); } };
  function lugares() {
    var F = FS.filter(function (x) { return x.id === v.fa; })[0], nm = F.tm.length, falta = v.va || [], o = [], ex = F.pos.estoque ? 1 : 0, tot = nm + ex, pe = tot === 4 || tot === 8 ? 3 : 4, de = nm <= 4 ? 4 : tot <= 6 ? 3 : 2;   // deitado: mesas, estoque e fornos na mesma fileira
    ['massa', 'molho', 'queijo', 'calabresa', 'cebola', 'azeitona', 'manjericao'].forEach(function (k, i) { var no = falta.indexOf(k) >= 0; o.push([k, i < 4 ? 3 : 4, 4, ic(i ? 'ing_' + k : 'bola') + (no ? 'Acabou!' : i ? cap(window.PIZZA.NOME[k]) : 'Massa'), no ? 'mal' : '']); });
    F.tm.forEach(function (x, i) { o.push(['mesa' + (i + 1), pe, de, ICM.mesa(v.ms[i], i), '']); });
    if (ex) o.push(['estoque', pe, tot === 8 ? 4 : de, ic('caixote') + 'Estoque', falta.length ? 'pulsa' : '']);
    [0, 1].forEach(function (i) { var s = v.f[i], t = ICO.forno + ['Forno ' + (i + 1), 'Assando…', 'Pronta!', 'Queimou'][s]; o.push(['forno' + (i + 1), 6, (28 - nm * de - ex * (tot === 8 ? 4 : de)) / 2, s ? t : t.replace('class="fg"', 'visibility="hidden"'), ['', '', 'pulsa', 'mal'][s]]); });
    o.push(['telefone', 3, 7, ICO.tel + 'Telefone', v.tl ? 'pulsa' : ''], ['caixas', 3, 7, ic('caixa') + 'Caixas', ''], ['entrega', 3, 7, ICO.ok + 'Entrega', ''], ['lixeira', 3, 7, ICO.lixo + 'Lixo', '']);
    if (v.gt) { o.push(['baldes', 3, 7, ic('balde') + 'Baldes', '']); var n = 0; v.gt.forEach(function (g, i) { if (g && n++ < 3) o.push(['goteira' + (i + 1), 3, 7, ic(g === 1 ? 'balde' : 'balde_cheio') + ['', 'Goteira!', 'Enchendo', 'Cheio!'][g], ['', 'mal', '', 'pulsa'][g]]); }); for (; n < 3; n++) o.push(['', 3, 7, '', '']); }
    if (v.lz !== undefined) o.push(['gerador', 12, 28, v.lz ? 'Gerador ligado' : 'Ligar o gerador!', v.lz ? '' : 'mal']);
    o.forEach(function (l) { l[5] = v.zo && l[0] && !(F.est[l[0]].z & v.zo); });
    return o;
  }
  function toque(A) { A.innerHTML = '<div class="mapa" id="mapa"></div>'; var vai = function (e) { if (e.type === 'click' && e.detail) return; var b = e.target.closest('[data-l]'); if (!b) return; C.poe({ d: [++st.dn, b.dataset.l] }); vibra(15); }; $('mapa').onpointerdown = $('mapa').onclick = vai; }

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
    if (v.md === 'dificil') { var p = $('peg'), u = $('usa'); p.firstChild.textContent = v.d[0] || 'Pegar'; u.firstChild.textContent = v.d[1] ? 'Segure: ' + v.d[1].toLowerCase() : 'Usar'; p.classList.toggle('nada', !v.d[0]); u.classList.toggle('nada', !v.d[1]); return; }
    var deit = $('jg').classList.contains('deit');
    $('mapa').className = 'mapa' + (v.gt || v.lz !== undefined ? ' cheio' : ''); poe('mapa', lugares().map(function (l) { if (!l[0]) return '<span style="grid-column:span ' + l[deit ? 2 : 1] + '"></span>'; return '<button data-l="' + l[0] + '" class="' + (v.r === l[0] ? 'indo ' : '') + l[4] + (l[5] ? ' longe' : '') + '" style="grid-column:span ' + l[deit ? 2 : 1] + '">' + l[3] + '</button>'; }).join(''));
  }
  setInterval(mostra, 700);
  escolha('');
})();
