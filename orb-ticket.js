// Orb 사용권(orb_ticket) 자동 처리 — 2026-12-08
// 서버가 유료 차감 때 '사용권'을 주고, 이어지는 무료 AI 단계(skip_orb)와 자동 환불은 이 사용권이 있어야 한다.
// 화면마다 호출 코드를 고치지 않도록 fetch 를 감싸서:
//   1) 유료 차감 응답(orb_override 채팅 / Worker /me/orb-deduct)에서 사용권을 받아 저장
//   2) skip_orb 요청·환불 요청에 저장된 사용권을 붙임
//   3) 사용권이 만료·소진(402 ticket_invalid)이면 사용권 없이 한 번 다시 보냄(하루 무료 한도 안에서)
// memox(포르투나 채팅 앱)에도 같은 코드가 들어 있다 — 고치면 둘 다.
(function () {
  if (window.__orbTicketInstalled) return;
  window.__orbTicketInstalled = true;
  var KEY = 'orb_ticket_v1';
  var TTL = 2 * 60 * 60 * 1000;
  var origFetch = window.fetch.bind(window);

  function save(t, u) {
    if (!t) return;
    try { sessionStorage.setItem(KEY, JSON.stringify({ t: t, u: String(u || ''), at: Date.now() })); } catch (e) {}
  }
  function load(u) {
    try {
      var o = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (!o || !o.t || Date.now() - o.at > TTL) return null;
      if (u && o.u && String(u) !== o.u) return null;
      return o.t;
    } catch (e) { return null; }
  }
  function clear() { try { sessionStorage.removeItem(KEY); } catch (e) {} }

  function kind(url) {
    if (/fortuna-silk\.vercel\.app\/api\/chat(\?|$)/.test(url)) return 'chat';
    if (/workers\.dev\/me\/orb-deduct/.test(url)) return 'deduct';
    if (/workers\.dev\/me\/orb-refund/.test(url)) return 'refund';
    return '';
  }

  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var k = kind(url);
    if (!k || !init || typeof init.body !== 'string') return origFetch(input, init);
    var body;
    try { body = JSON.parse(init.body); } catch (e) { return origFetch(input, init); }
    if (!body || typeof body !== 'object') return origFetch(input, init);

    var charged = k === 'deduct' || (k === 'chat' && body.orb_override !== undefined && body.skip_orb !== true);
    var attached = false;
    if ((k === 'chat' && body.skip_orb === true) || k === 'refund') {
      if (!body.orb_ticket) {
        var t = load(body.user_id);
        if (t) { body.orb_ticket = t; attached = true; }
      }
    }
    var init2 = Object.assign({}, init, { body: JSON.stringify(body) });

    return origFetch(input, init2).then(function (res) {
      if (charged && res.ok) {
        var h = res.headers && res.headers.get && res.headers.get('X-Orb-Ticket');
        if (h) { save(h, body.user_id); return res; }
        return res.clone().json().then(function (d) {
          if (d && d.orb_ticket) save(d.orb_ticket, body.user_id);
          return res;
        }).catch(function () { return res; });
      }
      if (k === 'chat' && res.status === 402 && attached) {
        // 사용권 만료·소진 → 사용권 없이 한 번 더 (하루 무료 한도 안에서)
        clear();
        delete body.orb_ticket;
        return origFetch(input, Object.assign({}, init, { body: JSON.stringify(body) }));
      }
      return res;
    });
  };
})();
