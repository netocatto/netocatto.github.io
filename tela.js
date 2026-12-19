// Tela cheia que não se perde ao trocar de página. O navegador sai da tela cheia quando a página muda, então, ao ligar,
// esta página vira só uma moldura: o menu e os jogos passam a abrir dentro dela, sem saber disso, e a tela cheia continua.
(function () {
  var b = document.getElementById('cheia'), T = window, d, r, pede, sai, moldura = false;
  try { if (window.top !== window && window.top.document) T = window.top; } catch (e) { }       // já dentro da moldura: o botão vale para a página de fora
  d = T.document; r = d.documentElement; pede = r.requestFullscreen || r.webkitRequestFullscreen; sai = d.exitFullscreen || d.webkitExitFullscreen; if (!b || !pede || !sai) return; b.hidden = false;
  function ta() { return !!(d.fullscreenElement || d.webkitFullscreenElement); }
  function emoldura() {
    if (moldura || T !== window) return; moldura = window.__moldura = true; if (window.__paraMenu) window.__paraMenu();
    var f = document.createElement('iframe'); f.allow = 'fullscreen; autoplay; screen-wake-lock'; f.setAttribute('allowfullscreen', ''); f.title = 'Jogos na TV'; f.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;border:0;z-index:99;opacity:0';
    function foca() { try { f.contentWindow.focus(); } catch (e) { } }
    f.onload = function () { var m = document.querySelector('main'); if (m) m.remove(); f.style.opacity = 1; foca(); try { var u = f.contentWindow.location; document.title = f.contentDocument.title; if (u.href !== 'about:blank') history.replaceState(null, '', u.href); } catch (e) { } };
    f.src = 'index.html'; document.body.appendChild(f); addEventListener('focus', function () { setTimeout(foca, 0); }); d.addEventListener('fullscreenchange', function () { setTimeout(foca, 50); });
  }
  function muda() { var x = ta(), t = x ? 'Sair da tela cheia' : 'Tela cheia'; b.className = x ? 'on' : ''; b.title = t; b.setAttribute('aria-label', t); if (x) emoldura(); }
  function troca() { try { var p = ta() ? sai.call(d) : pede.call(r); if (p && p.catch) p.catch(function () { }); } catch (e) { } }
  b.addEventListener('click', troca); addEventListener('keydown', function (e) { if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !moldura) troca(); });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (n) { d.addEventListener(n, muda); addEventListener('pagehide', function () { d.removeEventListener(n, muda); }); }); if (T !== window) muda(); else if (/[?&]moldura=1/.test(location.search)) emoldura();       // ?moldura=1: teste, sem precisar da tela cheia
})();
