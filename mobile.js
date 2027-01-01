/* ================= SINIF PUSULASI · KÜÇÜK EKRAN DAVRANIŞI (≤599px) =================
   Ana menüyü (#nav) telefonda alt çubuğa taşır; ortaya dönen pusula düğmesi ve pusula sayfası ekler.
   Uygulamanın kendi kodu #nav'ı kimliğiyle bulduğu için yer değiştirmesi bir şeyi bozmaz;
   tıklamalar document üzerinden yakalandığı için aynen çalışır. Geniş ekranda her şey eski yerine döner. */
(function () {
  'use strict';
  var mq = window.matchMedia('(max-width:599px)');
  var home = null, homeNext = null, bar = null, sheet = null, obs = null;
  /* Alt çubuk: kenarlarda önemli başlıklar (Ana · Sınıf | Görev · BireBir), ortada dönen pusula.
     Pusula: hızlı işlemler + bütün modüller (Kulüp/DYK, Rehberlik, Evrak, Ayarlar dahil). */
  var MODS = [
    { t: 'home', n: 'Ana Sayfa' }, { t: 'classes', n: 'Sınıflar' }, { t: 'lig', n: 'Lig' }, { t: 'prog', n: 'Program' }, { t: 'exams', n: 'Denemeler' }, { t: 'kulup', n: 'Kulüp / DYK' }, { t: 'lists', n: 'Görevler' },
    { t: 'guide', n: 'Rehberlik' }, { t: 'evrak', n: 'Evrak' }, { t: 'pkut', n: 'Kütüphane' }, { t: 'bb', n: 'BireBir' }, { t: 'settings', n: 'Ayarlar' }
  ];
  var ACTS = [
    { a: 'fbDice', e: '🎲', n: 'Rastgele öğrenci' }, { a: 'fbOdul', e: '⭐', n: 'Ödül ver' }, { a: 'fbIyi', e: '💚', n: 'İyilik ekle' }, { a: 'fbCeza', e: '⚠️', n: 'Yaptırım' },
    { a: 'goNewList', e: '✅', n: 'Yeni takip' }, { a: 'fbInek', e: '📅', n: 'Çalışma programı' }, { a: 'fbTahta', e: '🖥️', n: 'Tahta ekranı' }
  ];
  var CMP = '<svg class="mcs" viewBox="0 0 1024 1024" aria-hidden="true"><defs><linearGradient id="McG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFE9A3"/><stop offset=".5" stop-color="#F6C445"/><stop offset=".5" stop-color="#E0A020"/><stop offset="1" stop-color="#B57708"/></linearGradient></defs>' +
    '<circle cx="512" cy="512" r="400" fill="none" stroke="#1E1D1A" stroke-width="64"/><g fill="#1E1D1A" opacity=".55"><circle cx="512" cy="196" r="22"/><circle cx="828" cy="512" r="22"/><circle cx="512" cy="828" r="22"/><circle cx="196" cy="512" r="22"/></g>' +
    '<g class="mcn"><path d="M512 230 L598 512 L426 512Z" fill="url(#McG)"/><path d="M426 512 L598 512 L512 794Z" fill="#1E1D1A"/></g><circle cx="512" cy="512" r="30" fill="#fff" stroke="#1E1D1A" stroke-width="12"/></svg>';

  function nav() { return document.getElementById('nav'); }
  function iconOf(t) {
    var b = nav() && nav().querySelector('button[data-t="' + t + '"] .ni');
    return b ? b.innerHTML : '';
  }
  function moreBtn() {
    var n = nav(); if (!n) return null;
    var m = n.querySelector('.mcmp');
    if (!m) {
      m = document.createElement('button');
      m.type = 'button'; m.className = 'mcmp';
      m.setAttribute('aria-label', 'Pusula: bütün modüller ve hızlı işlemler');
      m.innerHTML = '<span class="mcr">' + CMP + '</span>';
      m.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); sheet && !sheet.hidden ? closeMore() : openMore(); });
    }
    return m;
  }
  function sync() {
    var n = nav(); if (!n || !bar || !bar.contains(n)) return;
    var m = moreBtn(); if (!m) return;
    var after = n.querySelector('button[data-t="classes"]');
    if (after && after.nextSibling !== m) n.insertBefore(m, after.nextSibling); // uygulama menüyü yeniden yazınca yerine koy
    var on = ['kulup', 'guide', 'evrak', 'pkut', 'settings', 'lig', 'prog', 'exams'].some(function (t) { var b = n.querySelector('button[data-t="' + t + '"]'); return b && b.classList.contains('on'); });
    m.classList.toggle('on', on);
  }
  function openMore() {
    if (!sheet) {
      sheet = document.createElement('div'); sheet.id = 'mmore'; sheet.hidden = true;
      sheet.addEventListener('click', function (e) {
        var it = e.target.closest('[data-mt]');
        if (it) {
          closeMore();
          var b = nav() && nav().querySelector('button[data-t="' + it.dataset.mt + '"]');
          if (b) b.click();
          return;
        }
        if (e.target.closest('[data-a]')) { closeMore(); return; } // hızlı işlem: uygulamanın kendi tıklama işleyicisi çalışır
        if (e.target === sheet || e.target.closest('.mshx')) closeMore();
      });
      document.body.appendChild(sheet);
    }
    var n = nav();
    sheet.innerHTML = '<div class="msh" role="menu"><div class="mshh"><span class="mshc">' + CMP + '</span><b>Pusula</b><button class="mshx" aria-label="Kapat">✕</button></div>' +
      '<div class="msec">Hızlı işlemler</div><div class="mact">' + ACTS.map(function (x) {
        return '<button class="mac" data-a="' + x.a + '"><span>' + x.e + '</span><small>' + x.n + '</small></button>';
      }).join('') + '</div>' +
      '<div class="msec">Modüller</div><div class="mgrid">' + MODS.filter(function (x) { return !(x.t === 'bb' && window.BB_GIZLI); }).map(function (x) {
        var on = n && n.querySelector('button[data-t="' + x.t + '"].on');
        return '<button class="mit' + (on ? ' on' : '') + '" data-mt="' + x.t + '"><span class="mi">' + iconOf(x.t) + '</span><b>' + x.n + '</b></button>';
      }).join('') + '</div></div>';
    sheet.hidden = false;
    document.body.classList.add('mcopen');
  }
  function closeMore() { if (sheet) sheet.hidden = true; if (document.body.classList.contains('mcopen')) document.body.classList.remove('mcopen'); } // koşulsuz remove gövde gözlemcisini sonsuz döngüye sokar

  /* Basma efekti + titreşim: Android'de navigator.vibrate; iPhone'da (iOS 18+) gizli "switch" kutusu dokunsal geri bildirim verir */
  var hapL = null;
  function haptic(ms) {
    try {
      if (navigator.vibrate) { navigator.vibrate(ms || 10); return; }
      if (/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) {
        if (!hapL) { hapL = document.createElement('label'); hapL.setAttribute('aria-hidden', 'true'); hapL.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none'; var c = document.createElement('input'); c.type = 'checkbox'; c.setAttribute('switch', ''); c.tabIndex = -1; hapL.appendChild(c); document.body.appendChild(hapL); }
        hapL.click();
      }
    } catch (e) {}
  }
  window.SPHaptic = haptic;
  function pressOn(e) {
    var b = e.target.closest && e.target.closest('#mnav #nav>button,#mmore .mac,#mmore .mit,#spP .pp-nav button,#ppCm .cmg button');
    if (!b) return;
    b.classList.add('prs');
    haptic(b.classList.contains('mcmp') || b.classList.contains('pp-cmp') ? 14 : 8);
  }
  function pressOff() { var l = document.querySelectorAll('.prs'); for (var i = 0; i < l.length; i++) l[i].classList.remove('prs'); }
  document.addEventListener('pointerdown', pressOn, { passive: true, capture: true });
  ['pointerup', 'pointercancel'].forEach(function (t) { document.addEventListener(t, function () { setTimeout(pressOff, 90); }, { passive: true, capture: true }); });

  function toBar() {
    var n = nav(); if (!n) return;
    if (!bar) { bar = document.createElement('div'); bar.id = 'mnav'; }
    if (!bar.parentNode) document.body.appendChild(bar);
    if (!bar.contains(n)) { home = n.parentNode; homeNext = n.nextSibling; bar.appendChild(n); }
    if (!document.body.classList.contains('mbar')) { document.body.classList.add('mbar'); document.documentElement.classList.add('mbar'); refit(); }
    if (!obs) { obs = new MutationObserver(sync); }
    obs.observe(n, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    sync();
  }
  function toTop() {
    var n = nav();
    if (obs) obs.disconnect();
    if (n && bar && bar.contains(n) && home) { home.insertBefore(n, homeNext && homeNext.parentNode === home ? homeNext : null); }
    var m = n && n.querySelector('.mcmp'); if (m) m.remove();
    if (bar && bar.parentNode) bar.remove();
    if (document.body.classList.contains('mbar')) { document.body.classList.remove('mbar'); document.documentElement.classList.remove('mbar'); refit(); }
    closeMore();
  }
  function refit() { setTimeout(function () { try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 30); }
  function apply() {
    if (document.body.classList.contains('spport')) { toTop(); return; } // veli/öğrenci sayfasında menü yok
    mq.matches ? toBar() : toTop();
  }
  /* Birebir sekme şeridinde etkin sekmeyi ortaya getir */
  function centerBB() {
    if (!mq.matches) return;
    var on = document.querySelector('.bbL .bbside .bbsi.on');
    if (on) { var sd = on.parentNode, x = on.offsetLeft - (sd.clientWidth - on.offsetWidth) / 2;
    if (Math.abs(sd.scrollLeft - x) > 4) sd.scrollLeft = x; }
    var w = document.querySelector('.bbwgw'), now = w && w.querySelector('.bbcol.now');
    if (w && now && !w._spc) { w._spc = 1; w.scrollLeft = Math.max(0, now.offsetLeft - 12); }
  }
  /* Birebir: menüyü öğrenci seçimiyle aynı satıra al, açılır yap */
  var bbHome = false, bbProg = false;
  function bbArrange() {
    if (!mq.matches) return;
    var main = document.querySelector('#view .bbmain'), side = document.querySelector('#view .bbside');
    if (!main || !side || side.closest('.bbmrow')) return;
    var row = document.createElement('div'); row.className = 'bbmrow';
    row.appendChild(side);
    var stc = main.querySelector('.bbstc');
    if (stc && !stc.closest('.bbmsg,.bbch')) {
      var par = stc.parentElement; row.appendChild(stc);
      if (par && par.classList.contains('bbstb') && !par.children.length) par.remove();
    } else row.classList.add('solo');
    main.insertBefore(row, main.firstChild);
  }
  function bbClose() { var o = document.querySelector('.bbmrow .bbside.bbopen'); if (o) o.classList.remove('bbopen'); }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest && t.closest('[data-a="tab"][data-t="bb"]')) bbHome = true;
    if (!mq.matches || bbProg) return;
    var side = t.closest && t.closest('.bbmrow .bbside');
    if (side) {
      var on = t.closest('.bbsi.on');
      if (on) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); side.classList.toggle('bbopen'); return; }
      if (!side.classList.contains('bbopen')) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); side.classList.add('bbopen'); return; }
      setTimeout(bbClose, 0); // seçilen sekme / eylem uygulamaya gider, menü kapanır
      return;
    }
    bbClose();
  }, true);
  function bbDefault() {
    if (!bbHome) return;
    var dash = document.querySelector('#view .bbside [data-bb="tab"][data-v="dash"]');
    if (!dash) return;
    bbHome = false;
    if (!dash.classList.contains('on')) { bbProg = true; try { dash.click(); } finally { bbProg = false; } }
  }
  function start() {
    if (!nav()) { setTimeout(start, 120); return; }
    apply();
    (mq.addEventListener ? mq.addEventListener('change', apply) : mq.addListener(apply));
    new MutationObserver(function () { apply(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMore(); });
    var v = document.getElementById('view');
    if (v) new MutationObserver(function () { bbDefault(); bbArrange(); requestAnimationFrame(centerBB); }).observe(v, { childList: true });
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();
