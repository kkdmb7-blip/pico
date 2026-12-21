/* 상담 칸 (2026-12-21 사장님 "상담을 홈 전면에") — index.html 홈·상담 탭, consult.html 이 같이 쓴다.
   <div data-ask="all"></div>  AI 통화 · 사람 상담사 · AI 채팅
   <div data-ask="ai"></div>   사람 상담사 줄은 뺀다(consult.html 은 아래에 상담사 목록이 따로 있다)
   AI 통화 줄은 aicall-config.js 의 open 이 true 이거나 주소에 ?k=열쇠 가 있을 때만 나온다. */
(function () {
  var C = window.AICALL || {}, KEY = new URLSearchParams(location.search).get('k') || '';
  var JA = false; try { JA = localStorage.getItem('pico_lang') === 'ja'; } catch (e) {}
  var MEMOX = 'https://kkdmb7-blip.github.io/memox/';
  var CAST = [['eunchae', 'AI 윤은채'], ['apprentice', '견습 도사 별이'], ['dongja', '애기동자 복동이'], ['dosa', '청운 도사'], ['halmae', '숙희 할매'], ['fortuna', '포르투나 타로']];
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
  function draw(el) {
    var h = '';
    if ((C.open || KEY) && !JA) {
      h += row('ask-call', callUrl(''), 'AI 상담사와 통화', '지금 바로 받아요 · 첫 3분 무료', '전화 걸기', 'ask_call') +
        '<div class="ask-cast">' + CAST.filter(function (x) { return x[0] !== 'eunchae' || C.eunchae || KEY; }).map(function (x) {
          return '<a href="' + callUrl(x[0]) + '" data-event="ask_call_' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</div>';
    }
    // 지금 바로 답하는 것부터. 사람 상담사는 받을 수 있을 때 맨 위로 올라간다(status)
    h += row('ask-chat', MEMOX, JA ? 'AI チャット相談' : 'AI 채팅 상담', JA ? '気になることを文字で' : '내 사주로 글로 물어보기', JA ? '始める' : '글로 묻기', 'ask_chat');
    if (el.getAttribute('data-ask') !== 'ai') h += row('ask-human', 'consult.html' + (KEY ? '?k=' + encodeURIComponent(KEY) : ''),
      JA ? '専門相談師' : '윤은채 상담사', JA ? '四柱・タロット 1:1 チャット' : '사람과 1:1 채팅 · 쓴 만큼만', JA ? '見る' : '보러 가기', 'ask_human');
    el.className = 'ask-card'; el.innerHTML = h;
  }
  var css = document.createElement('style');
  css.textContent = '.ask-card{background:#1a1e2b;border:1px solid rgba(201,164,92,.32);border-radius:16px;padding:2px 16px;font-family:"Pretendard Variable",Pretendard,-apple-system,sans-serif}' +
    '.ask-card a{text-decoration:none!important}' +
    '.ask-row{display:flex;align-items:center;gap:12px;padding:15px 0;border-top:1px solid rgba(201,164,92,.16)}.ask-row:first-child{border-top:0}' +
    '.ask-tx{flex:1;min-width:0}.ask-tx b{display:block;font-size:16px;line-height:1.4;color:#ece4d2;font-weight:700}.ask-tx small{display:block;font-size:13px;line-height:1.5;color:#a59d8c;margin-top:2px}' +
    '.ask-btn{flex:none;white-space:nowrap;font-size:14px;font-weight:700;color:#e9d9b0;padding:8px 13px;border-radius:10px;border:1px solid rgba(201,164,92,.4);background:rgba(201,164,92,.08)}' +
    '.ask-call .ask-tx b{font-size:18px}.ask-call .ask-btn{background:rgba(201,164,92,.18);border-color:rgba(201,164,92,.65)}' +
    '.ask-cast{display:flex;flex-wrap:wrap;gap:7px;padding:0 0 15px}.ask-cast a{font-size:13px;color:#cfc6b2;padding:6px 11px;border-radius:999px;border:1px solid rgba(201,164,92,.25)}' +
    '.ask-on{color:#8fc48a!important}';
  document.head.appendChild(css);
  // 스크립트 바로 위의 칸은 곧바로 그리고(화면이 밀리지 않게), 아래쪽 칸은 문서가 다 읽힌 뒤 그린다
  function drawAll() { Array.prototype.forEach.call(document.querySelectorAll('[data-ask]:empty'), draw); }
  drawAll();
  function status() {
  drawAll();
  // 사람 상담사가 지금 받을 수 있는지 — 받을 수 있으면 맨 위로 올린다. 못 불러오면 위 글 그대로 둔다
  if (JA || !document.querySelector('.ask-human')) return;
  fetch('https://fortuna.kkdmb7.workers.dev/consult/counselors').then(function (r) { return r.json(); }).then(function (j) {
    var cs = (j && j.counselors) || []; if (!cs.length) return;
    var on = cs.filter(function (c) { return c.status === 'online'; })[0], c = on || cs.filter(function (x) { return x.badge; })[0] || cs[0];
    Array.prototype.forEach.call(document.querySelectorAll('.ask-human'), function (a) {
      a.querySelector('b').textContent = c.name + ' 상담사';
      a.querySelector('small').innerHTML = on ? '<span class="ask-on">지금 상담 가능</span> · 1:1 채팅' : (c.status === 'busy' ? '지금 상담 중' : '지금은 쉬는 중') + (c.hours ? ' · ' + esc(c.hours) : '');
      if (on) { a.querySelector('.ask-btn').textContent = '상담하기'; a.parentNode.insertBefore(a, a.parentNode.firstChild); a.style.borderTop = '0'; if (a.nextSibling) a.nextSibling.style.borderTop = '1px solid rgba(201,164,92,.16)'; }
    });
  }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', status); else status();
})();
