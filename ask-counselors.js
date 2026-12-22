/* 상담 칸 (2026-12-21 사장님 "상담사 한 명 한 명을 전면에") — index.html 홈·상담 탭, consult.html 이 같이 쓴다.
   <div data-ask="all"></div>  AI 상담사 여섯 명을 그림 카드로 세로로 쌓는다(이름을 누르면 소개가 펼쳐진다) + 사람 상담사. 12-22 옆으로 넘기던 카드를 없앰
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
  function faces() {
    return '<div class="cast-faces">' + CAST.map(function (c) {
      return '<a href="' + callUrl(c.id) + '" data-event="ask_call_' + c.id + '"><img src="' + IMG + c.id + '_f.webp" width="56" height="56" alt=""><span>' + c.short + '</span></a>'; }).join('') + '</div>';
  }
  function item(c, i) {
    return '<li class="cast-row" data-cast="' + c.id + '"><img class="cast-pic" src="' + IMG + c.id + '.webp" width="720" height="900" alt="' + c.name + ' 캐릭터 그림"' + (i > 2 ? ' loading="lazy"' : '') + '>' +
      '<div class="cast-tx"><button type="button" class="cast-open" aria-expanded="false" aria-controls="cast-' + c.id + '"><em>' + c.kind + (c.field ? ' · ' + c.field : '') + '</em><b>' + c.name + '</b></button>' +
      '<p class="cast-line">“' + c.line + '”</p><p class="cast-when">' + c.when + '</p><p class="cast-who" id="cast-' + c.id + '" hidden>' + c.who + '</p>' +
      '<div class="cast-btns"><a class="cast-call" href="' + callUrl(c.id) + '" data-event="ask_call_' + c.id + '" aria-label="' + c.name + ' 전화 걸기">전화 걸기</a><button type="button" class="cast-hear" data-hear="' + c.id + '" data-event="ask_hear_' + c.id + '" aria-label="' + c.name + ' 목소리 들어 보기">들어 보기</button></div></div></li>';
  }
  // 처음 온 손님이 가볍게 시작하는 자리(홈 제목 위 [data-me]). 이미 해 본 손님에게는 내 결과를 보여준다
  function meRow() {
    var r = null; try { r = JSON.parse(localStorage.getItem('pico_me') || 'null'); } catch (e) {}
    var crew = row('ask-crew', 'crew.html', '우리 중에 누구?', '친구를 찍으면 사주가 답해요', '친구 모으기', 'ask_crew');   // 12-22 친구를 불러야 완성되는 놀이
    return (r && r.n ? row('ask-me', 'me.html', '나는 ' + esc(r.n) + ' 같은 사람', '내 사주가 나를 ' + (+r.of) + '개 중 ' + (+r.ok) + '개 맞혔어요', '다시 하기', 'ask_me')
      : row('ask-me', 'me.html', '이 중에 내 얘기는?', '내 사주가 나를 몇 개나 맞힐까', '골라 보기', 'ask_me')) + crew;
  }
  function draw(el) {
    var h = '', all = el.getAttribute('data-ask') !== 'ai';
    if (CALL) h += all ? '<p class="cast-sub">AI 상담사 여섯 명이 분야별로 받아요. 첫 3분 무료</p>'.replace('여섯', ['', '한', '두', '세', '네', '다섯', '여섯'][CAST.length]) + '<ul class="cast-list">' + CAST.map(item).join('') + '</ul>'
      : '<div class="ask-card cast-mini"><b>AI 상담사와 통화</b><small>지금 바로 받아요 · 첫 3분 무료</small>' + faces() + '</div>';
    // 12-22: 홈(all)에선 AI 채팅(다른 앱·로그인 따로)을 빼고 사람 상담사만. 상담 화면(ai)에만 둔다
    h += '<div class="ask-card">' + (all ? '' : row('ask-chat', MEMOX, JA ? 'AI チャット相談' : 'AI 채팅 상담', JA ? '気になることを文字で' : '말하기 어려울 땐 글로', JA ? '始める' : '글로 묻기', 'ask_chat'));
    if (all) h += row('ask-human', 'consult.html' + (KEY ? '?k=' + encodeURIComponent(KEY) : ''),
      JA ? '専門相談師' : '윤은채 상담사', JA ? '四柱・タロット 1:1 チャット' : '사람과 1:1 채팅 · 쓴 만큼만', JA ? '見る' : '보러 가기', 'ask_human');
    h += '</div>';
    el.innerHTML = h;
  }
  var css = document.createElement('style');
  css.textContent = '[data-ask],[data-me]{font-family:"Pretendard Variable",Pretendard,-apple-system,sans-serif}[data-me] a,[data-ask] a{text-decoration:none!important}[data-ask] p{margin:0}' +
    '.ask-card{background:#1a1e2b;border:1px solid rgba(201,164,92,.22);border-radius:16px;padding:2px 16px}' +
    '.ask-row{display:flex;align-items:center;gap:12px;padding:15px 0;border-top:1px solid rgba(201,164,92,.16)}.ask-row:first-child{border-top:0}' +
    '.ask-tx{flex:1;min-width:0}.ask-tx b{display:block;font-size:16px;line-height:1.4;color:#ece4d2;font-weight:700}.ask-tx small{display:block;font-size:13px;line-height:1.5;color:#a59d8c;margin-top:2px}' +
    '.ask-btn{flex:none;white-space:nowrap;font-size:14px;font-weight:700;color:#e9d9b0;padding:8px 13px;border-radius:10px;border:1px solid rgba(201,164,92,.4);background:rgba(201,164,92,.08)}' +
    '.ask-on{color:#8fc48a!important}' +
    '.cast-sub{font-size:14px;line-height:1.6;color:#a59d8c;padding:0 4px 16px}' +
    '.cast-faces{display:flex;gap:2px;justify-content:space-between;padding:0 0 16px}.cast-faces a{flex:1 1 0;min-width:0;text-align:center;-webkit-tap-highlight-color:transparent}' +
    '.cast-faces img{width:100%;max-width:56px;height:auto;aspect-ratio:1;border-radius:50%;border:1.5px solid rgba(201,164,92,.28);padding:2px;background-clip:content-box;display:block;margin:0 auto 6px;transition:border-color .2s,opacity .2s}' +
    '.cast-faces span{display:block;font-size:12px;line-height:1.3;color:#a59d8c;white-space:nowrap;letter-spacing:-.04em;transition:color .2s}' +
    '.cast-mini{padding:15px 14px 0;margin-bottom:12px}.cast-mini b{display:block;font-size:17px;color:#ece4d2}.cast-mini small{display:block;font-size:13px;color:#a59d8c;margin:2px 0 13px}' +
    '.cast-mini .cast-faces img{border-color:rgba(201,164,92,.55)}.cast-mini .cast-faces span{color:#cfc6b2}' +
    /* 세로로 쌓는 카드: 왼쪽 사람 그림, 오른쪽 이름·한마디·단추 (12-22 사장님: 얼굴만 있는 줄은 너무 간략) */
    '.cast-list{list-style:none;margin:0 0 12px;padding:0;display:grid;gap:12px}' +
    '.cast-row{display:flex;overflow:hidden;background:#1a1e2b;border:1px solid rgba(201,164,92,.24);border-radius:18px;min-height:186px}' +
    '.cast-pic{flex:0 0 36%;width:36%;max-width:190px;height:auto;min-height:100%;object-fit:cover;object-position:50% 20%;display:block;border-right:1px solid rgba(201,164,92,.14)}' +
    '.cast-tx{flex:1;min-width:0;padding:15px 14px 14px 16px;display:flex;flex-direction:column}' +
    '.cast-open{display:block;width:100%;padding:0;background:none;border:0;font:inherit;text-align:left;cursor:pointer;color:inherit;-webkit-tap-highlight-color:transparent}' +
    '.cast-open em{display:block;font-style:normal;font-size:12.5px;line-height:1.4;color:#d9b876}.cast-open b{display:block;font-family:"PicoSerif","Noto Serif KR",serif;font-size:19px;line-height:1.4;letter-spacing:-.03em;color:#ece4d2;white-space:nowrap}' +
    '.cast-open b:after{content:"";display:inline-block;width:6px;height:6px;margin:0 0 4px 8px;border:solid #8a8270;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);transition:transform .2s}.cast-open[aria-expanded=true] b:after{transform:rotate(225deg);margin-bottom:0}' +
    '.cast-line{font-size:14.5px;line-height:1.5;color:#e9d9b0;margin-top:6px!important;word-break:keep-all}' +
    '.cast-when{font-size:13px;line-height:1.5;color:#a59d8c;margin-top:3px!important;word-break:keep-all;text-wrap:balance}' +
    '.cast-who{font-size:13.5px;line-height:1.65;color:#c9bfa9;margin-top:9px!important;padding-top:9px;border-top:1px solid rgba(201,164,92,.14);word-break:keep-all}.cast-who[hidden]{display:none}' +
    '.cast-btns{display:flex;gap:7px;margin-top:auto;padding-top:13px}.cast-btns>*{flex:1 1 auto;box-sizing:border-box;height:42px;padding:0 8px;border-radius:12px;white-space:nowrap;font:700 14px/40px "Pretendard Variable",Pretendard,sans-serif;text-align:center;cursor:pointer}' +
    '.cast-call{flex-grow:1.5!important;color:#f1e4c0!important;border:1px solid rgba(201,164,92,.7);background:rgba(201,164,92,.18)}' +
    '.cast-hear{color:#cfc6b2;border:1px solid rgba(201,164,92,.28);background:none;font-weight:600!important}.cast-hear.on{color:#e9d9b0;border-color:rgba(201,164,92,.7);background:rgba(201,164,92,.08)}' +
    '@media(max-width:345px){.cast-faces span{font-size:11px}.cast-pic{flex-basis:33%;width:33%}.cast-tx{padding:13px 10px 12px 12px}.cast-open b{font-size:17px}.cast-btns>*{font-size:13px;padding:0 5px}}';
  document.head.appendChild(css);

  // 목소리 듣기 — 한 번에 한 명만. 다시 누르면 멈춘다
  var au = null, cur = null;
  function stop() { if (au) au.pause(); if (cur) { cur.textContent = '들어 보기'; cur.classList.remove('on'); cur = null; } }
  document.addEventListener('click', function (e) {
    var j = e.target.closest && e.target.closest('.cast-open'), b = e.target.closest && e.target.closest('[data-hear]');
    if (j) {   // 이름 줄을 누르면 소개가 펼쳐진다. 한 번에 한 명만
      var was = j.getAttribute('aria-expanded') === 'true';
      Array.prototype.forEach.call(j.closest('.cast-list').querySelectorAll('.cast-open'), function (x) { x.setAttribute('aria-expanded', 'false'); document.getElementById(x.getAttribute('aria-controls')).hidden = true; });
      if (!was) { j.setAttribute('aria-expanded', 'true'); document.getElementById(j.getAttribute('aria-controls')).hidden = false; }
      return; }
    if (!b) return;
    if (cur === b) { stop(); return; }
    stop(); cur = b; b.textContent = '멈추기'; b.classList.add('on');
    au = au || new Audio(); au.onended = stop; au.onerror = stop; au.src = IMG + b.getAttribute('data-hear') + '.mp3?v=3';
    var p = au.play(); if (p && p.catch) p.catch(function (x) { if (x && x.name !== 'AbortError') stop(); });
  });

  // 스크립트 바로 위의 칸은 곧바로 그리고(화면이 밀리지 않게), 아래쪽 칸은 문서가 다 읽힌 뒤 그린다
  function drawAll() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-me]:empty'), function (el) { if (!JA) el.innerHTML = '<div class="ask-card" style="margin:0 0 24px">' + meRow() + '</div>'; }); Array.prototype.forEach.call(document.querySelectorAll('[data-ask]:empty'), draw); }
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
