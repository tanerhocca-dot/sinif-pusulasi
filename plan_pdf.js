/* Sınıf Pusulası · Haftalık çalışma programı PDF'i (yatay A4) — öğretmen uygulaması ve veli/öğrenci sayfası ortak kullanır.
   window.SPPlan.pdf(items, bw) → Promise<Blob>; items: [{plan, meta}] (her öğrenciye bir sayfa)
   plan: {ozet, hedefler[], gunler[{gun, gorevler[{ders, sure, is, tp, q}]}], ipucu, tavsiyeler[], kitaplar{okuma[], kaynak[]}, date}
   meta: {name, cls, no, teacher, school, logo}
   bw = true → siyah-beyaz, toner dostu: dolgu yok, yalnız ince siyah çerçeve. */
(function () {
  'use strict';
  var W = 3508, H = 2480, M = 90, F = 'Nunito,system-ui,-apple-system,"Segoe UI",sans-serif';
  var GUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  var DC = [[/türk/i, '#E0574F', '#FCE3E1'], [/mat/i, '#3D7CC9', '#DCEBFB'], [/fen/i, '#2E8B6A', '#DDF3E9'], [/sosyal|inkılap|tarih/i, '#B9741F', '#FCEBCF'],
    [/ingiliz|yabancı/i, '#C2509A', '#F8E1EF'], [/din/i, '#7A5BC7', '#ECE5FA'], [/kitap|okuma/i, '#8A5CC9', '#EFE6FB']];
  function dcol(n) { for (var i = 0; i < DC.length; i++) if (DC[i][0].test(n || '')) return DC[i]; return [0, '#5B6B85', '#E8EDF5']; }
  var gen = n => { const s = String(n || '').trim(); if (!s) return 'Öğretmenin'; const v = (s.toLocaleLowerCase('tr').match(/[aeıioöuü](?=[^aeıioöuü]*$)/) || ['e'])[0], suf = { a: 'ın', ı: 'ın', e: 'in', i: 'in', o: 'un', u: 'un', ö: 'ün', ü: 'ün' }[v], vw = /[aeıioöuü]$/i.test(s); return s + '’' + (vw ? 'n' : '') + suf; };
  function rr(x, X, Y, w, h, r) { r = Math.min(r, w / 2, h / 2); x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  function lines(x, t, w, max) {
    var words = String(t || '').split(/\s+/).filter(Boolean), out = [], cur = '';
    for (var i = 0; i < words.length; i++) { var tt = cur ? cur + ' ' + words[i] : words[i]; if (x.measureText(tt).width <= w || !cur) cur = tt; else { out.push(cur); cur = words[i]; } }
    if (cur) out.push(cur);
    if (out.length > max) { out = out.slice(0, max); var l = out[max - 1]; while (l && x.measureText(l + '…').width > w) l = l.slice(0, -1); out[max - 1] = l + '…'; }
    return out;
  }
  function fit(x, t, w, wt, big, small) { var s = big; x.font = wt + ' ' + s + 'px ' + F; while (x.measureText(t).width > w && s > small) { s--; x.font = wt + ' ' + s + 'px ' + F; } return s; }
  function img(src) { return new Promise(function (r) { if (!src) return r(null); var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = function () { r(i); }; i.onerror = function () { r(null); }; i.src = src; }); }
  function week(d) { var x = new Date((d || new Date().toISOString().slice(0, 10)) + 'T12:00'), w = x.getDay(); x.setDate(x.getDate() + (w === 6 ? 2 : w === 0 ? 1 : 1 - w)); var o = []; for (var i = 0; i < 7; i++) { var e = new Date(x); e.setDate(x.getDate() + i); o.push(e); } return o; }
  function fdt(d, o) { try { return d.toLocaleDateString('tr-TR', o); } catch (e) { return ''; } }
  function tpOf(t) { if (t.tp) return t.tp; if (/kitap|okuma/i.test(t.ders || '')) return 'kitap'; return /soru|deneme|test/i.test(t.is || '') ? 'soru' : 'konu'; }
  function strip(s) { return String(s || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim(); }

  async function canvas(plan, meta, bw) {
    try { if (document.fonts) { await document.fonts.load('800 30px Nunito'); await document.fonts.load('600 30px Nunito'); } } catch (e) {}
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
    var NAVY = bw ? '#000' : '#25406B', MUT = bw ? '#000' : '#62789B', LINE = bw ? '#000' : '#D5E5F8', INK = bw ? '#000' : '#25406B';
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic';
    var wk = week(plan.date), logo = await img(meta.logo || 'icons/icon-192.png');
    /* ---- başlık ---- */
    var hy = M - 20, hh = 230;
    rr(x, M, hy, W - 2 * M, hh, 44);
    if (bw) { x.lineWidth = 3; x.strokeStyle = '#000'; x.stroke(); }
    else { var g = x.createLinearGradient(M, 0, W - M, 0); g.addColorStop(0, '#BFE0FA'); g.addColorStop(1, '#A4CCF4'); x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = '#9CCBF2'; x.stroke(); }
    var lr = 82, lcx = M + 50 + lr, lcy = hy + hh / 2;
    if (logo) { x.save(); x.beginPath(); x.arc(lcx, lcy, lr, 0, 7); x.fillStyle = '#fff'; if (!bw) x.fill(); x.clip(); if (bw) x.filter = 'grayscale(1) contrast(.8) brightness(1.3)'; x.drawImage(logo, lcx - lr, lcy - lr, lr * 2, lr * 2); x.restore(); x.filter = 'none'; }
    x.lineWidth = bw ? 2 : 6; x.strokeStyle = bw ? '#000' : '#FFFFFF'; x.beginPath(); x.arc(lcx, lcy, lr, 0, 7); x.stroke();
    var tx = lcx + lr + 50, bx = W - M - 640;
    x.fillStyle = bw ? '#000' : '#4F6A95'; x.font = '800 34px ' + F; x.fillText(((meta.teacher ? meta.teacher + ' · ' : '') + 'SINIF PUSULASI').toLocaleUpperCase('tr-TR'), tx, hy + 70);
    x.fillStyle = NAVY; fit(x, 'Haftalık Çalışma Programı', bx - tx - 40, '900', 78, 50); x.fillText('Haftalık Çalışma Programı', tx, hy + 150);
    x.fillStyle = bw ? '#000' : '#4F6A95'; var sub = [meta.name, meta.cls, meta.no ? 'No ' + meta.no : '', meta.school].filter(Boolean).join('  ·  '); fit(x, sub, bx - tx - 40, '800', 40, 26); x.fillText(sub, tx, hy + 205);
    rr(x, bx, hy + 34, 580, hh - 68, 30);
    if (bw) { x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); } else { var yg = x.createLinearGradient(0, hy, 0, hy + hh); yg.addColorStop(0, '#FFEFB3'); yg.addColorStop(1, '#FFDC73'); x.fillStyle = yg; x.fill(); x.lineWidth = 3; x.strokeStyle = '#9CCBF2'; x.stroke(); }
    x.textAlign = 'center'; x.fillStyle = NAVY; x.font = '900 40px ' + F; x.fillText('HAFTA', bx + 290, hy + 100);
    var dr = fdt(wk[0], { day: 'numeric', month: 'long' }) + ' – ' + fdt(wk[6], { day: 'numeric', month: 'long' }); fit(x, dr, 520, '800', 42, 28); x.fillText(dr, bx + 290, hy + 158); x.textAlign = 'left';
    /* ---- öğretmen notu + hedefler ---- */
    var ny = hy + hh + 30, nh = 200, nw = Math.round((W - 2 * M) * .56);
    rr(x, M, ny, nw, nh, 30); if (!bw) { x.fillStyle = '#F7FAFF'; x.fill(); } x.lineWidth = bw ? 2 : 3; x.strokeStyle = LINE; x.stroke();
    x.fillStyle = NAVY; x.font = '900 34px ' + F; x.fillText(gen(meta.teacher) + ' notu', M + 40, ny + 58);
    x.fillStyle = INK; var ofs = 31; x.font = '600 ' + ofs + 'px ' + F; var oz = lines(x, strip(plan.ozet), nw - 80, 3); oz.forEach(function (l, i) { x.fillText(l, M + 40, ny + 108 + i * 40); });
    var gx = M + nw + 30, gw = W - M - gx, hd = (plan.hedefler || []).slice(0, 3);
    rr(x, gx, ny, gw, nh, 30); if (!bw) { x.fillStyle = '#FFF8DC'; x.fill(); x.strokeStyle = '#F3D17A'; } else x.strokeStyle = '#000'; x.lineWidth = bw ? 2 : 3; x.stroke();
    x.fillStyle = bw ? '#000' : '#B9741F'; x.font = '900 32px ' + F; x.fillText('Bu haftanın hedefleri', gx + 36, ny + 56);
    x.fillStyle = INK; x.font = '700 29px ' + F; hd.forEach(function (t, i) { var l = lines(x, strip(t), gw - 120, 1)[0] || ''; var cy = ny + 100 + i * 40; x.lineWidth = 2.5; x.strokeStyle = bw ? '#000' : '#B9741F'; rr(x, gx + 36, cy - 24, 26, 26, 6); x.stroke(); x.fillText(l, gx + 80, cy); });
    /* ---- 7 günlük ızgara: görev kutuları ---- */
    var top = ny + nh + 34, bottomH = 380, gh = H - top - bottomH - 96, gap = 22, cw = (W - 2 * M - gap * 6) / 7, days = (plan.gunler || []).slice(0, 7);
    var maxN = Math.max(1, days.reduce(function (a, d) { return Math.max(a, (d.gorevler || []).length); }, 0)), dh = 96, bgap = 14;
    var bh = Math.min(470, (gh - dh - 10 - bgap * (maxN - 1)) / maxN), small = bh < 230;
    for (var di = 0; di < 7; di++) {
      var d = days[di] || { gun: GUN[di], gorevler: [] }, X = M + di * (cw + gap), T = d.gorevler || [], tot = T.reduce(function (a, t) { return a + (+t.sure || 0); }, 0), we = di >= 5;
      rr(x, X, top, cw, dh, 24); if (bw) { x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); } else { x.fillStyle = we ? '#E3EAF5' : '#25406B'; x.fill(); }
      x.fillStyle = bw ? '#000' : we ? '#25406B' : '#fff'; fit(x, d.gun || GUN[di], cw - 40, '900', 38, 26); x.fillText(d.gun || GUN[di], X + 24, top + 50);
      x.font = '700 26px ' + F; x.fillStyle = bw ? '#000' : we ? '#4F6A95' : 'rgba(255,255,255,.8)'; x.fillText(fdt(wk[di], { day: 'numeric', month: 'short' }) + (tot ? '  ·  ' + tot + ' dk' : ''), X + 24, top + 82);
      if (!T.length) { x.fillStyle = MUT; x.font = '700 28px ' + F; x.textAlign = 'center'; x.fillText('Dinlenme günü', X + cw / 2, top + dh + 80); x.textAlign = 'left'; }
      T.forEach(function (t, ti) {
        var Y = top + dh + 12 + ti * (bh + bgap), c = dcol(t.ders), col = bw ? '#000' : c[1], tp = tpOf(t), pad = 20;
        rr(x, X, Y, cw, bh, 22); if (!bw) { var bg2 = x.createLinearGradient(X, Y, X + cw, Y + bh); bg2.addColorStop(0, c[2]); bg2.addColorStop(1, '#FFFFFF'); x.fillStyle = bg2; x.fill(); }
        x.lineWidth = bw ? 1.6 : 2.5; x.strokeStyle = bw ? '#000' : col; x.stroke();
        if (!bw) { x.save(); rr(x, X, Y, cw, bh, 22); x.clip(); x.fillStyle = col; x.fillRect(X, Y, 10, bh); x.restore(); }
        var dn = strip(t.ders).replace('Fen Bilimleri', 'Fen').replace('Sosyal Bilgiler', 'Sosyal').replace('Din Kültürü', 'Din'), fs = small ? 25 : 28;
        x.font = '900 ' + fs + 'px ' + F; var pw = Math.min(cw - 150, x.measureText(dn).width + 34);
        rr(x, X + pad + 4, Y + 16, pw, fs + 18, 12); if (bw) { x.lineWidth = 1.6; x.strokeStyle = '#000'; x.stroke(); x.fillStyle = '#000'; } else { x.fillStyle = col; x.fill(); x.fillStyle = '#fff'; }
        x.fillText(lines(x, dn, pw - 30, 1)[0], X + pad + 21, Y + 16 + fs + 2);
        x.fillStyle = bw ? '#000' : col; x.font = '800 ' + (fs - 2) + 'px ' + F; x.textAlign = 'right'; x.fillText((+t.sure || 0) + ' dk', X + cw - pad, Y + 16 + fs + 2); x.textAlign = 'left';
        var cbh = small ? 46 : 54, avail = bh - (fs + 44) - cbh - 22, lf = small ? 25 : 28, ml = Math.max(1, Math.min(4, Math.floor(avail / (lf * 1.22))));
        x.fillStyle = INK; x.font = '700 ' + lf + 'px ' + F; lines(x, strip(t.is), cw - 2 * pad - 6, ml).forEach(function (l, i) { x.fillText(l, X + pad + 4, Y + fs + 44 + lf + i * lf * 1.22); });
        /* işaret kutuları */
        var by = Y + bh - cbh - 14, sx = X + pad + 4, bwid = (cw - 2 * pad - 8);
        x.lineWidth = bw ? 1.6 : 2.2; x.strokeStyle = bw ? '#000' : '#7D90AE'; x.fillStyle = bw ? '#000' : '#25406B'; x.font = '900 ' + (small ? 24 : 27) + 'px ' + F;
        if (tp === 'soru' || tp === 'deneme') {
          var seg = bwid / 3; ['D', 'Y', 'B'].forEach(function (k, i) { var kx = sx + i * seg; x.fillText(k, kx, by + cbh * .68); var w2 = seg - 48; rr(x, kx + 30, by, w2, cbh, 9); if (!bw) { x.save(); x.fillStyle = '#FFFFFF'; x.fill(); x.restore(); } x.stroke(); });
        } else if (tp === 'kitap') {
          x.fillText('Sayfa', sx, by + cbh * .68); var pw2 = x.measureText('Sayfa').width + 14, okw = x.measureText('Okudum').width + 24 + cbh; rr(x, sx + pw2, by, Math.max(60, bwid - pw2 - okw - 12), cbh, 9); if (!bw) { x.save(); x.fillStyle = '#fff'; x.fill(); x.restore(); } x.stroke();
          rr(x, sx + bwid - cbh, by, cbh, cbh, 9); if (!bw) { x.save(); x.fillStyle = '#fff'; x.fill(); x.restore(); } x.stroke(); x.textAlign = 'right'; x.fillText('Okudum', sx + bwid - cbh - 12, by + cbh * .68); x.textAlign = 'left';
        } else {
          rr(x, sx + bwid - cbh, by, cbh, cbh, 9); if (!bw) { x.save(); x.fillStyle = '#fff'; x.fill(); x.restore(); } x.stroke(); x.textAlign = 'right'; x.fillText('Yaptım', sx + bwid - cbh - 12, by + cbh * .68); x.textAlign = 'left';
        }
      });
    }
    /* ---- alt şerit: tavsiyeler · kitap önerileri · ipucu ve imzalar ---- */
    var sy = H - bottomH - 80, sw = (W - 2 * M - 2 * 26) / 3;
    function box(i, title, fill, stroke) { var X = M + i * (sw + 26); rr(x, X, sy, sw, bottomH, 30); if (!bw) { x.fillStyle = fill; x.fill(); x.strokeStyle = stroke; } else x.strokeStyle = '#000'; x.lineWidth = bw ? 2 : 3; x.stroke(); x.fillStyle = NAVY; x.font = '900 34px ' + F; x.fillText(title, X + 36, sy + 58); return X; }
    var tv = (plan.tavsiyeler || []).slice(0, 4), X0 = box(0, 'Sana özel tavsiyeler', '#F6F1FF', '#D9CCF5'), yy = sy + 108;
    x.font = '650 27px ' + F; x.fillStyle = INK;
    if (!tv.length) { x.fillStyle = MUT; x.fillText('Programı düzenli uygula; her akşam yarının görevlerine göz at.', X0 + 36, yy); }
    tv.forEach(function (t) { var L = lines(x, strip(t), sw - 100, 2); if (yy + L.length * 34 > sy + bottomH - 20) return; x.fillStyle = bw ? '#000' : '#7A4FD0'; x.beginPath(); x.arc(X0 + 48, yy - 9, 7, 0, 7); x.fill(); x.fillStyle = INK; L.forEach(function (l, i) { x.fillText(l, X0 + 70, yy + i * 34); }); yy += L.length * 34 + 14; });
    var kb = plan.kitaplar || {}, X1 = box(1, 'Kitap önerileri', '#FFF8E6', '#F3D17A'); yy = sy + 104;
    var ok = (kb.okuma || []).slice(0, 3), ks = (kb.kaynak || []).slice(0, 2);
    x.fillStyle = bw ? '#000' : '#B9741F'; x.font = '900 25px ' + F; x.fillText('OKUMA', X1 + 36, yy); yy += 38; x.fillStyle = INK; x.font = '700 26px ' + F;
    (ok.length ? ok : ['Öğretmeninin önerdiği bir kitap']).forEach(function (t) { x.fillText(lines(x, '• ' + strip(t), sw - 80, 1)[0], X1 + 36, yy); yy += 36; });
    yy += 10; x.fillStyle = bw ? '#000' : '#3D7CC9'; x.font = '900 25px ' + F; x.fillText('KAYNAK', X1 + 36, yy); yy += 38; x.fillStyle = INK; x.font = '700 26px ' + F;
    (ks.length ? ks : ['Okulda kullandığın kaynaklar']).forEach(function (t) { if (yy > sy + bottomH - 16) return; x.fillText(lines(x, '• ' + strip(t), sw - 80, 1)[0], X1 + 36, yy); yy += 36; });
    var X2 = box(2, 'İpucu', '#EEF6FF', '#BFD6F2'); x.fillStyle = INK; x.font = '600 27px ' + F;
    lines(x, strip(plan.ipucu || 'Kısa molalarla düzenli çalış; her gün aynı saatte başlamak alışkanlık kazandırır.'), sw - 72, 3).forEach(function (l, i) { x.fillText(l, X2 + 36, sy + 104 + i * 36); });
    var sgy = sy + bottomH - 70, s3 = (sw - 72 - 40) / 3; ['Öğrenci', 'Veli', 'Öğretmen'].forEach(function (t, i) { var sx2 = X2 + 36 + i * (s3 + 20); x.strokeStyle = bw ? '#000' : '#9FB2CF'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx2, sgy); x.lineTo(sx2 + s3, sgy); x.stroke(); x.fillStyle = MUT; x.font = '700 24px ' + F; x.fillText(t, sx2, sgy + 34); });
    x.fillStyle = MUT; x.font = '700 24px ' + F; x.textAlign = 'center'; x.fillText('Soru görevlerinde D: doğru · Y: yanlış · B: boş sayısını yaz.  ' + (meta.teacher ? meta.teacher + ' · ' : '') + 'Sınıf Pusulası', W / 2, H - 34); x.textAlign = 'left';
    return cv;
  }
  function loadPdf() { if (window.jspdf) return Promise.resolve(); return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  async function pdf(items, bw, onStep) {
    await loadPdf(); var doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), pages = [];
    for (var i = 0; i < items.length; i++) { var cv = await canvas(items[i].plan, items[i].meta || {}, bw); if (i) doc.addPage(); doc.addImage(cv.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, 297, 210); pages.push(cv); if (onStep) onStep(i + 1, items.length, cv); }
    return { blob: doc.output('blob'), pages: pages };
  }
  window.SPPlan = { canvas: canvas, pdf: pdf, tpOf: tpOf, dcol: dcol };
})();
