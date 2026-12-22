/* 상담 칸 (2026-12-21 사장님 "상담사 한 명 한 명을 전면에") — index.html 홈·상담 탭, consult.html 이 같이 쓴다.
   <div data-ask="all"></div>  AI 상담사 여섯 명 카드 + AI 채팅 · 사람 상담사
   <div data-ask="ai"></div>   얼굴 줄만 짧게(consult.html 은 아래에 사람 상담사 목록이 따로 있다)
   소개 글·공개 스위치는 aicall-config.js(CAST·AICALL). open 이 true 이거나 주소에 ?k=열쇠 가 있을 때만 AI 통화가 나온다. */
(function () {
  var C = window.AICALL || {}, KEY = new URLSearchParams(location.search).get('k') || '';
  var JA = false; try { JA = localStorage.getItem('pico_lang') === 'ja'; } catch (e) {}
  var MEMOX = 'https://kkdmb7-blip.github.io/memox/', IMG = '/img/cast/';
  var CAST = (window.CAST || []).filter(function (c) { return c.id !== 'eunchae' || C.eunchae || KEY; });
  var CALL = (C.open || KEY) && !JA && CAST.length;
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  // 생년월일이 이미 있으면 바로 통화 화면, 없으면 물어보는 화면부터
  function callUrl(p) {
    var has = false; try { var f = JSON.parse(localStorage.getItem('pico_profile') || 'null'); has = !!(f && f.year); } catch (e) {}
    var q = []; if (KEY) q.push('k=' + encodeURIComponent(KEY)); if (p) q.push('p=' + p);
    return (has ? 'ai-call.html' : 'talk.html') + (q.length ? '?' + q.join('&') : '');
  }
  function row(cls, href, t, d, b, ev) {
    return '<a class="ask-row ' + cls + '" href="' + href + '" data-event="' + ev + '"><span class="ask-tx"><b>' + t + '</b><small>' + d + '</small></span><span class="ask-btn">' + b + '</span></a>';
  }
  function faces(jump) {
    return '<div class="cast-faces">' + CAST.map(function (c) {
      return '<a href="' + (jump ? '#' : callUrl(c.id)) + '"' + (jump ? ' data-jump="' + c.id + '"' : ' data-event="ask_call_' + c.id + '"') + '><img src="' + IMG + c.id + '_f.webp" width="56" height="56" alt=""><span>' + c.short + '</span></a>'; }).join('') + '</div>';
  }
  function card(c, i) {
    return '<article class="cast-card" data-cast="' + c.id + '"><img class="cast-pic" src="' + IMG + c.id + '.webp" width="720" height="900" alt="' + c.name + ' 캐릭터 그림"' + (i > 1 ? ' loading="lazy"' : '') + '>' +
      '<div class="cast-tx"><div class="cast-kind">' + c.kind + (c.field ? ' · ' + c.field : '') + '</div><h3>' + c.name + '</h3><p class="cast-line">“' + c.line + '”</p><p class="cast-who">' + c.who + '</p><p class="cast-when">' + c.when + '</p>' +
      '<div class="cast-btns"><a class="cast-call" href="' + callUrl(c.id) + '" data-event="ask_call_' + c.id + '">전화 걸기</a><button type="button" class="cast-hear" data-hear="' + c.id + '" data-event="ask_hear_' + c.id + '" aria-label="' + c.name + ' 목소리 들어 보기">들어 보기</button></div></div></article>';
  }
  function draw(el) {
    var h = '', all = el.getAttribute('data-ask') !== 'ai';
    if (CALL) h += all ? '<p class="cast-sub">AI 상담사 여섯 명이 분야별로 받아요. 첫 3분 무료</p>'.replace('여섯', ['', '한', '두', '세', '네', '다섯', '여섯'][CAST.length]) + faces(true) + '<div class="cast-list">' + CAST.map(card).join('') + '</div>'
      : '<div class="ask-card cast-mini"><b>AI 상담사와 통화</b><small>지금 바로 받아요 · 첫 3분 무료</small>' + faces(false) + '</div>';
    // 12-22: 홈(all)에선 AI 채팅(다른 앱·로그인 따로)을 빼고 사람 상담사만. 상담 화면(ai)에만 둔다
    h += '<div class="ask-card">' + (all ? '' : row('ask-chat', MEMOX, JA ? 'AI チャット相談' : 'AI 채팅 상담', JA ? '気になることを文字で' : '말하기 어려울 땐 글로', JA ? '始める' : '글로 묻기', 'ask_chat'));
    if (all) h += row('ask-human', 'consult.html' + (KEY ? '?k=' + encodeURIComponent(KEY) : ''),
      JA ? '専門相談師' : '윤은채 상담사', JA ? '四柱・タロット 1:1 チャット' : '사람과 1:1 채팅 · 쓴 만큼만', JA ? '見る' : '보러 가기', 'ask_human');
    el.innerHTML = h + '</div>';
  }
  var css = document.createElement('style');
  css.textContent = '[data-ask]{font-family:"Pretendard Variable",Pretendard,-apple-system,sans-serif}[data-ask] a{text-decoration:none!important}[data-ask] p{margin:0}' +
    '.ask-card{background:#1a1e2b;border:1px solid rgba(201,164,92,.22);border-radius:16px;padding:2px 16px}' +
    '.ask-row{display:flex;align-items:center;gap:12px;padding:15px 0;border-top:1px solid rgba(201,164,92,.16)}.ask-row:first-child{border-top:0}' +
    '.ask-tx{flex:1;min-width:0}.ask-tx b{display:block;font-size:16px;line-height:1.4;color:#ece4d2;font-weight:700}.ask-tx small{display:block;font-size:13px;line-height:1.5;color:#a59d8c;margin-top:2px}' +
    '.ask-btn{flex:none;white-space:nowrap;font-size:14px;font-weight:700;color:#e9d9b0;padding:8px 13px;border-radius:10px;border:1px solid rgba(201,164,92,.4);background:rgba(201,164,92,.08)}' +
    '.ask-on{color:#8fc48a!important}' +
    '.cast-sub{font-size:14px;line-height:1.6;color:#a59d8c;padding:0 4px 16px}' +
    /* 얼굴 줄 = 아래 카드 넘김의 목차. 지금 보는 상담사는 금테 */
    '.cast-faces{display:flex;gap:2px;justify-content:space-between;padding:0 0 16px}.cast-faces a{flex:1 1 0;min-width:0;text-align:center;-webkit-tap-highlight-color:transparent}' +
    '.cast-faces img{width:100%;max-width:56px;height:auto;aspect-ratio:1;border-radius:50%;border:1.5px solid rgba(201,164,92,.28);padding:2px;background-clip:content-box;display:block;margin:0 auto 6px;transition:border-color .2s,opacity .2s}' +
    '.cast-faces span{display:block;font-size:12px;line-height:1.3;color:#a59d8c;white-space:nowrap;letter-spacing:-.04em;transition:color .2s}' +
    '.cast-faces a.on img{border-color:#c9a45c}.cast-faces a.on span{color:#e9d9b0;font-weight:700}' +
    '.cast-mini{padding:15px 14px 0;margin-bottom:12px}.cast-mini b{display:block;font-size:17px;color:#ece4d2}.cast-mini small{display:block;font-size:13px;color:#a59d8c;margin:2px 0 13px}' +
    '.cast-mini .cast-faces img{border-color:rgba(201,164,92,.55)}.cast-mini .cast-faces span{color:#cfc6b2}' +
    /* 카드: 옆으로 넘기는 세로 카드(12-21 디자인 다듬기 — 좁은 가로 카드는 글이 빽빽했다) */
    '.cast-list{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:min(80%,300px);gap:12px;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;scroll-padding:0 16px;margin:0 -16px 18px;padding:0 16px 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch}' +
    '.cast-list::-webkit-scrollbar{display:none}' +
    '.cast-card{position:relative;display:flex;flex-direction:column;overflow:hidden;background:#1a1e2b;border:1px solid rgba(201,164,92,.24);border-radius:20px;scroll-snap-align:start;scroll-margin-top:72px}' +
    '.cast-pic{width:100%;height:auto;aspect-ratio:1;object-fit:cover;object-position:50% 16%;display:block;border-bottom:1px solid rgba(201,164,92,.16)}' +
    '.cast-tx{flex:1;min-width:0;padding:16px 16px 16px;display:flex;flex-direction:column}' +
    '.cast-kind{position:absolute;left:12px;top:12px;font-size:12px;font-weight:600;line-height:1;color:#e9d9b0;padding:6px 10px;border-radius:999px;background:rgba(18,21,31,.78);border:1px solid rgba(201,164,92,.35);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}' +
    '.cast-card h3{margin:0;font-family:"PicoSerif","Noto Serif KR",serif;font-size:21px;line-height:1.3;font-weight:700;color:#ece4d2;letter-spacing:-.03em;word-break:keep-all}' +
    '.cast-line{font-size:15px;line-height:1.5;color:#e9d9b0;margin-top:6px!important;word-break:keep-all}' +
    '.cast-who{font-size:14px;line-height:1.65;color:#b2a994;margin-top:10px!important;word-break:keep-all}' +
    '.cast-when{font-size:13px;line-height:1.5;color:#cfc6b2;margin-top:12px!important;padding-top:11px;border-top:1px solid rgba(201,164,92,.14);word-break:keep-all}.cast-when:before{content:"이럴 때 · ";color:#8a8270}' +
    '.cast-btns{display:flex;gap:8px;margin-top:auto;padding-top:14px}' +
    '.cast-btns>*{white-space:nowrap;font:700 15px/1 "Pretendard Variable",Pretendard,sans-serif;height:46px;padding:0 14px;border-radius:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}' +
    '.cast-call{flex:1;color:#f1e4c0!important;border:1px solid rgba(201,164,92,.7);background:rgba(201,164,92,.18)}' +
    '.cast-hear{color:#cfc6b2;border:1px solid rgba(201,164,92,.28);background:none;font-weight:600!important}.cast-hear.on{color:#e9d9b0;border-color:rgba(201,164,92,.7);background:rgba(201,164,92,.08)}' +
    '@media(min-width:560px){.cast-list{grid-auto-columns:280px}}' +
    '@media(max-width:345px){.cast-faces span{font-size:11px}.cast-tx{padding:14px 13px}.cast-btns>*{font-size:14px;padding:0 11px}.cast-card h3{font-size:19px}.cast-who{font-size:13.5px}}';
  document.head.appendChild(css);

  // 목소리 듣기 — 한 번에 한 명만. 다시 누르면 멈춘다
  var au = null, cur = null;
  function stop() { if (au) au.pause(); if (cur) { cur.textContent = '들어 보기'; cur.classList.remove('on'); cur = null; } }
  document.addEventListener('click', function (e) {
    var j = e.target.closest && e.target.closest('[data-jump]'), b = e.target.closest && e.target.closest('[data-hear]');
    if (j) {   // 얼굴 → 그 상담사 카드로 옆으로 넘김(세로로는 카드 줄이 보이게만)
      e.preventDefault(); var t = j.closest('[data-ask]').querySelector('[data-cast="' + j.getAttribute('data-jump') + '"]');
      if (t) { var L = t.parentNode; L.scrollTo({ left: t.offsetLeft - parseFloat(getComputedStyle(L).paddingLeft), behavior: 'smooth' });
        var r = L.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight) window.scrollBy({ top: r.top - 72, behavior: 'smooth' }); }
      return; }
    if (!b) return;
    if (cur === b) { stop(); return; }
    stop(); cur = b; b.textContent = '멈추기'; b.classList.add('on');
    au = au || new Audio(); au.onended = stop; au.onerror = stop; au.src = IMG + b.getAttribute('data-hear') + '.mp3';
    var p = au.play(); if (p && p.catch) p.catch(function (x) { if (x && x.name !== 'AbortError') stop(); });
  });

  // 스크립트 바로 위의 칸은 곧바로 그리고(화면이 밀리지 않게), 아래쪽 칸은 문서가 다 읽힌 뒤 그린다
  function drawAll() { Array.prototype.forEach.call(document.querySelectorAll('[data-ask]:empty'), function (el) { draw(el); watch(el); }); }
  function watch(el) {
    var L = el.querySelector('.cast-list'), F = el.querySelectorAll('.cast-faces a'); if (!L || !F.length) return;
    function mark() {
      var cs = L.children, x = L.scrollLeft, best = 0, d = 1e9;
      for (var i = 0; i < cs.length; i++) { var k = Math.abs(cs[i].offsetLeft - parseFloat(getComputedStyle(L).paddingLeft) - x); if (k < d) { d = k; best = i; } }
      if (x + L.clientWidth >= L.scrollWidth - 4) best = cs.length - 1;
      for (var n = 0; n < F.length; n++) F[n].classList.toggle('on', n === best);
    }
    var tm; L.addEventListener('scroll', function () { clearTimeout(tm); tm = setTimeout(mark, 60); }, { passive: true }); mark();
  }
  drawAll();
  function status() {
  drawAll();
  // 사람 상담사가 지금 받을 수 있는지 — 받을 수 있으면 채팅 줄 위로 올린다. 못 불러오면 위 글 그대로 둔다
  if (JA || !document.querySelector('.ask-human')) return;
  fetch('https://fortuna.kkdmb7.workers.dev/consult/counselors').then(function (r) { return r.json(); }).then(function (j) {
    var cs = (j && j.counselors) || []; if (!cs.length) return;
    var on = cs.filter(function (c) { return c.status === 'online'; })[0], c = on || cs.filter(function (x) { return x.badge; })[0] || cs[0];
    Array.prototype.forEach.call(document.querySelectorAll('.ask-human'), function (a) {
      a.querySelector('b').textContent = c.name + ' 상담사';
      a.querySelector('small').innerHTML = on ? '<span class="ask-on">지금 상담 가능</span> · 1:1 채팅' : (c.status === 'busy' ? '상담 중' : '쉬는 중') + (c.hours ? ' · ' + esc(c.hours) : '');
      if (on) { a.querySelector('.ask-btn').textContent = '상담하기'; a.parentNode.insertBefore(a, a.parentNode.firstChild); a.style.borderTop = '0'; if (a.nextSibling) a.nextSibling.style.borderTop = '1px solid rgba(201,164,92,.16)'; }
    });
  }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', status); else status();
})();
