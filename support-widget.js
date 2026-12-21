(function () {
  'use strict';
  var SB_URL = 'https://ymghmfkqctckxxysxkvy.supabase.co';
  var SB_KEY = 'sb_publishable_3-9zobXqx6Nv36LzmNMBpA_fohZqA5x';
  var HEADERS = { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' };

  function getUserId() {
    try { var u = JSON.parse(localStorage.getItem('pico_user')); return u && u.id ? u.id : null; } catch(e) { return null; }
  }
  function getUserName() {
    try { var u = JSON.parse(localStorage.getItem('pico_user')); return u && u.name ? u.name : '사용자'; } catch(e) { return '사용자'; }
  }

  var _open = false;
  var _pollTimer = null;
  var _messages = [];

  // ── CSS 주입 ──
  var css = `
#sw-btn {
  position: fixed; bottom: calc(76px + env(safe-area-inset-bottom, 0px)); right: 14px; z-index: 9980;
  width: 44px; height: 44px; border-radius: 50%;
  background: rgba(18,21,31,0.92);
  border: 1px solid rgba(201,164,92,0.55); cursor: pointer;
  box-shadow: 0 2px 10px rgba(0,0,0,0.35);
  display: flex; align-items: center; justify-content: center;
  color: #e9d9b0; font-size: 13px; font-weight: 700; letter-spacing: -0.01em;
  font-family: 'Pretendard Variable',Pretendard,sans-serif;
  line-height: 1; -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
  transition: border-color 0.2s, background 0.2s;
}
/* 12-21: 금빛 그라데이션·두근거림은 'AI 티' 원칙에 어긋나 걷음 — 먹빛 동그라미 + 가는 금선 */
#sw-btn:hover { border-color: rgba(201,164,92,0.85); background: rgba(26,30,43,0.96); }
#sw-btn.sw-open { border-color: rgba(201,164,92,0.85); }
#sw-badge {
  position: absolute; top: -4px; right: -4px;
  background: #e53935; color: #fff; font-size: 10px; font-weight: 700;
  min-width: 18px; height: 18px; padding: 0 4px; border-radius: 9px;
  display: none; align-items: center; justify-content: center;
  border: 2px solid #fff; line-height: 1;
}
#sw-tooltip {
  position: fixed; z-index: 9980;
  background: rgba(26,18,10,0.94); color: #fcf7ea;
  padding: 9px 13px; border-radius: 12px;
  font-size: 12.5px; font-weight: 500;
  font-family: 'Noto Sans KR','Pretendard Variable',Pretendard,sans-serif;
  box-shadow: 0 4px 14px rgba(0,0,0,0.25);
  opacity: 0; pointer-events: none;
  transition: opacity 0.35s ease, transform 0.35s ease;
  transform: translateY(6px);
  white-space: nowrap;
}
#sw-tooltip.show { opacity: 1; transform: translateY(0); }
#sw-tooltip::after {
  content: ''; position: absolute; bottom: -6px; right: 22px;
  border-width: 6px 6px 0 6px; border-style: solid;
  border-color: rgba(26,18,10,0.94) transparent transparent transparent;
}
#sw-tooltip b { color: #f5d07c; }
#sw-panel {
  position: fixed; bottom: calc(130px + env(safe-area-inset-bottom, 0px)); right: 14px; z-index: 9981;
  width: min(340px, calc(100vw - 28px));
  background: #fdf8f0; border-radius: 18px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.18);
  border: 1px solid rgba(180,140,60,0.25);
  display: none; flex-direction: column; overflow: hidden;
  font-family: 'Noto Sans KR', sans-serif;
  max-height: 60vh;
}
#sw-head {
  padding: 14px 16px; background: linear-gradient(135deg, #c9a84c, #7a5a10);
  color: #fff; font-weight: 700; font-size: 14px;
  display: flex; align-items: center; justify-content: space-between;
}
#sw-head span { font-size: 11px; opacity: 0.85; font-weight: 400; }
#sw-close { background: none; border: none; color: #fff; font-size: 18px; cursor: pointer; padding: 0 4px; }
#sw-msgs {
  flex: 1; overflow-y: auto; padding: 12px;
  display: flex; flex-direction: column; gap: 8px;
  min-height: 120px;
}
.sw-msg { max-width: 82%; padding: 9px 13px; border-radius: 14px; font-size: 13px; line-height: 1.5; word-break: break-word; }
.sw-msg.user { align-self: flex-end; background: #7a5a10; color: #fff; border-bottom-right-radius: 4px; }
.sw-msg.admin { align-self: flex-start; background: #fff; color: #2a1a08; border: 1px solid rgba(180,140,60,0.2); border-bottom-left-radius: 4px; }
.sw-msg time { display: block; font-size: 10px; opacity: 0.6; margin-top: 4px; }
.sw-empty { text-align: center; color: #9a8060; font-size: 12px; padding: 24px 0; }
#sw-foot { padding: 10px 12px; border-top: 1px solid rgba(180,140,60,0.15); display: flex; gap: 8px; }
#sw-input {
  flex: 1; border: 1px solid rgba(180,140,60,0.3); border-radius: 10px;
  padding: 9px 12px; font-size: 13px; background: #fff; color: #2a1a08;
  font-family: inherit; resize: none; height: 38px; line-height: 1.4;
  outline: none;
}
#sw-input:focus { border-color: #c9a84c; }
#sw-send {
  padding: 9px 14px; background: linear-gradient(135deg, #c9a84c, #7a5a10);
  color: #fff; border: none; border-radius: 10px; font-size: 13px;
  font-weight: 700; cursor: pointer; white-space: nowrap;
}
#sw-send:disabled { opacity: 0.5; cursor: not-allowed; }
`;
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  // ── DOM 생성 ──
  function buildUI() {
    var btn = document.createElement('button');
    btn.id = 'sw-btn';
    btn.setAttribute('aria-label', '문의하기');
    btn.innerHTML = '문의<div id="sw-badge"></div>';
    btn.onclick = toggle;

    var tip = document.createElement('div');
    tip.id = 'sw-tooltip';
    tip.innerHTML = '<b>✦</b> 무엇이든 물어보세요';
    document.body.appendChild(tip);

    var panel = document.createElement('div');
    panel.id = 'sw-panel';
    panel.innerHTML = `
      <div id="sw-head">
        <div>✦ 포르투나 지원센터</div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span>운영자가 직접 답변해요</span>
          <button id="sw-close">✕</button>
        </div>
      </div>
      <div id="sw-msgs"></div>
      <div id="sw-foot">
        <textarea id="sw-input" placeholder="문의 내용을 입력하세요" rows="1"></textarea>
        <button id="sw-send">전송</button>
      </div>
    `;

    document.body.appendChild(btn);
    document.body.appendChild(panel);

    document.getElementById('sw-close').onclick = function () { closePanel(); };
    document.getElementById('sw-send').onclick = sendMsg;
    document.getElementById('sw-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); }
    });
  }

  // ── 메시지 로드 (Worker proxy 통과 — anon select 차단됨) ──
  var WORKER_BASE = 'https://fortuna.kkdmb7.workers.dev';
  async function loadMessages() {
    var uid = getUserId();
    if (!uid) return;
    try {
      var r = await fetch(WORKER_BASE + '/me/support-messages?user_id=' + encodeURIComponent(uid));
      if (!r.ok) return;
      var data = await r.json();
      _messages = (data && data.messages) || [];
      renderMessages();
      updateBadge();
      if (_open) markRead(uid);
    } catch(e) {}
  }

  function renderMessages() {
    var el = document.getElementById('sw-msgs');
    if (!el) return;
    var greeting =
      '<div class="sw-msg admin" style="max-width:92%;">' +
        '<b style="color:#6a4f0c;">안녕하세요 ✦ 포르투나 운영자예요.</b><br><br>' +
        '아래 중 어떤 이야기든 편하게 남겨주세요 🙏<br>' +
        '· <b style="color:#8a6a15;">원하는 기능</b> · 추가했으면 하는 운세/도구<br>' +
        '· <b style="color:#a94a3a;">기능상 문제</b> · 오류, 멈춤, 결과 이상<br>' +
        '· <b style="color:#4a6a9a;">요청사항</b> · 상담·충전·결제 관련 문의<br><br>' +
        '확인하는 대로 바로 답장드릴게요.' +
      '</div>';
    if (!_messages.length) {
      el.innerHTML = greeting;
      el.scrollTop = 0;
      return;
    }
    el.innerHTML = greeting + _messages.map(function (m) {
      var d = new Date(m.created_at);
      var t = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
      var pending = m._pending ? ' style="opacity:0.6;"' : '';
      var mark = m._pending ? ' <span style="font-size:10px;">⏳</span>' : '';
      return '<div class="sw-msg ' + m.sender + '"' + pending + '>' + escHtml(m.content) + '<time>' + t + mark + '</time></div>';
    }).join('');
    el.scrollTop = el.scrollHeight;
  }

  function updateBadge() {
    var badge = document.getElementById('sw-badge');
    if (!badge) return;
    var unread = _messages.filter(function (m) { return m.sender === 'admin' && !m.read; }).length;
    if (unread > 0) { badge.style.display = 'flex'; badge.textContent = unread > 9 ? '9+' : unread;
      var nd = document.getElementById('tnMypageDot'); if (nd) nd.style.display = 'flex'; }   // 홈에선 단추가 숨어 있으니 마이페이지 점으로
    else { badge.style.display = 'none'; }
  }

  async function markRead(uid) {
    try {
      await fetch(WORKER_BASE + '/me/support-messages', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: uid })
      });
    } catch(e) {}
  }

  // ── 메시지 전송 ──
  async function sendMsg() {
    var uid = getUserId();
    if (!uid) { alert('로그인이 필요해요.'); return; }
    var input = document.getElementById('sw-input');
    var send = document.getElementById('sw-send');
    var text = (input.value || '').trim();
    if (!text) return;
    send.disabled = true;
    input.value = '';

    // 1) 낙관적 렌더: 내 메시지 즉시 표시
    var tempMsg = { user_id: uid, sender: 'user', content: text, created_at: new Date().toISOString(), _pending: true };
    _messages.push(tempMsg);
    renderMessages();

    try {
      var r = await fetch(WORKER_BASE + '/me/support-messages', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: uid, content: text })
      });
      if (!r.ok) {
        throw new Error('저장 실패 (' + r.status + ')');
      }
      // 운영자에게 텔레그램 알림 (실패해도 무시)
      try {
        var uname = '';
        try { var u = JSON.parse(localStorage.getItem('pico_user') || 'null'); if (u && u.name) uname = u.name; } catch(_) {}
        fetch('https://fortuna.kkdmb7.workers.dev/notify-support', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: uname, user_id: uid, content: text })
        }).catch(function(){});
      } catch(_) {}
      // 서버 반영 후 전체 재로드
      await loadMessages();
    } catch (e) {
      // 실패 시 임시 메시지 제거 + 알림
      _messages = _messages.filter(function (m) { return m !== tempMsg; });
      renderMessages();
      alert('메시지 전송 실패: ' + e.message);
    } finally {
      send.disabled = false;
    }
  }

  // ── 패널 열기/닫기 ──
  function toggle() {
    _open ? closePanel() : openPanel();
  }

  function openPanel() {
    _open = true;
    var p = document.getElementById('sw-panel');
    if (p) p.style.display = 'flex';
    var b = document.getElementById('sw-btn');
    if (b) b.classList.add('sw-open');
    hideTooltipForever();
    var uid = getUserId();
    if (!uid) {
      var el = document.getElementById('sw-msgs');
      if (el) el.innerHTML =
        '<div class="sw-msg admin" style="max-width:92%;">' +
          '<b style="color:#6a4f0c;">안녕하세요 ✦ 포르투나 운영자예요.</b><br><br>' +
          '<b style="color:#a94a3a;">카카오 로그인</b> 후 문의를 남겨주시면<br>확인하는 대로 바로 답장드릴게요 🙏' +
        '</div>';
      return;
    }
    loadMessages();
    if (_pollTimer) clearInterval(_pollTimer);
    _pollTimer = setInterval(loadMessages, 30000);
  }

  function closePanel() {
    _open = false;
    var p = document.getElementById('sw-panel');
    if (p) p.style.display = 'none';
    var b = document.getElementById('sw-btn');
    if (b) b.classList.remove('sw-open');
    if (_pollTimer) { clearInterval(_pollTimer); _pollTimer = null; }
  }

  // ── 유틸 ──
  function escHtml(s) {
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>');
  }

  // ── 용신알(미각성 유저) 있으면 그 위로 스택, 없으면 탭바 바로 위 ──
  function adjustPosition() {
    var btn = document.getElementById('sw-btn');
    var panel = document.getElementById('sw-panel');
    var tip = document.getElementById('sw-tooltip');
    var hasEgg = !!document.getElementById('yongsin-egg-btn');
    var btnBottom = hasEgg ? 156 : 76;
    var panelBottom = hasEgg ? 210 : 130;
    if (btn) btn.style.bottom = 'calc(' + btnBottom + 'px + env(safe-area-inset-bottom, 0px))';
    if (panel) panel.style.bottom = 'calc(' + panelBottom + 'px + env(safe-area-inset-bottom, 0px))';
    if (tip) tip.style.bottom = 'calc(' + (btnBottom + 64) + 'px + env(safe-area-inset-bottom, 0px))';
    if (tip) tip.style.right = '16px';
  }

  // ── 툴팁 표시 (처음 열람·주기적 상기) ──
  var _tipShown = false;
  function showTooltip() {
    if (_open) return;
    var tip = document.getElementById('sw-tooltip');
    if (!tip) return;
    tip.classList.add('show');
    setTimeout(function () { tip.classList.remove('show'); }, 3000);
  }
  function hideTooltipForever() {
    var tip = document.getElementById('sw-tooltip');
    if (tip) { tip.classList.remove('show'); tip.style.display = 'none'; }
  }

  function syncVis() {
    var btn = document.getElementById('sw-btn'), m = document.getElementById('tabMypage');
    var on = !m || m.style.display !== 'none';
    if (btn) btn.style.display = on ? 'flex' : 'none';
    if (!on && _open) closePanel();
  }

  // ── 초기화 ──
  function init() {
    buildUI();
    adjustPosition();
    setInterval(adjustPosition, 2000);
    var uid = getUserId();
    if (uid) {
      loadMessages(); // 배지 업데이트용 초기 로드
      setInterval(function () { if (!_open) loadMessages(); }, 60000);
    }
    // 12-22: 말풍선은 첫 화면 상담사 카드를 가려서 없앰. 단추는 마이페이지 탭에서만 보인다(답장이 오면 아래 마이페이지 점으로 알림)
    hideTooltipForever();
    syncVis();
    if (typeof window.switchTab === 'function' && !window.switchTab._sw) {
      var o = window.switchTab;
      window.switchTab = function () { var r = o.apply(this, arguments); syncVis(); return r; };
      window.switchTab._sw = 1;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else setTimeout(init, 800);
})();
