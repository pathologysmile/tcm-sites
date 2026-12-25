/* 中医内科学 · 学习站 — 交互脚本（进度 / 目录 / 搜索 / 字号 / 小节导航） */
(function () {
  var B = window.BOOK || { total: 0, groups: [] };
  var K = { d: 'znk.done', o: 'znk.open', l: 'znk.last' };
  var K2 = { z: 'znk.z', nb: 'znk.nb' };
  function load(k, def) { try { var v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function rx(w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  var done = load(K.d, {}) || {};
  var body = document.body;
  var cur = body.dataset.file || '';
  var curG = body.dataset.group || '';

  /* ---------- 计数 ---------- */
  function total() { return B.total || 0; }
  function cnt() { var n = 0; for (var k in done) if (done[k]) n++; return n; }
  function grpCount(g) { var t = 0, d = 0; g.items.forEach(function (i) { if (i.id) { t++; if (done[i.id]) d++; } }); return [d, t]; }

  function paintBars() {
    var n = cnt(), t = total() || 1, pct = Math.round(n / t * 100);
    document.querySelectorAll('.pbar > i').forEach(function (el) { el.style.width = pct + '%'; });
    document.querySelectorAll('[data-cnt]').forEach(function (el) { el.textContent = n; });
    document.querySelectorAll('[data-pct]').forEach(function (el) { el.textContent = pct + '%'; });
  }

  /* ---------- 侧栏目录 ---------- */
  var toc = document.getElementById('toc');
  function renderToc() {
    if (!toc) return;
    var st = load(K.o, null);
    var h = '';
    B.groups.forEach(function (g) {
      var c = grpCount(g);
      var isCur = g.k === curG;
      var open = isCur || ((st === null) ? false : !!st[g.k]);
      h += '<div class="grp' + (open ? '' : ' closed') + '" data-k="' + g.k + '">';
      h += '<button class="ghead" type="button"><span class="tri"></span><span class="gt">' + esc(g.name) +
           '</span><span class="gn">' + (c[1] ? c[0] + '/' + c[1] : '') + '</span></button><ul class="glist">';
      g.items.forEach(function (it) {
        var cls = [];
        if (it.f === cur) cls.push('on');
        if (it.id && done[it.id]) cls.push('done');
        h += '<li><a class="' + cls.join(' ') + '" href="' + it.f + '" data-f="' + it.f + '"' +
             (it.id ? ' data-id="' + it.id + '"' : '') + '>' +
             '<span class="ck">' + (it.id ? (done[it.id] ? '✓' : '○') : '') + '</span><span>' + esc(it.t) + '</span></a></li>';
      });
      h += '</ul></div>';
    });
    toc.innerHTML = h;
    var keep = toc.scrollTop;
    toc.querySelectorAll('.ghead').forEach(function (b) {
      b.addEventListener('click', function () {
        var grp = b.parentNode;
        var closed = grp.classList.toggle('closed');
        var s2 = load(K.o, {}) || {};
        s2[grp.dataset.k] = !closed;
        save(K.o, s2);
      });
    });
    var on = toc.querySelector('a.on');
    if (on) {
      var r = on.getBoundingClientRect(), tr = toc.getBoundingClientRect();
      if (r.top < tr.top + 8 || r.bottom > tr.bottom - 8) on.scrollIntoView({ block: 'center' });
    } else { toc.scrollTop = keep; }
    toc.querySelectorAll('a[data-id] .ck').forEach(function (ck) {
      ck.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var id = ck.parentNode.dataset.id;
        if (!id) return;
        if (done[id]) delete done[id]; else done[id] = 1;
        save(K.d, done);
        paintBars(); paintGate();
        var mk2 = document.querySelector('.mark');
        if (mk2 && mk2.dataset.id === id) {
          var on2 = !!done[id];
          mk2.classList.toggle('on', on2);
          mk2.querySelector('.box').textContent = on2 ? '✓' : '';
          var lb = mk2.querySelector('.lb');
          if (lb) lb.textContent = on2 ? '已学 · 点击取消' : '标记本节已学';
        }
        renderToc();
      });
    });
  }

  /* ---------- 编门页勾选同步 ---------- */
  function paintGate() {
    document.querySelectorAll('.gate-list a[data-id]').forEach(function (a) {
      var on = !!done[a.dataset.id];
      a.classList.toggle('done', on);
      var ck = a.querySelector('.ck'); if (ck) ck.textContent = on ? '✓' : '○';
    });
  }

  /* ---------- 标记已学 ---------- */
  var mk = document.querySelector('.mark');
  if (mk) {
    var id = mk.dataset.id;
    var label = mk.querySelector('.lb');
    var paintMark = function () {
      var on = !!done[id];
      mk.classList.toggle('on', on);
      mk.querySelector('.box').textContent = on ? '✓' : '';
      if (label) label.textContent = on ? '已学 · 点击取消' : '标记本节已学';
    };
    paintMark();
    mk.addEventListener('click', function () {
      if (done[id]) delete done[id]; else done[id] = 1;
      save(K.d, done);
      paintMark(); paintBars(); renderToc(); paintGate();
    });
  }

  /* ---------- 页内小节胶囊 ---------- */
  var art = document.querySelector('.doc');
  if (art) {
    var hs0 = art.querySelectorAll('h3[id]');
    if (hs0.length >= 3) {
      var ul = document.createElement('ul');
      ul.className = 'pills';
      hs0.forEach(function (h3) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = '#' + h3.id;
        a.textContent = h3.textContent.replace(/^[一二三四五六七八九十百]+、\s*/, '');
        li.appendChild(a); ul.appendChild(li);
      });
      hs0[0].parentNode.insertBefore(ul, hs0[0]);
    }
  }

  /* ---------- 封面 ---------- */
  if (body.dataset.page === 'cover') {
    function paintCards() {
      document.querySelectorAll('.cv-card').forEach(function (card) {
        var g = B.groups.filter(function (x) { return x.k === card.dataset.k; })[0];
        if (!g) return;
        var c = grpCount(g), bar = card.querySelector('.gbar > i'), tx = card.querySelector('[data-gtx]');
        if (bar) bar.style.width = (c[1] ? Math.round(c[0] / c[1] * 100) : 0) + '%';
        if (tx) tx.textContent = c[1] ? c[0] + ' / ' + c[1] + ' 节' : '总览';
      });
      document.querySelectorAll('.cv-grp div[data-k]').forEach(function (row) {
        var g = B.groups.filter(function (x) { return x.k === row.dataset.k; })[0];
        if (!g) return;
        var c = grpCount(g);
        row.querySelector('i').style.width = (c[1] ? Math.round(c[0] / c[1] * 100) : 0) + '%';
        var n = row.querySelector('[data-gn]');
        if (n) n.textContent = c[0] + '/' + c[1];
      });
    }
    paintCards();
    var last = load(K.l, null), cont = document.getElementById('cont');
    if (cont) {
      if (last && last.f) {
        var it = null;
        B.groups.forEach(function (g) { g.items.forEach(function (x) { if (x.f === last.f) it = x; }); });
        if (it) { cont.href = it.f; cont.textContent = '继续上次：' + it.t; }
        else { cont.textContent = '从头读第一节'; }
      } else { cont.textContent = '从头读第一节'; }
    }
    var rst = document.getElementById('reset');
    if (rst) rst.addEventListener('click', function () {
      if (rst.dataset.arm !== '1') {
        rst.dataset.arm = '1';
        rst.textContent = '再点一次清空 ' + cnt() + ' 节';
        setTimeout(function () {
          if (rst.dataset.arm === '1') { rst.dataset.arm = ''; rst.textContent = '清空进度'; }
        }, 3000);
        return;
      }
      rst.dataset.arm = '';
      rst.textContent = '清空进度';
      done = {}; save(K.d, done); paintBars(); paintCards();
    });
  }

  /* ---------- 记住位置 ---------- */
  if (cur) save(K.l, { f: cur, t: (document.querySelector('.doc h1') || {}).textContent || '' });

  /* ---------- 键盘翻页 ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    var k = e.key;
    if (k === 'ArrowLeft') { var p = document.querySelector('.pager a.pv'); if (p) location.href = p.href; }
    if (k === 'ArrowRight') { var n = document.querySelector('.pager a.nx'); if (n) location.href = n.href; }
    if (k === 'Escape') {
      var sbx = document.getElementById('sbox');
      if (sbx && sbx.classList.contains('on')) { sbx.classList.remove('on'); return; }
      var nvx = document.getElementById('secNav');
      if (nvx && nvx.classList.contains('on')) { nvx.classList.remove('on'); document.body.classList.remove('secOn'); return; }
      location.href = 'index.html';
    }
  });

  var tp = document.getElementById('top');
  if (tp) tp.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  paintBars();
  renderToc();
  paintGate();

  /* ================= 增强 ================= */
  /* 阅读进度 */
  var rpi = document.getElementById('rpi');
  if (rpi) {
    var rp = function () {
      var d = document.documentElement, h = d.scrollHeight - d.clientHeight, y = window.pageYOffset || d.scrollTop;
      rpi.style.width = (h > 4 ? Math.min(100, y / h * 100) : 0) + '%';
    };
    addEventListener('scroll', rp, { passive: true }); rp();
  }

  /* 字号 */
  var z = load(K2.z, 2), seg = document.getElementById('fsSeg');
  function paintZ() {
    document.body.classList.remove('z1', 'z3');
    if (z === 1) document.body.classList.add('z1');
    if (z === 3) document.body.classList.add('z3');
    if (seg) [].forEach.call(seg.querySelectorAll('button'), function (b) { b.classList.toggle('on', +b.dataset.fs === z); });
  }
  if (seg) [].forEach.call(seg.querySelectorAll('button'), function (b) {
    b.addEventListener('click', function () { z = +b.dataset.fs; save(K2.z, z); paintZ(); });
  });
  paintZ();

  /* 侧栏收起 / 窄屏抽屉 */
  var nar = load(K2.nb, false);
  function paintNb() { document.body.classList.toggle('narrow', !!nar); }
  paintNb();
  var hb = document.getElementById('sbHide'), sb = document.getElementById('sbShow'), msk = document.getElementById('mask');
  if (hb) hb.addEventListener('click', function () { nar = true; save(K2.nb, true); paintNb(); });
  if (sb) sb.addEventListener('click', function () {
    if (window.innerWidth <= 900) { document.body.classList.toggle('sideOn'); return; }
    nar = !nar; save(K2.nb, nar); paintNb();
  });
  if (msk) msk.addEventListener('click', function () { document.body.classList.remove('sideOn'); });

  /* 节内目录 */
  var secs = [].slice.call(document.querySelectorAll('.doc h3[id]'));
  var secBtn = document.getElementById('secBtn'), secList = document.getElementById('secList');
  var secNavEl = document.getElementById('secNav');
  function setSec(on) {
    if (!secNavEl) return;
    secNavEl.classList.toggle('on', !!on);
    document.body.classList.toggle('secOn', !!on);
  }
  if (secBtn && secList && secs.length >= 2) {
    secBtn.style.display = '';
    secBtn.textContent = '本节目录 ' + secs.length;
    secList.innerHTML = secs.map(function (h, i) {
      return '<a href="#' + h.id + '">' + (i + 1) + '. ' +
             esc(h.textContent.replace(/^[一二三四五六七八九十百]+、\s*/, '')) + '</a>';
    }).join('');
    secBtn.addEventListener('click', function () { setSec(!secNavEl.classList.contains('on')); });
    secList.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a') : null;
      if (!a) return;
      setTimeout(function () { setSec(false); }, 0);
    });
    var sy = function () {
      var on = -1;
      secs.forEach(function (h, i) { if (h.getBoundingClientRect().top < 150) on = i; });
      [].forEach.call(secList.querySelectorAll('a'), function (a, i) { a.classList.toggle('on', i === on); });
    };
    addEventListener('scroll', sy, { passive: true }); sy();
  } else if (secBtn) { secBtn.style.display = 'none'; }

  /* 搜索 */
  var sbox = document.getElementById('sbox'), sInput = document.getElementById('sInput'),
      sL = document.getElementById('sList'), sBtn = document.getElementById('sBtn'), sTip = document.getElementById('sTip');
  var IDX = null, curI = -1, RES = [], LOADING = false, PEND = [];
  function loadIdx(cb) {
    if (window.ZNK_SEARCH && window.ZNK_SEARCH.length) { IDX = window.ZNK_SEARCH; return cb(); }
    if (LOADING) { PEND.push(cb); return; }
    LOADING = true; PEND = [cb];
    var s = document.createElement('script');
    s.src = 'assets/search.js';
    function done2(ok) {
      IDX = ok ? (window.ZNK_SEARCH || []) : [];
      LOADING = false;
      var q = PEND.slice(); PEND = [];
      q.forEach(function (f) { try { f(); } catch (e) {} });
    }
    s.onload = function () { done2(true); };
    s.onerror = function () { done2(false); };
    document.head.appendChild(s);
  }
  var PH = '输入关键词：病证、治法、方名、鉴别、学时、权重……';
  function openS() {
    if (!sbox) return;
    sbox.classList.add('on');
    if (sInput) { sInput.value = ''; sInput.focus(); }
    sL.innerHTML = '<div class="empty">' + PH + '</div>';
    if (sTip) sTip.textContent = '全书 ' + (total() + 2) + ' 节全文检索 · Ctrl K 打开 · Esc 关闭';
    RES = []; curI = -1;
    loadIdx(function () { if (sInput && sInput.value.trim()) doSearch(); });
  }
  function closeS() { if (sbox) sbox.classList.remove('on'); }
  if (sBtn) sBtn.addEventListener('click', openS);
  if (sbox) sbox.addEventListener('click', function (e) { if (e.target === sbox) closeS(); });

  function hl(t, ws) {
    var o = esc(t);
    ws.forEach(function (w) { if (w) o = o.replace(new RegExp(rx(w), 'gi'), function (m) { return '<em>' + m + '</em>'; }); });
    return o;
  }
  function doSearch() {
    if (!IDX || !sInput) return;
    var q = sInput.value.trim();
    if (!q) { sL.innerHTML = '<div class="empty">' + PH + '</div>'; RES = []; return; }
    var ws = q.toLowerCase().split(/\s+/).filter(Boolean);
    RES = [];
    IDX.forEach(function (p) {
      var t = (p.t || '').toLowerCase(), x = (p.x || '').toLowerCase(), score = 0, pos = -1;
      var kk = (p.k || '').toLowerCase();
      var ok = ws.every(function (w) {
        var a = t.indexOf(w), b = x.indexOf(w);
        if (a < 0 && b < 0) return false;
        if (a >= 0) score += 14;
        if (kk.indexOf(w) >= 0) score += 30;
        if (b >= 0) {
          var c = 0, at = 0;
          while ((at = x.indexOf(w, at)) >= 0) { c++; at += w.length; if (c > 30) break; }
          score += Math.min(c, 30) * 1.5;
          if (pos < 0) pos = b;
        }
        return true;
      });
      if (ok) RES.push({ p: p, s: score, pos: pos });
    });
    RES.sort(function (a, b) { return b.s - a.s; });
    RES = RES.slice(0, 40);
    curI = RES.length ? 0 : -1;
    if (!RES.length) {
      sL.innerHTML = '<div class="empty">没有命中。换个词试试：「哮病」「胸痹」「阳水」「痹证与痿证」</div>';
      if (sTip) sTip.textContent = '无结果';
      return;
    }
    sL.innerHTML = RES.map(function (r, i) {
      var p = r.p, frag;
      if (r.pos >= 0) {
        var st = Math.max(0, r.pos - 26);
        frag = (st > 0 ? '…' : '') + p.x.substr(st, 88) + (p.x.length > st + 88 ? '…' : '');
      } else { frag = (p.x || '').substr(0, 80) + '…'; }
      return '<a class="sres' + (i === 0 ? ' on' : '') + '" href="' + p.f + '" data-k="' + esc(q) + '">' +
        '<div class="h"><span class="g">' + esc(p.g || '') + '</span>' + hl(p.t, ws) + '</div>' +
        '<div class="m">' + hl(frag, ws) + '</div></a>';
    }).join('');
    if (sTip) sTip.textContent = '命中 ' + RES.length + ' 节（最多 40 条）· ↑↓ 选择 · Enter 打开';
  }
  if (sInput) {
    sInput.addEventListener('input', function () {
      if (!IDX || !IDX.length) { loadIdx(function () { doSearch(); }); } else { doSearch(); }
    });
    sInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!RES.length) return;
        curI = (curI + (e.key === 'ArrowDown' ? 1 : RES.length - 1)) % RES.length;
        [].forEach.call(sL.querySelectorAll('.sres'), function (a, i) {
          a.classList.toggle('on', i === curI);
          if (i === curI) a.scrollIntoView({ block: 'nearest' });
        });
        return;
      }
      if (e.key === 'Enter') {
        var a = sL.querySelector('.sres.on') || sL.querySelector('.sres');
        if (a) { try { sessionStorage.setItem('znk.hl', a.dataset.k || ''); } catch (x) {} location.href = a.getAttribute('href'); }
      }
      if (e.key === 'Escape') closeS();
    });
  }
  if (sL) sL.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('.sres') : null;
    if (a) { try { sessionStorage.setItem('znk.hl', a.dataset.k || ''); } catch (x) {} }
  });

  /* 命中高亮 */
  var HL = '';
  try { HL = sessionStorage.getItem('znk.hl') || ''; if (HL) sessionStorage.removeItem('znk.hl'); } catch (x) {}
  if (HL) {
    var ws2 = HL.split(/\s+/).filter(Boolean), root = document.querySelector('.doc');
    if (root && ws2.length) {
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          if (!n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          var pn = n.parentNode;
          if (!pn) return NodeFilter.FILTER_REJECT;
          var tg = pn.nodeName;
          if (tg === 'SCRIPT' || tg === 'STYLE' || tg === 'MARK') return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      var nodes = [], nn;
      while ((nn = walker.nextNode())) nodes.push(nn);
      var first = null;
      nodes.forEach(function (tn) {
        var v = tn.nodeValue, hit = false, h = v;
        ws2.forEach(function (w) {
          if (!w) return;
          var re = new RegExp(rx(w), 'gi');
          if (re.test(h)) { hit = true; h = h.replace(re, function (m) { return '\u0001' + m + '\u0002'; }); }
        });
        if (!hit) return;
        var sp = document.createElement('span');
        sp.innerHTML = esc(h).replace(/\u0001/g, '<mark class="hl">').replace(/\u0002/g, '</mark>');
        tn.parentNode.replaceChild(sp, tn);
        if (!first) first = sp.querySelector('mark');
      });
      if (first) setTimeout(function () { first.scrollIntoView({ block: 'center' }); }, 80);
    }
  }

  /* 快捷键 */
  document.addEventListener('keydown', function (e) {
    var tg = e.target.tagName;
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); openS(); return; }
    if (tg === 'INPUT' || tg === 'TEXTAREA') return;
    if (e.key === '/') { e.preventDefault(); openS(); return; }
    if (e.key === '\\') { var sbk = document.getElementById('secBtn'); if (sbk && getComputedStyle(sbk).display !== 'none') sbk.click(); return; }
  });

  /* 吸顶小节名 + 浮动翻页条 */
  var h3s = [].slice.call(document.querySelectorAll('.doc h3[id]'));
  var fb = document.getElementById('floatbar');
  var sjU = document.getElementById('sjUp'), sjD = document.getElementById('sjDown'),
      sjN = document.getElementById('sjNum'), toTop = document.getElementById('toTop'),
      chead = document.getElementById('curSec');
  function secIndex() {
    var on = -1;
    h3s.forEach(function (h, i) { if (h.getBoundingClientRect().top < 130) on = i; });
    return on;
  }
  function goSec(i) {
    if (!h3s.length) return;
    i = Math.max(0, Math.min(h3s.length - 1, i));
    h3s[i].scrollIntoView({ block: 'start' });
    setTimeout(paintFloat, 420);
  }
  function paintFloat() {
    var sc = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    document.body.classList.toggle('scrolled', sc > 480);
    var i = h3s.length ? secIndex() : -1;
    if (chead) chead.textContent = i >= 0 ? h3s[i].textContent.replace(/^[一二三四五六七八九十百]+、\s*/, '') : '';
    if (sjN) sjN.textContent = i < 0 ? '§' : (i + 1) + '/' + h3s.length;
    if (sjU) sjU.disabled = i <= 0;
    if (sjD) sjD.disabled = i < 0 || i >= h3s.length - 1;
    if (fb && h3s.length < 2) { if (sjN) sjN.style.display = 'none'; if (sjU) sjU.style.display = 'none'; if (sjD) sjD.style.display = 'none'; }
  }
  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  if (chead) {
    chead.style.cursor = 'pointer';
    chead.title = '点击打开本节目录';
    chead.addEventListener('click', function () {
      var b = document.getElementById('secBtn');
      if (b && getComputedStyle(b).display !== 'none') b.click();
    });
  }
  if (sjU) sjU.addEventListener('click', function () { goSec(secIndex() - 1); });
  if (sjD) sjD.addEventListener('click', function () { goSec(secIndex() + 1); });
  addEventListener('scroll', paintFloat, { passive: true });
  paintFloat();
})();
