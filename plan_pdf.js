/* Sınıf Pusulası · Haftalık çalışma programı PDF'i (yatay A4) — öğretmen uygulaması ve veli/öğrenci sayfası ortak kullanır.
   Tasarım dili "Pusula Cam": düz beyaz sayfa, gök mavisi başlık camı, pastel cam kartlar, gölge yok.
   window.SPPlan.pdf(items, bw) → Promise<{blob, pages}>; items: [{plan, meta}] (her öğrenciye bir sayfa)
   plan: {ozet, hedefler[], gunler[{gun, gorevler[{ders, sure, is, tp, q}]}], ipucu, tavsiyeler[], kitaplar{okuma[], kaynak[]}, date}
   meta: {name, cls, no, teacher, school, logo}
   bw = true → siyah-beyaz, toner dostu: hiçbir kutu doldurulmaz, yalnız ince siyah çerçeve. */
(function () {
  'use strict';
  var W = 3508, H = 2480, MX = 165, MT = 140, MB = 100, F = 'Nunito,system-ui,-apple-system,"Segoe UI",sans-serif';
  var GUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  /* ders renkleri: Sınıf Pusulası paleti (mavi · lacivert · yeşil · amber, sonra açık/koyu varyantlar); kırmızı yalnız uyarı için */
  var DC = [[/türk/i, '#3D7CC9', '#DCEBFB'], [/mat/i, '#25406B', '#E3EAF5'], [/fen/i, '#2E8B6A', '#DDF3E9'], [/sosyal|inkılap|tarih/i, '#B9741F', '#FCEBCF'],
    [/ingiliz|yabancı/i, '#2C8FB8', '#D9EFF8'], [/din/i, '#1F6E52', '#D6EDE3'], [/kitap|okuma/i, '#8C5A17', '#F6E6CC']];
  function dcol(n) { for (var i = 0; i < DC.length; i++) if (DC[i][0].test(n || '')) return DC[i]; return [0, '#4F6A95', '#E8EEF7']; }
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

  async function canvas(plan, meta, bw, pi, pn) {
    try { if (document.fonts) { await Promise.all(['900', '800', '700', '600'].map(function (w) { return document.fonts.load(w + ' 30px Nunito'); })); } } catch (e) {}
    meta = meta || {}; plan = plan || {};
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
    var NAVY = bw ? '#000' : '#25406B', MUT = bw ? '#000' : '#62789B', SUB = bw ? '#000' : '#4F6A95', EDGE = bw ? '#000' : '#D5E5F8', LW = bw ? 2 : 3;
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic';
    var wk = week(plan.date), logo = await img(meta.logo || 'icons/icon-192.png');
    var days = (plan.gunler || []).slice(0, 7), maxN = Math.max(1, days.reduce(function (a, d) { return Math.max(a, (d.gorevler || []).length); }, 0)), dense = maxN >= 4;
    /* cam kart: beyaz → pastel tint gradyanı, açık kenar; siyah-beyazda yalnız çerçeve */
    function glass(X, Y, w, h, r, tint, edge, dash) {
      rr(x, X, Y, w, h, r);
      if (!bw) { var g = x.createLinearGradient(X, Y, X + w * .9, Y + h); g.addColorStop(0, tint || '#FFFFFF'); g.addColorStop(1, '#FFFFFF'); x.fillStyle = g; x.fill(); }
      if (dash) x.setLineDash(dash); x.lineWidth = bw ? 2 : 3; x.strokeStyle = bw ? '#000' : (edge || EDGE); x.stroke(); x.setLineDash([]);
    }
    function drawLogo(cx, cy, r) {
      if (!logo) return; x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); if (!bw) { x.fillStyle = '#fff'; x.fill(); } x.clip();
      if (bw) x.filter = 'grayscale(1) contrast(.8) brightness(1.3)'; x.drawImage(logo, cx - r, cy - r, r * 2, r * 2); x.restore(); x.filter = 'none';
      x.lineWidth = bw ? 2 : 5; x.strokeStyle = bw ? '#000' : '#7FB0EA'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke();
    }

    /* ---- 1) başlık camı ---- */
    var hy = MT, hh = 268, iw = W - 2 * MX;
    rr(x, MX, hy, iw, hh, 60);
    if (bw) { x.lineWidth = 3; x.strokeStyle = '#000'; x.stroke(); }
    else { var hg = x.createLinearGradient(MX, 0, W - MX, 0); hg.addColorStop(0, '#C5E3FA'); hg.addColorStop(1, '#AED2F5'); x.fillStyle = hg; x.fill(); x.lineWidth = 3; x.strokeStyle = '#D5E5F8'; x.stroke(); }
    var lr = bw ? 76 : 92, lcx = MX + 60 + lr, lcy = hy + (meta.teacher ? 112 : hh / 2);
    drawLogo(lcx, lcy, lr);
    if (meta.teacher) { x.textAlign = 'center'; x.fillStyle = SUB; fit(x, meta.teacher, 2 * lr + 60, '700', 30, 22); x.fillText(meta.teacher, lcx, lcy + lr + 42); x.textAlign = 'left'; }
    var sx0 = lcx + lr + 60; x.fillStyle = NAVY; x.fillRect(sx0, hy + 52, 5, hh - 104);
    var tx = sx0 + 50, bx = W - MX - 600;
    x.fillStyle = SUB; fit(x, (meta.school || 'Sınıf Pusulası').toLocaleUpperCase('tr-TR'), bx - tx - 40, '900', 32, 22); x.fillText((meta.school || 'Sınıf Pusulası').toLocaleUpperCase('tr-TR'), tx, hy + 84);
    x.fillStyle = NAVY; fit(x, 'HAFTALIK ÇALIŞMA PROGRAMI', bx - tx - 40, '900', 88, 52); x.fillText('HAFTALIK ÇALIŞMA PROGRAMI', tx, hy + 172);
    x.fillStyle = SUB; fit(x, 'Planla • Uygula • İşaretle', bx - tx - 40, '700', 40, 26); x.fillText('Planla • Uygula • İşaretle', tx, hy + 228);
    rr(x, bx, hy + 40, 540, hh - 80, 34);
    if (bw) { x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); } else { var yg = x.createLinearGradient(0, hy, 0, hy + hh); yg.addColorStop(0, '#FFEFB3'); yg.addColorStop(1, '#FFDC73'); x.fillStyle = yg; x.fill(); x.lineWidth = 5; x.strokeStyle = '#9CCBF2'; x.stroke(); }
    x.textAlign = 'center'; x.fillStyle = NAVY; x.font = '900 60px ' + F; x.fillText('BU HAFTA', bx + 270, hy + 124);
    var dr = fdt(wk[0], { day: 'numeric', month: 'long' }) + ' – ' + fdt(wk[6], { day: 'numeric', month: 'long' }); fit(x, dr, 480, '800', 40, 26); x.fillText(dr, bx + 270, hy + 184); x.textAlign = 'left';

    /* ---- 2) bilgi satırı ---- */
    var iy = hy + hh + 22, ih = 84;
    glass(MX, iy, iw, ih, 42, '#FFFFFF', '#D5E5F8');
    var info = 'Adı Soyadı: ' + (meta.name || '____________________') + '      Şube: ' + (meta.cls || '_____') + (meta.no ? '      No: ' + meta.no : '');
    x.fillStyle = NAVY; fit(x, info, iw * .66, '800', 40, 28); x.fillText(info, MX + 44, iy + 56);
    x.textAlign = 'right'; x.fillStyle = MUT; x.font = 'italic 700 34px ' + F; x.fillText(donem(wk[0]), W - MX - 44, iy + 55); x.textAlign = 'left';

    /* ---- 3) öğretmen notu + hedefler ---- */
    var ny = iy + ih + 24, nh = dense ? 164 : 200, nw = Math.round(iw * .57), nf = dense ? 32 : 35, nl = dense ? 2 : 3;
    glass(MX, ny, nw, nh, 34, '#FFFFFF', '#D5E5F8');
    x.fillStyle = bw ? '#000' : '#3D7CC9'; x.font = '900 34px ' + F; x.fillText(gen(meta.teacher) + ' notu', MX + 40, ny + 54);
    x.fillStyle = NAVY; x.font = '600 ' + nf + 'px ' + F; lines(x, strip(plan.ozet) || 'Bu haftanın programı seni bekliyor. Her gün görevlerini yap ve işaretle!', nw - 80, nl).forEach(function (l, i) { x.fillText(l, MX + 40, ny + 54 + (nf + 12) * (i + 1)); });
    var gx = MX + nw + 26, gw = W - MX - gx, hd = (plan.hedefler || []).slice(0, dense ? 2 : 3);
    glass(gx, ny, gw, nh, 34, '#E3EAF5', '#C6D3E8');
    x.fillStyle = NAVY; x.font = '900 34px ' + F; x.fillText('Bu haftanın hedefleri', gx + 36, ny + 54);
    x.font = '700 ' + (nf - 2) + 'px ' + F;
    (hd.length ? hd : ['Programdaki görevlerin hepsini tamamla']).forEach(function (t, i) {
      var cy = ny + 54 + (nf + 10) * (i + 1), l = lines(x, strip(t), gw - 130, 1)[0] || '';
      rr(x, gx + 36, cy - 28, 32, 32, 8); if (!bw) { x.fillStyle = '#FFE08A'; x.fill(); } x.lineWidth = 2.5; x.strokeStyle = bw ? '#000' : '#7FB0EA'; x.stroke();
      x.fillStyle = NAVY; x.fillText(l, gx + 86, cy);
    });

    /* ---- 6) alt bilgi hapı ve 5) alt şerit yerleşimi ---- */
    var fh = 96, fy = H - MB - fh, bh5 = dense ? 250 : 312, sy = fy - 24 - bh5;

    /* ---- 4) 7 günlük ızgara ---- */
    var top = ny + nh + 28, gap = 20, cw = (iw - gap * 6) / 7, dh = 104, gh = sy - 26 - top, bgap = 14;
    var bh = Math.min(520, (gh - dh - 12 - bgap * (maxN - 1)) / maxN);
    for (var di = 0; di < 7; di++) {
      var d = days[di] || { gun: GUN[di], gorevler: [] }, X = MX + di * (cw + gap), T = d.gorevler || [], tot = T.reduce(function (a, t) { return a + (+t.sure || 0); }, 0), sun = di === 6, sat = di === 5;
      var hcT = sun ? '#DDF3E9' : sat ? '#FCEBCF' : '#DCEBFB', hcE = sun ? '#A9D9C3' : sat ? '#EDCB98' : '#9CCBF2', hcC = sun ? '#2E8B6A' : sat ? '#B9741F' : '#25406B';
      rr(x, X, top, cw, dh, 26); if (!bw) { x.fillStyle = hcT; x.fill(); } x.lineWidth = bw ? 2 : 3; x.strokeStyle = bw ? '#000' : hcE; x.stroke();
      x.fillStyle = bw ? '#000' : hcC; fit(x, d.gun || GUN[di], cw - 44, '900', 42, 28); x.fillText(d.gun || GUN[di], X + 24, top + 50);
      x.fillStyle = bw ? '#000' : '#4F6A95'; x.font = '800 29px ' + F; x.fillText(fdt(wk[di], { day: 'numeric', month: 'short' }) + (tot ? '  ·  ' + tot + ' dk' : ''), X + 24, top + 88);
      var ty = top + dh + 12;
      if (!T.length) {
        var eh = Math.max(220, Math.min(gh - dh - 12, bh * Math.min(maxN, 2) + bgap));
        glass(X, ty, cw, eh, 24, '#DDF3E9', '#A9D9C3');
        x.save(); x.translate(X + cw / 2, ty + eh / 2); if (eh > 360) x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.fillStyle = bw ? '#000' : '#2E8B6A'; x.font = '900 40px ' + F; x.fillText('★ DİNLENME ★', 0, 8); x.restore();
        if (eh <= 360) { x.textAlign = 'center'; x.fillStyle = MUT; x.font = 'italic 700 28px ' + F; x.fillText('Kitabını unutma', X + cw / 2, ty + eh / 2 + 56); x.textAlign = 'left'; }
        continue;
      }
      T.forEach(function (t, ti) {
        var Y = ty + ti * (bh + bgap), c = dcol(t.ders), col = bw ? '#000' : c[1], tp = tpOf(t), pad = 22, q = (tp === 'soru' || tp === 'deneme') ? qOf(t) : 0;
        glass(X, Y, cw, bh, 24, c[2], bw ? '#000' : c[1]);
        if (!bw) { x.save(); rr(x, X, Y, cw, bh, 24); x.clip(); x.fillStyle = col; x.fillRect(X, Y, 10, bh); x.restore(); }
        var tight = bh < 250, fs = tight ? 28 : 31;
        var dn = strip(t.ders).replace('Fen Bilimleri', 'Fen').replace('Sosyal Bilgiler', 'Sosyal').replace('Din Kültürü', 'Din').replace('İngilizce', 'İng.');
        x.font = '900 ' + fs + 'px ' + F; var dkT = (+t.sure || 0) + ' dk', dkW = x.measureText(dkT).width + 10, pw = Math.min(cw - 2 * pad - dkW - 10, x.measureText(dn).width + 36), ph = fs + 20;
        rr(x, X + pad + 2, Y + 16, pw, ph, ph / 2); if (bw) { x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); x.fillStyle = '#000'; } else { x.fillStyle = col; x.fill(); x.fillStyle = '#fff'; }
        x.fillText(lines(x, dn, pw - 32, 1)[0], X + pad + 20, Y + 16 + fs + 5);
        x.fillStyle = col; x.textAlign = 'right'; x.fillText(dkT, X + cw - pad, Y + 16 + fs + 5); x.textAlign = 'left';
        /* işaret satırı yüksekliği ve metin alanı: punto sığdıkça büyük */
        var cbh = tight ? 48 : 56, txTop = Y + 16 + ph + 12, txBot = Y + bh - cbh - 18 - (q && bh > 300 ? 58 : 0), avail = txBot - txTop, lf = 36, L = [];
        for (; lf >= 27; lf--) { x.font = '700 ' + lf + 'px ' + F; var mx = Math.max(1, Math.floor(avail / (lf * 1.24))); L = lines(x, strip(t.is), cw - 2 * pad - 6, Math.min(5, mx)); if (L.length * lf * 1.24 <= avail + 2 && L[L.length - 1].slice(-1) !== '…') break; }
        x.fillStyle = NAVY; L.forEach(function (l, i) { x.fillText(l, X + pad + 4, txTop + lf + i * lf * 1.24 - 4); });
        if (q && bh > 300) { x.fillStyle = col; x.font = '900 56px ' + F; x.fillText(String(q), X + pad + 4, txBot + 50); var qw = x.measureText(String(q)).width; x.fillStyle = MUT; x.font = '700 30px ' + F; x.fillText('soru', X + pad + 16 + qw, txBot + 48); }
        /* işaret kutuları */
        var by = Y + bh - cbh - 16, sx = X + pad + 4, bwid = cw - 2 * pad - 8, kc = bw ? '#000' : c[1];
        x.lineWidth = bw ? 1.6 : 2.4; x.strokeStyle = kc; x.fillStyle = NAVY; x.font = '900 ' + (tight ? 27 : 30) + 'px ' + F;
        function wbox(X2, Y2, w2, h2) { rr(x, X2, Y2, w2, h2, 10); if (!bw) { x.fillStyle = '#FFFFFF'; x.fill(); } x.stroke(); x.fillStyle = NAVY; }
        if (tp === 'soru' || tp === 'deneme') {
          var seg = bwid / 3; ['D', 'Y', 'B'].forEach(function (k, i) { var kx = sx + i * seg; x.fillText(k, kx, by + cbh * .7); wbox(kx + 30, by, seg - 44, cbh); });
        } else if (tp === 'kitap') {
          x.fillText('Sayfa', sx, by + cbh * .7); var pw2 = x.measureText('Sayfa').width + 12, okw = x.measureText('Okudum').width + 20 + cbh; wbox(sx + pw2, by, Math.max(56, bwid - pw2 - okw - 10), cbh);
          wbox(sx + bwid - cbh, by, cbh, cbh); x.textAlign = 'right'; x.fillText('Okudum', sx + bwid - cbh - 12, by + cbh * .7); x.textAlign = 'left';
        } else {
          wbox(sx + bwid - cbh, by, cbh, cbh); x.textAlign = 'right'; x.fillText('Yaptım', sx + bwid - cbh - 12, by + cbh * .7); x.textAlign = 'left';
        }
      });
    }

    /* ---- 5) alt şerit: tavsiyeler · kitap önerileri · ipucu + imzalar ---- */
    var sw = (iw - 2 * 26) / 3, bf = dense ? 30 : 32, bl = bf + 10;
    function box(i, title, tint, edge, tc) { var X = MX + i * (sw + 26); glass(X, sy, sw, bh5, 34, tint, edge); x.fillStyle = bw ? '#000' : tc; x.font = '900 36px ' + F; x.fillText(title, X + 36, sy + 56); return X; }
    var tv = (plan.tavsiyeler || []).slice(0, 4), X0 = box(0, 'Sana özel tavsiyeler', '#DCEBFB', '#B9D6F3', '#3D7CC9'), yy = sy + 56 + bl + 6;
    x.font = '650 ' + bf + 'px ' + F; x.fillStyle = NAVY;
    if (!tv.length) tv = ['Programı düzenli uygula; her akşam yarının görevlerine göz at.'];
    tv.forEach(function (t) { var L = lines(x, strip(t), sw - 104, 2); if (yy + (L.length - 1) * bl > sy + bh5 - 22) return; x.fillStyle = bw ? '#000' : '#3D7CC9'; x.font = '900 ' + bf + 'px ' + F; x.fillText('✦', X0 + 36, yy); x.fillStyle = NAVY; x.font = '650 ' + bf + 'px ' + F; L.forEach(function (l, i) { x.fillText(l, X0 + 76, yy + i * bl); }); yy += L.length * bl + 8; });
    var kb = plan.kitaplar || {}, X1 = box(1, 'Kitap önerileri', '#FCEBCF', '#EDCB98', '#B9741F'); yy = sy + 56 + bl + 4;
    var ok = (kb.okuma || []).slice(0, dense ? 2 : 3), ks = (kb.kaynak || []).slice(0, dense ? 1 : 2);
    function kline(lab, L, def, lc) { if (yy > sy + bh5 - 20) return; x.fillStyle = bw ? '#000' : lc; x.font = '900 27px ' + F; x.fillText(lab, X1 + 36, yy); var lw2 = x.measureText(lab).width + 18; x.fillStyle = NAVY; x.font = '700 ' + (bf - 2) + 'px ' + F; (L.length ? L : [def]).forEach(function (t, i) { if (yy > sy + bh5 - 20) return; x.fillText(lines(x, strip(t), sw - 72 - lw2, 1)[0], X1 + 36 + lw2, yy); yy += bl - 2; }); yy += 6; }
    kline('OKUMA', ok, 'Öğretmeninin önerdiği bir kitap', '#B9741F'); kline('KAYNAK', ks, 'Okulda kullandığın kaynaklar', '#3D7CC9');
    var X2 = box(2, 'İpucu', '#DDF3E9', '#A9D9C3', '#2E8B6A'); x.fillStyle = NAVY; x.font = '600 ' + bf + 'px ' + F;
    lines(x, strip(plan.ipucu || 'Kısa molalarla düzenli çalış; her gün aynı saatte başlamak alışkanlık kazandırır.'), sw - 72, dense ? 2 : 3).forEach(function (l, i) { x.fillText(l, X2 + 36, sy + 56 + bl + 4 + i * bl); });
    var sgy = sy + bh5 - 52, s3 = (sw - 72 - 40) / 3;
    ['Öğrenci', 'Veli', 'Öğretmen'].forEach(function (t, i) { var sx2 = X2 + 36 + i * (s3 + 20); x.strokeStyle = bw ? '#000' : '#9FB2CF'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx2, sgy); x.lineTo(sx2 + s3, sgy); x.stroke(); x.fillStyle = NAVY; x.font = '800 26px ' + F; x.fillText(t.toLocaleUpperCase('tr-TR'), sx2, sgy + 32); });

    /* ---- 6) alt bilgi hapı ---- */
    glass(MX, fy, iw, fh, 48, '#FFFFFF', '#D5E5F8');
    var mr = 32; drawLogo(MX + 34 + mr, fy + fh / 2, mr);
    var soz = SOZ[Math.abs(Math.floor(wk[0].getTime() / 6048e5)) % SOZ.length];
    x.fillStyle = NAVY; x.font = '900 34px ' + F; x.fillText((meta.teacher ? meta.teacher + ' • ' : '') + soz, MX + 34 + 2 * mr + 26, fy + 46);
    x.fillStyle = MUT; x.font = '700 24px ' + F; x.fillText('Soru görevlerinde D: doğru · Y: yanlış · B: boş sayısını yaz. Görevi bitirince kutuyu işaretle. · Sınıf Pusulası', MX + 34 + 2 * mr + 26, fy + 78);
    var pr = 36, pcx = W - MX - 30 - pr, pcy = fy + fh / 2;
    x.beginPath(); x.arc(pcx, pcy, pr, 0, 7); if (!bw) { x.fillStyle = '#FFE08A'; x.fill(); } x.lineWidth = bw ? 2 : 3; x.strokeStyle = bw ? '#000' : '#9CCBF2'; x.stroke();
    x.textAlign = 'center'; x.fillStyle = NAVY; var pt = (pi || 1) + '/' + (pn || 1); fit(x, pt, pr * 1.6, '900', 26, 16); x.fillText(pt, pcx, pcy + 9); x.textAlign = 'left';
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
