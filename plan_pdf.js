/* Sınıf Pusulası · Haftalık çalışma programı PDF'i (yatay A4) — öğretmen uygulaması ve veli/öğrenci sayfası ortak kullanır.
   Tasarım: uygulamanın güncel dili (Aralık 2026) — düz beyaz sayfa, gölge yok, Plus Jakarta Sans, mürekkep #1E1D1A / #7D786E,
   ince kenar #E8E2D6, krem başlık #FBF8F1, tablo başlığı #F7F3EA, sarı daireler #FFE08A, altın etiket #FFE27D→#F6AE2D,
   imza kartı kenarı #E9B949, siyah-altın pusula logosu (icons/logo.svg).
   window.SPPlan.pdf(items, bw) → Promise<{blob, pages}>; items: [{plan, meta}] (her öğrenciye bir sayfa)
   plan: {ozet, hedefler[], gunler[{gun, gorevler[{ders, sure, is, tp, q, zr?}]}], ipucu, tavsiyeler[], kitaplar{okuma[], kaynak[]}, date}
   meta: {name, cls, no, teacher, school, logo}
   bw = true → siyah-beyaz, toner dostu: hiçbir kutu doldurulmaz, yalnız ince siyah çerçeve. */
(function () {
  'use strict';
  var W = 3508, H = 2480, MX = 165, MT = 140, MB = 100, F = 'SPPJS,BBUI,"Plus Jakarta Sans",Nunito,system-ui,-apple-system,"Segoe UI",sans-serif';
  var INK = '#1E1D1A', MUT = '#7D786E', EDGE = '#E8E2D6', CREAM = '#FBF8F1', THEAD = '#F7F3EA', YEL = '#FFE08A', G1 = '#FFE27D', G2 = '#F6AE2D', GOLD = '#E9B949';
  var GUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  /* ders renkleri: uygulamadaki ders renkleri; kartta yalnız ince şerit ve küçük etiket olarak kullanılır */
  var DC = [[/türk/i, '#E2574C', '#FCE7E5'], [/mat/i, '#3B7DDD', '#E4EEFB'], [/fen/i, '#2FA36B', '#E1F4EA'], [/sosyal|inkılap|tarih/i, '#D9822B', '#FBEBDB'],
    [/ingiliz|yabancı/i, '#7B61C9', '#EEE9FA'], [/din/i, '#1F8A8A', '#DFF2F2'], [/kitap|okuma/i, '#B8862B', '#F8EDD5']];
  function dcol(n) { for (var i = 0; i < DC.length; i++) if (DC[i][0].test(n || '')) return DC[i]; return [0, '#7D786E', '#F1EEE7']; }
  var SOZ = ['Her gün biraz, her hafta çok!', 'Küçük adımlar, büyük başarılar.', 'Düzenli çalışan hedefine ulaşır.', 'Bugünün emeği, yarının başarısı.', 'Planını yap, adım adım ilerle.'];
  var gen = function (n) { var s = String(n || '').trim(); if (!s) return 'Öğretmenin'; var v = (s.toLocaleLowerCase('tr').match(/[aeıioöuü](?=[^aeıioöuü]*$)/) || ['e'])[0], suf = { a: 'ın', ı: 'ın', e: 'in', i: 'in', o: 'un', u: 'un', ö: 'ün', ü: 'ün' }[v], vw = /[aeıioöuü]$/i.test(s); return s + '’' + (vw ? 'n' : '') + suf; };
  function rr(x, X, Y, w, h, r) { r = Math.min(r, w / 2, h / 2); x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  function lines(x, t, w, max) {
    var words = String(t || '').split(/\s+/).filter(Boolean), out = [], cur = '';
    for (var i = 0; i < words.length; i++) { var tt = cur ? cur + ' ' + words[i] : words[i]; if (x.measureText(tt).width <= w || !cur) cur = tt; else { out.push(cur); cur = words[i]; } }
    if (cur) out.push(cur);
    for (var k = 0; k < out.length; k++) while (out[k].length > 1 && x.measureText(out[k]).width > w) out[k] = out[k].slice(0, -1);
    if (out.length > max) { out = out.slice(0, max); var l = out[max - 1]; while (l && x.measureText(l + '…').width > w) l = l.slice(0, -1); out[max - 1] = l + '…'; }
    return out;
  }
  function fit(x, t, w, wt, big, small) { var s = big; x.font = wt + ' ' + s + 'px ' + F; while (x.measureText(t).width > w && s > small) { s--; x.font = wt + ' ' + s + 'px ' + F; } return s; }
  function img(src) { return new Promise(function (r) { if (!src) return r(null); var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = function () { r(i); }; i.onerror = function () { r(null); }; i.src = src; }); }
  function week(d) { var x = new Date((d || new Date().toISOString().slice(0, 10)) + 'T12:00'), w = x.getDay(); x.setDate(x.getDate() + (w === 6 ? 2 : w === 0 ? 1 : 1 - w)); var o = []; for (var i = 0; i < 7; i++) { var e = new Date(x); e.setDate(x.getDate() + i); o.push(e); } return o; }
  function fdt(d, o) { try { return d.toLocaleDateString('tr-TR', o); } catch (e) { return ''; } }
  function tpOf(t) { if (t.tp) return t.tp; if (/kitap|okuma/i.test(t.ders || '')) return 'kitap'; return /soru|deneme|test/i.test(t.is || '') ? 'soru' : 'konu'; }
  function strip(s) { return String(s || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim(); }
  function donem(d) { var y = d.getFullYear(), m = d.getMonth() + 1, a = m >= 8 ? y : y - 1; return a + '-' + (a + 1) + ' • ' + (m >= 8 || m === 1 ? '1. Dönem' : '2. Dönem'); }
  function qOf(t) { var q = parseInt(t.q, 10); if (q > 0) return q; var m = /(\d{1,3})\s*(soru|test)/i.exec(t.is || ''); return m ? +m[1] : 0; }
  /* uygulamanın yazı tipi (Plus Jakarta Sans) tuvale yüklenir */
  var fontP = null;
  function fonts() {
    if (fontP) return fontP;
    fontP = (async function () {
      try {
        if (window.FontFace && document.fonts) {
          var L = [];
          [400, 500, 600, 700].forEach(function (w) {
            L.push(new FontFace('SPPJS', 'url(fonts/pjs-' + w + '.woff2)', { weight: String(w), unicodeRange: 'U+0000-00FF,U+2000-206F,U+20AC,U+2122' }));
            L.push(new FontFace('SPPJS', 'url(fonts/pjs-' + w + '-ext.woff2)', { weight: String(w), unicodeRange: 'U+0100-024F' }));
          });
          await Promise.all(L.map(function (f) { return f.load().then(function (ff) { document.fonts.add(ff); }).catch(function () {}); }));
          await Promise.all(['400', '500', '600', '700'].map(function (w) { return document.fonts.load(w + ' 30px SPPJS', 'ğüşıöçİĞÜŞÖÇ'); }));
        }
      } catch (e) {}
    })();
    return fontP;
  }

  async function canvas(plan, meta, bw, pi, pn) {
    await fonts();
    meta = meta || {}; plan = plan || {};
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
    var K = bw ? '#000' : INK, M = bw ? '#000' : MUT, E = bw ? '#000' : EDGE;
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic';
    var wk = week(plan.date), logo = await img(meta.logo || 'icons/logo.svg'), plogo = await img('icons/logo.svg');
    var days = (plan.gunler || []).slice(0, 7), maxN = Math.max(1, days.reduce(function (a, d) { return Math.max(a, (d.gorevler || []).length); }, 0)), dense = maxN >= 4;
    /* düz kart: beyaz (ya da krem) zemin + ince kenar; siyah-beyazda yalnız çerçeve */
    function card(X, Y, w, h, r, fill, edge, lw, dash) {
      rr(x, X, Y, w, h, r);
      if (!bw && fill) { x.fillStyle = fill; x.fill(); }
      if (dash) x.setLineDash(dash); x.lineWidth = bw ? 2 : (lw || 3); x.strokeStyle = bw ? '#000' : (edge || EDGE); x.stroke(); x.setLineDash([]);
    }
    function dot(cx, cy, r, glyph) { x.beginPath(); x.arc(cx, cy, r, 0, 7); if (!bw) { x.fillStyle = YEL; x.fill(); } else { x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); } if (glyph) { x.fillStyle = K; x.textAlign = 'center'; x.font = '700 ' + Math.round(r * 1.05) + 'px ' + F; x.fillText(glyph, cx, cy + r * .38); x.textAlign = 'left'; } }
    function gold(X, Y, w, h, r) { rr(x, X, Y, w, h, r); if (bw) { x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); } else { var g = x.createLinearGradient(X, Y, X + w, Y + h); g.addColorStop(0, G1); g.addColorStop(1, G2); x.fillStyle = g; x.fill(); } }
    function drawLogo(im, cx, cy, r, round) {
      if (!im) return; x.save();
      if (round) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); }
      if (bw) x.filter = 'grayscale(1) contrast(.8) brightness(1.3)';
      x.drawImage(im, cx - r, cy - r, r * 2, r * 2); x.restore(); x.filter = 'none';
      if (round) { x.lineWidth = bw ? 2 : 4; x.strokeStyle = bw ? '#000' : GOLD; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); }
    }

    /* ---- 1) başlık ---- */
    var hy = MT, hh = 268, iw = W - 2 * MX;
    card(MX, hy, iw, hh, 48, CREAM, EDGE, 3);
    var own = !!meta.logo, lr = bw ? 76 : 92, lcx = MX + 60 + lr, lcy = hy + (meta.teacher ? 112 : hh / 2);
    drawLogo(logo || plogo, lcx, lcy, lr, own);
    if (meta.teacher) { x.textAlign = 'center'; x.fillStyle = M; fit(x, meta.teacher, 2 * lr + 60, '600', 30, 22); x.fillText(meta.teacher, lcx, lcy + lr + 42); x.textAlign = 'left'; }
    var sx0 = lcx + lr + 60; x.fillStyle = bw ? '#000' : EDGE; x.fillRect(sx0, hy + 52, 4, hh - 104);
    var tx = sx0 + 50, bx = W - MX - 600, sch = (meta.school || 'Sınıf Pusulası').toLocaleUpperCase('tr-TR');
    x.fillStyle = M; fit(x, sch, bx - tx - 40, '700', 30, 22); x.fillText(sch, tx, hy + 84);
    x.fillStyle = K; fit(x, 'Haftalık Çalışma Programı', bx - tx - 40, '700', 92, 52); x.fillText('Haftalık Çalışma Programı', tx, hy + 172);
    x.fillStyle = M; fit(x, 'Planla • Uygula • İşaretle', bx - tx - 40, '500', 40, 26); x.fillText('Planla • Uygula • İşaretle', tx, hy + 228);
    gold(bx, hy + 44, 540, hh - 88, 34);
    x.textAlign = 'center'; x.fillStyle = K; x.font = '700 58px ' + F; x.fillText('BU HAFTA', bx + 270, hy + 124);
    var dr = fdt(wk[0], { day: 'numeric', month: 'long' }) + ' – ' + fdt(wk[6], { day: 'numeric', month: 'long' }); fit(x, dr, 480, '600', 40, 26); x.fillText(dr, bx + 270, hy + 182); x.textAlign = 'left';

    /* ---- 2) bilgi satırı ---- */
    var iy = hy + hh + 22, ih = 84;
    card(MX, iy, iw, ih, 42, '#FFFFFF', EDGE, 3);
    var info = 'Adı Soyadı: ' + (meta.name || '____________________') + '      Şube: ' + (meta.cls || '_____') + (meta.no ? '      No: ' + meta.no : '');
    x.fillStyle = K; fit(x, info, iw * .66, '700', 40, 28); x.fillText(info, MX + 44, iy + 56);
    x.textAlign = 'right'; x.fillStyle = M; x.font = 'italic 500 34px ' + F; x.fillText(donem(wk[0]), W - MX - 44, iy + 55); x.textAlign = 'left';

    /* ---- 3) öğretmen notu + hedefler ---- */
    var ny = iy + ih + 24, nh = dense ? 164 : 200, nw = Math.round(iw * .57), nf = dense ? 31 : 34, nl = dense ? 2 : 3;
    card(MX, ny, nw, nh, 34, '#FFFFFF', EDGE, 3);
    dot(MX + 58, ny + 44, 22, '✎'); x.fillStyle = K; x.font = '700 34px ' + F; x.fillText(gen(meta.teacher) + ' notu', MX + 96, ny + 56);
    x.fillStyle = K; x.font = '500 ' + nf + 'px ' + F; lines(x, strip(plan.ozet) || 'Bu haftanın programı seni bekliyor. Her gün görevlerini yap ve işaretle!', nw - 80, nl).forEach(function (l, i) { x.fillText(l, MX + 40, ny + 58 + (nf + 13) * (i + 1)); });
    var gx = MX + nw + 26, gw = W - MX - gx, hd = (plan.hedefler || []).slice(0, dense ? 2 : 3);
    card(gx, ny, gw, nh, 34, CREAM, EDGE, 3);
    dot(gx + 58, ny + 44, 22, '★'); x.fillStyle = K; x.font = '700 34px ' + F; x.fillText('Bu haftanın hedefleri', gx + 96, ny + 56);
    x.font = '600 ' + (nf - 2) + 'px ' + F;
    (hd.length ? hd : ['Programdaki görevlerin hepsini tamamla']).forEach(function (t, i) {
      var cy = ny + 58 + (nf + 11) * (i + 1), l = lines(x, strip(t), gw - 130, 1)[0] || '';
      x.beginPath(); x.arc(gx + 54, cy - 11, 9, 0, 7); if (!bw) { x.fillStyle = G2; x.fill(); } else { x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); }
      x.fillStyle = K; x.fillText(l, gx + 86, cy);
    });

    /* ---- alt yerleşim ---- */
    var fh = 96, fy = H - MB - fh, bh5 = dense ? 250 : 312, sy = fy - 24 - bh5;

    /* ---- 4) 7 günlük ızgara ---- */
    var top = ny + nh + 28, gap = 20, cw = (iw - gap * 6) / 7, dh = 104, gh = sy - 26 - top, bgap = 14;
    var bh = Math.min(520, (gh - dh - 12 - bgap * (maxN - 1)) / maxN);
    for (var di = 0; di < 7; di++) {
      var d = days[di] || { gun: GUN[di], gorevler: [] }, X = MX + di * (cw + gap), T = d.gorevler || [], tot = T.reduce(function (a, t) { return a + (+t.sure || 0); }, 0), we = di >= 5;
      card(X, top, cw, dh, 26, THEAD, EDGE, 3);
      if (!bw && we) { x.save(); rr(x, X, top, cw, dh, 26); x.clip(); x.fillStyle = G2; x.fillRect(X, top + dh - 8, cw, 8); x.restore(); }
      x.fillStyle = K; fit(x, d.gun || GUN[di], cw - 44, '700', 40, 28); x.fillText(d.gun || GUN[di], X + 24, top + 50);
      x.fillStyle = M; x.font = '600 28px ' + F; x.fillText(fdt(wk[di], { day: 'numeric', month: 'short' }) + (tot ? '  ·  ' + tot + ' dk' : ''), X + 24, top + 86);
      var ty = top + dh + 12;
      if (!T.length) {
        var eh = Math.max(220, Math.min(gh - dh - 12, bh * Math.min(maxN, 2) + bgap));
        card(X, ty, cw, eh, 24, CREAM, EDGE, 3, [14, 10]);
        x.save(); x.translate(X + cw / 2, ty + eh / 2); if (eh > 360) x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.fillStyle = M; x.font = '700 38px ' + F; x.fillText('DİNLENME', 0, 12); x.restore();
        if (eh <= 360) { x.textAlign = 'center'; x.fillStyle = M; x.font = 'italic 500 28px ' + F; x.fillText('Kitabını unutma', X + cw / 2, ty + eh / 2 + 56); x.textAlign = 'left'; }
        continue;
      }
      T.forEach(function (t, ti) {
        var Y = ty + ti * (bh + bgap), c = dcol(t.ders), col = bw ? '#000' : c[1], tp = tpOf(t), pad = 22, q = (tp === 'soru' || tp === 'deneme') ? qOf(t) : 0;
        card(X, Y, cw, bh, 24, '#FFFFFF', t.zr ? GOLD : EDGE, t.zr ? 4 : 3);
        if (!bw) { x.save(); rr(x, X, Y, cw, bh, 24); x.clip(); x.fillStyle = col; x.fillRect(X, Y, 9, bh); x.restore(); }
        var tight = bh < 250, fs = tight ? 27 : 30;
        var dn = strip(t.ders).replace('Fen Bilimleri', 'Fen').replace('Sosyal Bilgiler', 'Sosyal').replace('Din Kültürü', 'Din').replace('İngilizce', 'İng.');
        x.font = '700 ' + fs + 'px ' + F; var dkT = (+t.sure || 0) + ' dk', dkW = x.measureText(dkT).width + 10, pw = Math.min(cw - 2 * pad - dkW - 10, x.measureText(dn).width + 36), ph = fs + 20;
        rr(x, X + pad + 2, Y + 16, pw, ph, ph / 2); if (bw) { x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); } else { x.fillStyle = c[2]; x.fill(); }
        x.fillStyle = bw ? '#000' : col; x.fillText(lines(x, dn, pw - 32, 1)[0], X + pad + 20, Y + 16 + fs + 5);
        x.fillStyle = M; x.textAlign = 'right'; x.fillText(dkT, X + cw - pad, Y + 16 + fs + 5); x.textAlign = 'left';
        var zrH = t.zr && bh > 230 ? 34 : 0;
        if (zrH) { x.fillStyle = bw ? '#000' : '#9A6B12'; x.font = '700 24px ' + F; x.fillText('★ HER GÜN', X + pad + 4, Y + 16 + ph + 34); }
        var cbh = tight ? 48 : 56, txTop = Y + 16 + ph + 12 + zrH, txBot = Y + bh - cbh - 18 - (q && bh > 300 ? 58 : 0), avail = txBot - txTop, lf = 35, L = [];
        for (; lf >= 26; lf--) { x.font = '600 ' + lf + 'px ' + F; var mx = Math.max(1, Math.floor(avail / (lf * 1.26))); L = lines(x, strip(t.is), cw - 2 * pad - 6, Math.min(5, mx)); if (L.length * lf * 1.26 <= avail + 2 && L[L.length - 1].slice(-1) !== '…') break; }
        x.fillStyle = K; L.forEach(function (l, i) { x.fillText(l, X + pad + 4, txTop + lf + i * lf * 1.26 - 4); });
        if (q && bh > 300) { x.fillStyle = K; x.font = '700 56px ' + F; x.fillText(String(q), X + pad + 4, txBot + 50); var qw = x.measureText(String(q)).width; x.fillStyle = M; x.font = '600 30px ' + F; x.fillText('soru', X + pad + 16 + qw, txBot + 48); }
        /* işaret kutuları */
        var by = Y + bh - cbh - 16, sx = X + pad + 4, bwid = cw - 2 * pad - 8;
        x.lineWidth = bw ? 1.6 : 2.4; x.strokeStyle = bw ? '#000' : '#CFC6B4'; x.font = '700 ' + (tight ? 26 : 29) + 'px ' + F;
        function wbox(X2, Y2, w2, h2) { rr(x, X2, Y2, w2, h2, 10); if (!bw) { x.fillStyle = '#FFFFFF'; x.fill(); } x.stroke(); x.fillStyle = K; }
        x.fillStyle = K;
        if (tp === 'soru' || tp === 'deneme') {
          var seg = bwid / 3; ['D', 'Y', 'B'].forEach(function (k, i) { var kx = sx + i * seg; x.fillStyle = K; x.fillText(k, kx, by + cbh * .7); wbox(kx + 30, by, seg - 44, cbh); });
        } else if (tp === 'kitap') {
          x.fillText('Sayfa', sx, by + cbh * .7); var pw2 = x.measureText('Sayfa').width + 12, okw = x.measureText('Okudum').width + 20 + cbh; wbox(sx + pw2, by, Math.max(56, bwid - pw2 - okw - 10), cbh);
          wbox(sx + bwid - cbh, by, cbh, cbh); x.textAlign = 'right'; x.fillText('Okudum', sx + bwid - cbh - 12, by + cbh * .7); x.textAlign = 'left';
        } else {
          wbox(sx + bwid - cbh, by, cbh, cbh); x.textAlign = 'right'; x.fillText('Yaptım', sx + bwid - cbh - 12, by + cbh * .7); x.textAlign = 'left';
        }
      });
    }

    /* ---- 5) alt şerit: tavsiyeler · kitap önerileri · ipucu + imzalar ---- */
    var sw = (iw - 2 * 26) / 3, bf = dense ? 29 : 31, bl = bf + 11;
    function box(i, title, glyph, fill, edge) { var X = MX + i * (sw + 26); card(X, sy, sw, bh5, 34, fill, edge || EDGE, edge ? 4 : 3); dot(X + 56, sy + 46, 22, glyph); x.fillStyle = K; x.font = '700 34px ' + F; x.fillText(title, X + 94, sy + 58); return X; }
    var tv = (plan.tavsiyeler || []).slice(0, 4), X0 = box(0, 'Sana özel tavsiyeler', '✦', '#FFFFFF'), yy = sy + 58 + bl + 8;
    if (!tv.length) tv = ['Programı düzenli uygula; her akşam yarının görevlerine göz at.'];
    tv.forEach(function (t) { x.font = '500 ' + bf + 'px ' + F; var L = lines(x, strip(t), sw - 104, 2); if (yy + (L.length - 1) * bl > sy + bh5 - 22) return; x.beginPath(); x.arc(X0 + 48, yy - bf * .32, 7, 0, 7); if (!bw) { x.fillStyle = G2; x.fill(); } else { x.fillStyle = '#000'; x.fill(); } x.fillStyle = K; L.forEach(function (l, i) { x.fillText(l, X0 + 72, yy + i * bl); }); yy += L.length * bl + 8; });
    var kb = plan.kitaplar || {}, X1 = box(1, 'Kitap önerileri', '❖', CREAM); yy = sy + 58 + bl + 6;
    var ok = (kb.okuma || []).slice(0, dense ? 2 : 3), ks = (kb.kaynak || []).slice(0, dense ? 1 : 2);
    function kline(lab, L, def) { if (yy > sy + bh5 - 20) return; x.fillStyle = M; x.font = '700 25px ' + F; x.fillText(lab, X1 + 40, yy); var lw2 = x.measureText(lab).width + 18; x.fillStyle = K; x.font = '600 ' + (bf - 2) + 'px ' + F; (L.length ? L : [def]).forEach(function (t) { if (yy > sy + bh5 - 20) return; x.fillText(lines(x, strip(t), sw - 76 - lw2, 1)[0], X1 + 40 + lw2, yy); yy += bl - 2; }); yy += 6; }
    kline('OKUMA', ok, 'Öğretmeninin önerdiği bir kitap'); kline('KAYNAK', ks, 'Okulda kullandığın kaynaklar');
    var X2 = box(2, 'İpucu', '!', '#FFFFFF', bw ? '' : GOLD); x.fillStyle = K; x.font = '500 ' + bf + 'px ' + F;
    lines(x, strip(plan.ipucu || 'Kısa molalarla düzenli çalış; her gün aynı saatte başlamak alışkanlık kazandırır.'), sw - 76, dense ? 2 : 3).forEach(function (l, i) { x.fillText(l, X2 + 40, sy + 58 + bl + 6 + i * bl); });
    var sgy = sy + bh5 - 52, s3 = (sw - 80 - 40) / 3;
    ['Öğrenci', 'Veli', 'Öğretmen'].forEach(function (t, i) { var sx2 = X2 + 40 + i * (s3 + 20); x.strokeStyle = bw ? '#000' : '#CFC6B4'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx2, sgy); x.lineTo(sx2 + s3, sgy); x.stroke(); x.fillStyle = M; x.font = '700 24px ' + F; x.fillText(t.toLocaleUpperCase('tr-TR'), sx2, sgy + 32); });

    /* ---- 6) alt bilgi hapı ---- */
    card(MX, fy, iw, fh, 48, '#FFFFFF', EDGE, 3);
    var mr = 34; drawLogo(plogo, MX + 34 + mr, fy + fh / 2, mr, false);
    var soz = SOZ[Math.abs(Math.floor(wk[0].getTime() / 6048e5)) % SOZ.length];
    x.fillStyle = K; x.font = '700 33px ' + F; x.fillText((meta.teacher ? meta.teacher + ' • ' : '') + soz, MX + 34 + 2 * mr + 26, fy + 46);
    x.fillStyle = M; x.font = '500 24px ' + F; x.fillText('Soru görevlerinde D: doğru · Y: yanlış · B: boş sayısını yaz. ★ işaretli görevler her gün yapılır. · Sınıf Pusulası', MX + 34 + 2 * mr + 26, fy + 78);
    var pr = 36, pcx = W - MX - 30 - pr, pcy = fy + fh / 2;
    x.beginPath(); x.arc(pcx, pcy, pr, 0, 7); if (!bw) { var pg = x.createLinearGradient(pcx - pr, pcy - pr, pcx + pr, pcy + pr); pg.addColorStop(0, G1); pg.addColorStop(1, G2); x.fillStyle = pg; x.fill(); } else { x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); }
    x.textAlign = 'center'; x.fillStyle = K; var pt = (pi || 1) + '/' + (pn || 1); fit(x, pt, pr * 1.6, '700', 26, 16); x.fillText(pt, pcx, pcy + 9); x.textAlign = 'left';
    return cv;
  }
  function loadPdf() { if (window.jspdf) return Promise.resolve(); return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  async function pdf(items, bw, onStep) {
    await loadPdf(); var doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), pages = [];
    for (var i = 0; i < items.length; i++) { var cv = await canvas(items[i].plan, items[i].meta || {}, bw, i + 1, items.length); if (i) doc.addPage(); doc.addImage(cv.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, 297, 210); pages.push(cv); if (onStep) onStep(i + 1, items.length, cv); }
    return { blob: doc.output('blob'), pages: pages };
  }
  window.SPPlan = { canvas: canvas, pdf: pdf, tpOf: tpOf, dcol: dcol };
})();
