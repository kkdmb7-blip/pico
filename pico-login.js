/* pico-login.js — 로그인 막힌 곳에서 '로그인이 필요합니다'로 끝내지 않고, 카카오로 시작한 뒤 같은 화면으로 돌아오게 (2026-12-22)
 *  picoLogin('무엇을 하려면')  아래에서 올라오는 작은 창 → [카카오로 시작하기] → 홈에서 로그인 → 이 화면(주소 그대로)으로 돌아온다
 *  돌아오는 길은 index.html 의 pico_after_login (같은 사이트 경로만 허용)
 */
(function () {
  'use strict';
  function go() {
    try { localStorage.setItem('pico_after_login', location.pathname + location.search); } catch (e) {}
    location.href = '/index.html?kakao_login=1';
  }
  window.picoLoginGo = go;
  window.picoLogin = function (what) {
    var old = document.getElementById('picoLoginSheet'); if (old) old.remove();
    var ov = document.createElement('div');
    ov.id = 'picoLoginSheet';
    ov.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;';
    ov.innerHTML = '<div style="width:100%;max-width:440px;background:#1a1e2b;border:1px solid rgba(201,164,92,.3);border-bottom:0;border-radius:18px 18px 0 0;padding:22px 20px calc(20px + env(safe-area-inset-bottom));text-align:center;font-family:\'Pretendard Variable\',Pretendard,-apple-system,sans-serif;color:#ece4d2;box-sizing:border-box">'
      + '<div style="font-family:PicoSerif,\'Noto Serif KR\',serif;font-size:18px;font-weight:700;margin-bottom:6px;word-break:keep-all">' + (what ? String(what).replace(/[<>&]/g, '') + '<br>' : '') + '카카오로 시작하면 바로 이어져요</div>'
      + '<div style="font-size:13px;color:#a59d8c;margin-bottom:16px;word-break:keep-all">가입은 카카오 한 번이면 끝나요. 끝나면 이 화면으로 돌아와요.</div>'
      + '<button type="button" data-go style="width:100%;height:48px;border-radius:12px;background:rgba(254, 229, 0, 0.09);border:1px solid rgba(254, 229, 0, 0.34);color:#f1e3a6;font-size:15px;font-weight:700;font-family:inherit;cursor:pointer">카카오로 시작하기</button>'
      + '<button type="button" data-x style="margin-top:10px;background:none;border:0;color:#7d7668;font-size:13px;font-family:inherit;cursor:pointer;padding:6px 12px">나중에</button></div>';
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.hasAttribute('data-x')) ov.remove(); if (e.target.hasAttribute('data-go')) go(); });
    document.body.appendChild(ov);
  };
})();
