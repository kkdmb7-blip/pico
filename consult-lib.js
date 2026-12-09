/* 상담 중개 공통 (2026-12-09) — consult.html(손님) · consult-desk.html(상담사)
   서버: fortuna 워커 src/consult.js. 로그인은 pico_session(워커가 서명한 토큰)으로만 — user_id 만으로는 돈이 안 움직인다. */
var CS_API = 'https://fortuna.kkdmb7.workers.dev';

function csUser() { try { return JSON.parse(localStorage.getItem('pico_user') || 'null'); } catch (e) { return null; } }
function csSession() {
  try {
    var s = JSON.parse(localStorage.getItem('pico_session') || 'null');
    var u = csUser();
    if (!s || !s.token || !u || s.uid !== u.id) return null;
    return s;
  } catch (e) { return null; }
}
/** 로그인 다시 하고 이 페이지로 돌아오기 */
function csLogin() {
  localStorage.setItem('pico_after_login', location.pathname);
  location.href = 'https://picolab.kr/index.html?kakao_login=1';
}
function csApi(path, body) {
  var s = csSession();
  var h = { 'Content-Type': 'application/json' };
  if (s) h.Authorization = 'Bearer ' + s.token;
  return fetch(CS_API + path, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined })
    .then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401 && j.error === 'login_required') { localStorage.removeItem('pico_session'); }
        j._status = r.status; return j;
      });
    });
}
function csEsc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function csClock(sec) { sec = Math.max(0, Math.floor(sec || 0)); var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
function csNum(n) { return Number(n || 0).toLocaleString('ko-KR'); }

/* 채팅 상자 — 손님·상담사 같이 쓴다
   el: 그릴 자리, sessionId, role('user'|'counselor'), onEnd(session) */
function CsChat(el, sessionId, role, onEnd) {
  var self = this, lastId = 0, timer = null, session = null, tickAt = 0, stopped = false;
  el.innerHTML =
    '<div class="cs-chat">' +
      '<div class="cs-bar"><span class="cs-who"></span><span class="cs-time"></span></div>' +
      '<div class="cs-msgs"></div>' +
      '<div class="cs-input"><textarea rows="1" placeholder="메시지 입력"></textarea><button class="cs-send">보내기</button></div>' +
      '<div class="cs-foot"><span class="cs-bal"></span><button class="cs-end">상담 끝내기</button></div>' +
    '</div>';
  var $ = function (q) { return el.querySelector(q); };
  var box = $('.cs-msgs'), ta = $('textarea');

  function add(m) {
    var d = document.createElement('div');
    d.className = 'cs-m cs-' + (m.sender === 'system' ? 'sys' : (m.sender === role ? 'me' : 'them'));
    d.innerHTML = csEsc(m.body).replace(/\n/g, '<br>');
    box.appendChild(d);
  }
  function paint() {
    if (!session) return;
    var st = session.status;
    var label = st === 'waiting' ? '상담사가 받기를 기다리는 중 (3분 안에 안 받으면 전액 돌려드림)'
      : st === 'active' ? '상담 중' : st === 'ended' ? '상담 끝' : '상담 취소';
    $('.cs-who').textContent = label;
    if (st === 'active') {
      var used = session.used_seconds + Math.floor((Date.now() - tickAt) / 1000);
      var left = Math.max(0, session.left_seconds - Math.floor((Date.now() - tickAt) / 1000));
      $('.cs-time').textContent = csClock(used) + ' 지남 · ' + (role === 'user' ? '잡아 둔 Orb로 ' + csClock(left) + ' 더' : '');
    } else $('.cs-time').textContent = '';
    var live = st === 'active';
    ta.disabled = !live; $('.cs-send').disabled = !live;
    $('.cs-end').textContent = st === 'waiting' ? (role === 'user' ? '요청 취소' : '거절') : '상담 끝내기';
    $('.cs-end').style.display = (st === 'waiting' || st === 'active') ? '' : 'none';
  }
  function poll() {
    if (stopped) return;
    csApi('/consult/session?id=' + sessionId + '&after=' + lastId).then(function (j) {
      if (j.ok) {
        var near = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
        (j.messages || []).forEach(function (m) { add(m); lastId = Math.max(lastId, m.id); });
        if ((j.messages || []).length && near) box.scrollTop = box.scrollHeight;
        var was = session && session.status;
        session = j.session; tickAt = Date.now();
        if (j.counselor && role === 'user') $('.cs-who').dataset.name = j.counselor.name;
        if (role === 'user' && j.balance != null) $('.cs-bal').textContent = '남은 Orb ' + csNum(j.balance) + ' (잡아 둔 것 제외)';
        paint();
        if (was === 'waiting' && session.status === 'active' && navigator.vibrate) navigator.vibrate(200);
        if (session.status !== 'waiting' && session.status !== 'active') { stopped = true; if (onEnd) onEnd(session); return; }
      }
      timer = setTimeout(poll, document.hidden ? 8000 : 3000);
    }).catch(function () { timer = setTimeout(poll, 6000); });
  }
  function send() {
    var t = ta.value.trim(); if (!t) return;
    ta.value = '';
    csApi('/consult/message', { id: sessionId, body: t }).then(function (j) {
      if (j.ok) { add(j.message); lastId = Math.max(lastId, j.message.id); box.scrollTop = box.scrollHeight; }
      else { ta.value = t; alert(j.error === 'not_active' ? '상담 중이 아닙니다' : '보내지 못했어요. 다시 눌러 주세요'); }
    });
  }
  $('.cs-send').onclick = send;
  ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
  $('.cs-end').onclick = function () {
    var q = session && session.status === 'waiting' ? (role === 'user' ? '요청을 취소할까요? 잡아 둔 Orb는 모두 돌려드립니다.' : '이 요청을 거절할까요?') : '상담을 끝낼까요?';
    if (!confirm(q)) return;
    csApi('/consult/end', { id: sessionId }).then(function () { clearTimeout(timer); stopped = false; poll(); });
  };
  setInterval(paint, 1000);
  poll();
  self.stop = function () { stopped = true; clearTimeout(timer); };
}
