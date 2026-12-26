// 로그인 증표 (2026-12-26) — 내 자료·오브를 여는 요청에 카카오가 확인한 증표를 붙인다.
// 화면마다 호출 코드를 고치지 않도록 fetch 를 감싼다. orb-ticket.js 보다 먼저 불러야 한다.
// 증표가 없거나 풀렸으면 아래쪽에 '다시 로그인' 띠를 한 번 띄운다. 증표는 30일, 쓰는 동안은 저절로 새로 받는다.
// 포르투나(memox)에도 같은 파일이 있다 — 고치면 둘 다.
(function () {
  if (window.picoLoginKey) return;
  var KEY = 'pico_session', DAY = 86400000, W = 'https://fortuna.kkdmb7.workers.dev';
  var MEMOX = /github\.io$/.test(location.hostname);
  var NEED = /^https:\/\/(fortuna\.kkdmb7\.workers\.dev\/(me\/|diary|push-sub|profiles|analysis-history(\?|$))|fortuna-silk\.vercel\.app\/api\/(chat|messages|save-context|save-profile|resolve-user|support|push|daily-fortune|report)(\?|$))/;
  var orig = window.fetch.bind(window), shown = false;

  function read() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function token() { var s = read(); return s && s.token && Date.now() - (s.at || 0) < 30 * DAY ? s.token : ''; }
  function save(j) { try { localStorage.setItem(KEY, JSON.stringify({ token: j.token, uid: j.uid, at: Date.now() })); } catch (e) {} }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }
  function user() { try { return JSON.parse(localStorage.getItem(MEMOX ? 'fortuna_kakao_user' : 'pico_user') || 'null'); } catch (e) { return null; } }

  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (typeof input !== 'string' || !NEED.test(url)) return orig(input, init);
    var t = token(), o = Object.assign({}, init || {});
    var h = new Headers(o.headers || {});
    if (t && !h.has('Authorization')) { h.set('Authorization', 'Bearer ' + t); o.headers = h; }
    return orig(input, o).then(function (res) {
      if (res.status === 401) res.clone().json().then(function (j) {
        if (!j || j.error !== 'need_login') return;
        if (t && t === token()) clear();
        if (o.method && o.method !== 'GET' && !document.getElementById('loginKeyBar')) shown = false;   // [나중에] 뒤에도 무언가를 누르면 다시 안내
        ask();
      }).catch(function () {});
      return res;
    });
  };

  function login() {
    if (MEMOX) {
      location.href = 'https://kauth.kakao.com/oauth/authorize?client_id=51b4f87ad9cfd6312c176ad34eb62025&redirect_uri=' + encodeURIComponent('https://kkdmb7-blip.github.io/memox/kakao-callback.html') + '&response_type=code&scope=profile_nickname,account_email';
      return;
    }
    var p = location.pathname;
    try { if (/^\/[a-z0-9\-]+\.html$/i.test(p) && p !== '/index.html') localStorage.setItem('pico_after_login', p + location.search); } catch (e) {}
    location.href = '/index.html?kakao_login=1';
  }

  // 로그인한 적 있는 사람에게만. 처음 온 손님에게는 띄우지 않는다
  function ask() {
    if (shown || !user() || token() || /[?&]code=/.test(location.search)) return;
    shown = true;
    var go = function () {
      var d = document.createElement('div');
      d.id = 'loginKeyBar';
      d.setAttribute('role', 'status');
      d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:9998;max-width:440px;margin:0 auto;padding:14px 16px;border-radius:14px;box-sizing:border-box;box-shadow:0 8px 28px rgba(0,0,0,.45);font-size:14px;line-height:1.6;word-break:keep-all;'
        + (MEMOX ? 'background:#1a1a2e;border:1px solid #2a2a45;color:#f0f0f0;' : 'background:#1a1e2b;border:1px solid rgba(201,164,92,.4);color:#ece4d2;');
      d.innerHTML = '<div>내 기록을 안전하게 지키려고 로그인을 한 번만 다시 부탁드려요. Orb와 기록은 그대로 있어요.</div>'
        + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px;">'
        + '<button type="button" data-x style="min-height:44px;padding:0 14px;border-radius:10px;border:0;background:none;color:inherit;opacity:.75;font:inherit;white-space:nowrap;cursor:pointer;">나중에</button>'
        + '<button type="button" data-go style="min-height:44px;padding:0 16px;border-radius:10px;border:0;background:#fee500;color:#191600;font:inherit;font-weight:700;white-space:nowrap;cursor:pointer;">카카오로 다시 로그인</button></div>';
      d.querySelector('[data-x]').onclick = function () { d.remove(); };
      d.querySelector('[data-go]').onclick = login;
      document.body.appendChild(d);
    };
    if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
  }

  // 로그인 직후: 증표 받기. proof 는 카카오 로그인 때 서버가 준 것
  function start(proof) {
    return orig(W + '/auth/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ proof: proof }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j || !j.token) throw new Error((j && j.error) || 'no_session'); save(j); var b = document.getElementById('loginKeyBar'); if (b) b.remove(); return j; });
  }

  window.picoLoginKey = { token: token, start: start, clear: clear, ask: ask, login: login };

  // 일주일 넘은 증표는 새로 받는다
  var s = read();
  if (s && token() && Date.now() - (s.at || 0) > 7 * DAY) {
    orig(W + '/auth/renew', { method: 'POST', headers: { Authorization: 'Bearer ' + s.token } })
      .then(function (r) { if (r.status === 401) { clear(); ask(); return null; } return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.token) save(j); }).catch(function () {});
  }
  // 로그인한 사람인데 증표가 없으면(예전에 로그인한 분) 안내. 번호가 바뀐 분은 증표의 번호로 맞춘다
  setTimeout(function () {
    var u = user(); s = read();
    if (u && !token()) ask();
    else if (u && !MEMOX && s && s.uid && u.id && u.id !== s.uid) { u.id = s.uid; try { localStorage.setItem('pico_user', JSON.stringify(u)); } catch (e) {} }
  }, 2500);
})();
