/* 상담 중개 공통 (2026-12-09) — consult.html(손님) · consult-desk.html(상담사)
   서버: fortuna 워커 src/consult.js. 로그인은 pico_session(워커가 서명한 토큰)으로만 — user_id 만으로는 돈이 안 움직인다. */
var CS_API = 'https://fortuna.kkdmb7.workers.dev';

function csUser() { try { return JSON.parse(localStorage.getItem('pico_user') || 'null'); } catch (e) { return null; } }
function csSession() {
  try {
    var s = JSON.parse(localStorage.getItem('pico_session') || 'null');
    var u = csUser();
    // 상담 확인증이 있으면 그걸 믿는다(서버가 카카오로 확인한 계정). 피코랩에 저장된 계정과 다르면
    // 예전엔 확인증을 버려서 '로그인 → 다시 로그인' 이 끝없이 돌 수 있었다(2026-12-09)
    if (!s || !s.token) return null;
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

/* 실시간 방 연결 (2026-12-09) — 서버가 '새 글·상태 바뀜'을 바로 밀어 준다. 끊기면 다시 붙고, 그동안은 묻기로 따라잡는다.
   onData(obj) · 반환값 .live() = 지금 붙어 있나 · .close() */
function csRoom(room, onData) {
  var ws = null, alive = false, closed = false, wait = 1000, pinger = null;
  function open() {
    var s = csSession(); if (!s || closed) return;
    try { ws = new WebSocket(CS_API.replace(/^http/, 'ws') + '/consult/ws?room=' + encodeURIComponent(room) + '&token=' + encodeURIComponent(s.token)); } catch (e) { return retry(); }
    ws.onopen = function () { alive = true; wait = 1000; clearInterval(pinger); pinger = setInterval(function () { try { ws.send('ping'); } catch (e) {} }, 25000); onData({ t: 'refresh', why: 'open' }); };
    ws.onmessage = function (e) { if (e.data === 'pong') return; try { onData(JSON.parse(e.data)); } catch (er) {} };
    ws.onclose = function () { alive = false; clearInterval(pinger); retry(); };
    ws.onerror = function () { try { ws.close(); } catch (e) {} };
  }
  function retry() { if (closed) return; setTimeout(open, wait); wait = Math.min(wait * 2, 30000); }
  open();
  return { live: function () { return alive; }, close: function () { closed = true; clearInterval(pinger); try { ws && ws.close(); } catch (e) {} } };
}

/* 웹 푸시 켜기 (피코랩 index.html 과 같은 공개키) — 상담사 요청 알림 · 손님 찜 알림 */
var CS_VAPID = 'BJY4cJSg25L1wOIkbJf06cIsONQT-un3frY2AZxZEMZO6Zm9j8a6MsmHVrcaRlQQHgwj0YcybLo-VZWLOt89V_g';
function csPushEnable(silentOk) {
  var u = csUser(); if (!u) return Promise.reject(new Error('로그인이 필요해요'));
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !window.Notification) return Promise.reject(new Error('이 브라우저는 알림을 지원하지 않아요 (아이폰은 홈 화면에 추가 후)'));
  function u8(b) { var p = '='.repeat((4 - b.length % 4) % 4), r = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')), o = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }
  return Notification.requestPermission().then(function (perm) {
    if (perm !== 'granted') throw new Error('휴대폰 설정에서 이 사이트 알림을 허용해 주세요');
    return navigator.serviceWorker.register('/sw.js').then(function () { return navigator.serviceWorker.ready; });
  }).then(function (reg) {
    return reg.pushManager.getSubscription().then(function (old) { return old || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(CS_VAPID) }); });
  }).then(function (sub) {
    return fetch(CS_API + '/push-sub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: u.id, name: u.name || '', subscription: sub.toJSON() }) });
  }).then(function (r) { if (!r.ok) throw new Error('알림 등록 실패'); return true; });
}
function csReport(sessionId) {
  var t = prompt('무엇이 문제였는지 적어 주세요. 운영자가 확인하고 연락드립니다. (불만족·과금 문제·불쾌한 말 등)');
  if (!t || !t.trim()) return;
  csApi('/consult/report', { id: sessionId, reason: t.trim() }).then(function (j) { alert(j.ok ? '신고가 접수됐어요. 확인 후 처리해 드릴게요.' : (j.error || '접수하지 못했어요')); });
}


/* 말로 입력 — 손님·상담사 둘 다 같은 것을 쓴다 (2026-12-10 사장님 요청)
   중간 결과(interim)는 받지 않는다. 말하는 동안 글자가 계속 바뀌면 읽기 어렵다는 지적.
   다 말하고 단추를 다시 누르면 그때 한 번에 입력칸에 들어간다. 보내기는 손님이 직접. */
function csVoice(btn, ta) {
  if (!btn || !ta) return null;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { btn.style.display = 'none'; return null; }   // 안 되는 브라우저면 단추를 아예 안 보여 준다
  var rec = null, on = false, buf = '';

  function paint() {
    if (on) btn.classList.add('on'); else btn.classList.remove('on');
    btn.title = on ? '다 말했으면 눌러서 넣기' : '말로 입력';
  }
  function put() {
    var t = buf.trim(); buf = '';
    if (!t) return;
    var cur = ta.value || '';
    ta.value = cur ? (cur.replace(/\s+$/, '') + ' ' + t) : t;
    try { ta.focus(); ta.selectionStart = ta.selectionEnd = ta.value.length; } catch (e) {}
    try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
  }
  function stop() {
    on = false; paint();
    if (rec) { try { rec.stop(); } catch (e) {} }
  }

  btn.addEventListener('click', function () {
    if (btn.disabled || ta.disabled) return;
    if (on) { stop(); return; }           // 멈추면 onend 에서 한 번에 넣는다
    buf = '';
    rec = new SR();
    rec.lang = 'ko-KR';
    rec.continuous = true;                // 말이 잠깐 끊겨도 계속 듣는다
    rec.interimResults = false;           // 중간 결과는 안 받는다
    rec.onresult = function (e) {
      for (var i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          var t = (e.results[i][0] && e.results[i][0].transcript || '').trim();
          if (t) buf += (buf ? ' ' : '') + t;
        }
      }
    };
    rec.onerror = function (e) {
      on = false; paint();
      var k = e && e.error;
      if (k === 'not-allowed' || k === 'service-not-allowed') alert('마이크를 쓰려면 브라우저에서 마이크 권한을 허용해 주세요.');
      else if (k === 'no-speech' || k === 'aborted') { /* 조용했을 뿐 — 알리지 않는다 */ }
      else alert('소리를 받지 못했어요. 다시 눌러 주세요.');
    };
    rec.onend = function () { on = false; paint(); put(); };   // 손으로 멈추든 저절로 끝나든 여기서 넣는다
    try { rec.start(); on = true; paint(); }
    catch (e) { on = false; paint(); }
  });

  paint();
  return { stop: stop, listening: function () { return on; } };
}

/* 말로 입력 단추 모양 — 페이지마다 CSS 를 넣지 않도록 여기서 한 번만 */
(function () {
  if (typeof document === 'undefined' || document.getElementById('cs-voice-css')) return;
  var st = document.createElement('style');
  st.id = 'cs-voice-css';
  st.textContent =
    '.cs-mic{display:flex;align-items:center;justify-content:center;width:40px;padding:0 !important;flex-shrink:0}' +
    '.cs-mic svg{width:19px;height:19px;display:block}' +
    '.cs-mic:disabled{opacity:0.4}' +
    '.cs-mic.on{background:rgba(200,60,50,0.18) !important;border-color:rgba(200,60,50,0.6) !important;color:#d9705f !important;animation:csMicPulse 1.2s ease-in-out infinite}' +
    '@keyframes csMicPulse{0%,100%{box-shadow:0 0 0 0 rgba(200,60,50,0.35)}50%{box-shadow:0 0 0 7px rgba(200,60,50,0)}}';
  document.head.appendChild(st);
})();

/* 채팅 상자 — 손님·상담사 같이 쓴다
   el: 그릴 자리, sessionId, role('user'|'counselor'), onEnd(session) */
function CsChat(el, sessionId, role, onEnd) {
  var self = this, lastId = 0, timer = null, session = null, tickAt = 0, stopped = false, room = null, seenIds = {};
  el.innerHTML =
    '<div class="cs-chat">' +
      '<div class="cs-bar"><span class="cs-who"></span><span class="cs-time"></span></div>' +
      '<div class="cs-info" style="display:none;padding:10px 12px;border-bottom:1px solid rgba(36,26,16,0.12);font-size:13px;line-height:1.6;background:rgba(61,107,58,0.06)"></div>' +
      '<div class="cs-msgs"></div>' +
      '<div class="cs-input"><textarea rows="1" placeholder="메시지 입력"></textarea>' +
        '<button class="cs-mic" type="button" title="말로 입력" aria-label="말로 입력"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><line x1="12" y1="18" x2="12" y2="21"/></svg></button>' +
        '<button class="cs-send">보내기</button></div>' +
      '<div class="cs-foot"><span class="cs-bal"></span><span><a href="#" class="cs-rep" style="color:#6b5a44;font-size:12px;margin-right:10px">신고</a>' + (role === 'counselor' ? '<a href="#" class="cs-blk" style="color:#6b5a44;font-size:12px;margin-right:10px">이 손님 차단</a>' : '') + '<button class="cs-end">상담 끝내기</button></span></div>' +
    '</div>';
  var $ = function (q) { return el.querySelector(q); };
  var box = $('.cs-msgs'), ta = $('textarea');
  self._voice = csVoice($('.cs-mic'), ta);

  function add(m) {
    if (m.id != null) { if (seenIds[m.id]) return; seenIds[m.id] = 1; }
    var d = document.createElement('div');
    d.className = 'cs-m cs-' + (m.sender === 'system' ? 'sys' : (m.sender === role ? 'me' : 'them'));
    d.innerHTML = csEsc(m.body).replace(/\n/g, '<br>');
    box.appendChild(d);
  }
  function paint() {
    if (!session) return;
    var st = session.status;
    var label = st === 'waiting' ? '상담사에게 알림을 보냈어요. 받기를 기다리는 중 (5분 안에 안 받으면 전액 돌려드림)'
      : st === 'active' ? '상담 중' : st === 'ended' ? '상담 끝' : '상담 취소';
    $('.cs-who').textContent = label;
    if (st === 'active') {
      var used = session.used_seconds + Math.floor((Date.now() - tickAt) / 1000);
      var left = Math.max(0, session.left_seconds - Math.floor((Date.now() - tickAt) / 1000));
      // 손님에게는 '지금까지 얼마' 를 늘 보여 준다(실시간 차감이 조마조마하다는 다른 앱 불만 반영)
      var cost = Math.ceil(Math.max(1, used) / 30) * session.price_30s;
      $('.cs-time').textContent = csClock(used) + ' 지남 · ' + (role === 'user' ? '지금까지 ' + csNum(cost) + ' Orb' : '약 ' + csNum(cost) + ' Orb');
      var mark = Math.floor(used / 300);
      if (role === 'user' && mark > 0 && mark !== self._mark) {
        self._mark = mark;
        add({ sender: 'system', body: (mark * 5) + '분 지났어요 · 지금까지 ' + csNum(cost) + ' Orb. 원하실 때 언제든 [상담 끝내기]를 누르면 쓴 만큼만 계산됩니다.' });
        box.scrollTop = box.scrollHeight;
      }
    } else $('.cs-time').textContent = '';
    var live = st === 'active';
    ta.disabled = !live; $('.cs-send').disabled = !live;
    var mic = $('.cs-mic');
    if (mic) { mic.disabled = !live; if (!live && self._voice && self._voice.listening()) self._voice.stop(); }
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
        // 상담사에게만: 손님이 보낸 사주 요약 (2026-12-09 — 생년월일 묻느라 손님 Orb 쓰지 않게)
        var ci = session.client_info, inf = $('.cs-info');
        if (role === 'counselor' && ci && !inf.dataset.done) {
          inf.dataset.done = '1'; inf.style.display = '';
          var fv = ci.five ? ['wood', 'fire', 'earth', 'metal', 'water'].map(function (k, i) { return '목화토금수'.charAt(i) + ' ' + Math.round(ci.five[k] || 0) + '%'; }).join(' · ') : '';
          inf.innerHTML = '<b>손님 사주</b> ' + csEsc(ci.name || '') + ' · ' + csEsc(ci.gender || '') + ' · ' + csEsc(ci.birth || '') +
            (ci.pillars ? '<br>' + csEsc(ci.pillars) + (ci.ilgan ? ' (일간 ' + csEsc(ci.ilgan) + ')' : '') : '') +
            '<br>' + [ci.strength, ci.geokguk, ci.yongshin ? '용신 ' + ci.yongshin : '', ci.daeun ? '지금 대운 ' + ci.daeun : ''].filter(Boolean).map(csEsc).join(' · ') +
            (fv ? '<br><span style="color:#6b5a44">' + fv + '</span>' : '') + (ci.error ? '<br><span style="color:#8a2a1c">' + csEsc(ci.error) + '</span>' : '');
        }
        if (j.counselor && role === 'user') $('.cs-who').dataset.name = j.counselor.name;
        if (role === 'user' && j.balance != null) $('.cs-bal').textContent = '남은 Orb ' + csNum(j.balance) + ' (잡아 둔 것 제외)';
        paint();
        if (was === 'waiting' && session.status === 'active' && navigator.vibrate) navigator.vibrate(200);
        if (session.status !== 'waiting' && session.status !== 'active') { stopped = true; if (room) room.close(); if (onEnd) onEnd(session); return; }
      }
      // 실시간 연결이 살아 있으면 15초에 한 번만 묻는다(시간·잔액 맞추기용)
      timer = setTimeout(poll, room && room.live() ? 15000 : (document.hidden ? 8000 : 3000));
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
  $('.cs-rep').onclick = function (e) { e.preventDefault(); csReport(sessionId); };
  if (role === 'counselor') $('.cs-blk').onclick = function (e) {
    e.preventDefault();
    if (!confirm('이 손님을 차단할까요? 앞으로 이 손님은 상담을 신청할 수 없어요. (지금 상담은 [상담 끝내기]로 끝내 주세요)')) return;
    csApi('/consult/desk/block', { id: sessionId }).then(function (j) { alert(j.ok ? '차단했어요.' : (j.error || '차단하지 못했어요')); });
  };
  ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
  $('.cs-end').onclick = function () {
    var q = session && session.status === 'waiting' ? (role === 'user' ? '요청을 취소할까요? 잡아 둔 Orb는 모두 돌려드립니다.' : '이 요청을 거절할까요?') : '상담을 끝낼까요?';
    if (!confirm(q)) return;
    csApi('/consult/end', { id: sessionId }).then(function () { clearTimeout(timer); stopped = false; poll(); });
  };
  setInterval(paint, 1000);
  poll();
  room = csRoom('s:' + sessionId, function (o) {
    if (stopped) return;
    if (o.t === 'msg' && o.m) {
      var near = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
      add(o.m); lastId = Math.max(lastId, o.m.id);
      if (near || o.m.sender === role) box.scrollTop = box.scrollHeight;
      if (o.m.sender !== role && o.m.sender !== 'system' && document.hidden && navigator.vibrate) navigator.vibrate(100);
    } else if (o.t === 'refresh') { clearTimeout(timer); poll(); }
  });
  self.stop = function () { stopped = true; clearTimeout(timer); if (room) room.close(); if (self._voice) self._voice.stop(); };
}
