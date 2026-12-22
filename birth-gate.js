/* birth-gate.js — 생일 없이 바로 들어온 손님에게 오류 대신 생일 입력칸 (2026-12-22)
 *  PicoBirthGate.redirectFromProfile()  저장된 생일(pico_profile)이 있으면 그 값으로 주소를 바꿔 다시 연다 → true
 *  PicoBirthGate.mount(el, {title, sub, btn})  el 자리에 입력칸을 그린다. 누르면 pico_profile 저장 + 주소에 생일 붙여 다시 연다
 */
(function () {
  'use strict';
  function prof() { try { var p = JSON.parse(localStorage.getItem('pico_profile') || 'null'); return p && p.year && p.month && p.day ? p : null; } catch (e) { return null; } }
  function toParams(p) {
    var q = new URLSearchParams(location.search);
    q.set('year', p.year); q.set('month', p.month); q.set('day', p.day);
    if (p.hour != null && p.hour !== 'unknown' && p.hour !== '') q.set('hour', p.hour); else q.delete('hour');
    q.set('minute', p.minute || 0);
    q.set('gender', p.gender === 'F' || p.gender === 'female' ? 'female' : 'male');
    if (p.name && p.name !== '게스트') q.set('name', p.name);
    return q.toString();
  }
  function go(p) { location.replace(location.pathname + '?' + toParams(p) + location.hash); }

  function css() {
    if (document.getElementById('pbg-css')) return;
    var s = document.createElement('style'); s.id = 'pbg-css';
    s.textContent =
      '.pbg{max-width:420px;margin:8px auto 24px;padding:22px 18px;background:#1a1e2b;border:1px solid rgba(201,164,92,.22);border-radius:18px;text-align:left;font-family:"Pretendard Variable",Pretendard,-apple-system,sans-serif;color:#ece4d2;box-sizing:border-box}' +
      '.pbg h3{font-family:"PicoSerif","Noto Serif KR",serif;font-size:19px;font-weight:700;margin:0 0 6px;line-height:1.4;color:#ece4d2;word-break:keep-all}' +
      '.pbg p{font-size:13px;color:#a59d8c;margin:0 0 16px;line-height:1.6;word-break:keep-all}' +
      '.pbg label{display:block;font-size:12.5px;font-weight:600;color:#a59d8c;margin:12px 0 6px}' +
      '.pbg .row{display:flex;gap:6px}' +
      '.pbg select{flex:1;min-width:0;height:44px;padding:0 8px;background:#12151f;border:1px solid rgba(201,164,92,.28);border-radius:10px;color:#ece4d2;font-size:14px;font-family:inherit}' +
      '.pbg .g{flex:1;height:44px;background:none;border:1px solid rgba(201,164,92,.28);border-radius:10px;color:#a59d8c;font-size:14px;font-family:inherit;cursor:pointer}' +
      '.pbg .g.on{border-color:#c9a45c;color:#ece4d2;font-weight:700;background:rgba(201,164,92,.08)}' +
      '.pbg .go{display:block;width:100%;height:48px;margin-top:18px;background:rgba(201,164,92,.1);border:1px solid rgba(201,164,92,.5);border-radius:12px;color:#e9d9b0;font-size:15px;font-weight:700;font-family:inherit;cursor:pointer}' +
      '.pbg .note{font-size:11.5px;color:#7d7668;margin-top:10px;text-align:center}' +
      '.pbg .err{color:#e08a7a;font-size:12.5px;margin-top:8px;display:none}';
    document.head.appendChild(s);
  }
  function opts(a, b, sel, unit) { var h = ''; for (var i = a; b >= a ? i <= b : i >= b; i += b >= a ? 1 : -1) h += '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + i + unit + '</option>'; return h; }

  function mount(el, o) {
    if (!el) return;
    o = o || {}; css();
    var now = new Date().getFullYear(), g = 'F';
    el.innerHTML = '<div class="pbg">' +
      '<h3>' + (o.title || '생일을 알려 주세요') + '</h3>' +
      '<p>' + (o.sub || '생일만 넣으면 바로 보여 드려요. 이 폰에만 저장돼요.') + '</p>' +
      '<label>생년월일 (양력)</label><div class="row">' +
      '<select data-k="y"><option value="">년</option>' + opts(now, 1930, 0, '년') + '</select>' +
      '<select data-k="m"><option value="">월</option>' + opts(1, 12, 0, '월') + '</select>' +
      '<select data-k="d"><option value="">일</option>' + opts(1, 31, 0, '일') + '</select></div>' +
      '<label>태어난 시간 <span style="font-weight:400">(몰라도 괜찮아요)</span></label><div class="row">' +
      '<select data-k="h"><option value="unknown">모름</option>' + opts(0, 23, -1, '시') + '</select></div>' +
      '<label>성별</label><div class="row"><button type="button" class="g on" data-g="F">여성</button><button type="button" class="g" data-g="M">남성</button></div>' +
      '<div class="err"></div>' +
      '<button type="button" class="go">' + (o.btn || '보기') + '</button>' +
      '<div class="note">회원가입 없이 바로 볼 수 있어요</div></div>';
    var box = el.firstChild, q = function (k) { return box.querySelector('[data-k="' + k + '"]'); };
    box.querySelectorAll('.g').forEach(function (b) { b.onclick = function () { g = b.getAttribute('data-g'); box.querySelectorAll('.g').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    box.querySelector('.go').onclick = function () {
      var y = +q('y').value, m = +q('m').value, d = +q('d').value, h = q('h').value, er = box.querySelector('.err');
      if (!y || !m || !d) { er.textContent = '생년월일을 모두 골라 주세요.'; er.style.display = 'block'; return; }
      var p = prof() || {};
      p.year = y; p.month = m; p.day = d; p.hour = h === 'unknown' ? 'unknown' : +h; p.minute = 0; p.gender = g;
      if (!p.name) p.name = '게스트';
      try { localStorage.setItem('pico_profile', JSON.stringify(p)); } catch (e) {}
      go(p);
    };
  }

  // 태어난 시간을 모를 때 결과 위에 붙이는 안내 (점성술·베딕·자미두수는 시간이 있어야 정확하다)
  function hourNote(after, text) {
    if (!after || document.querySelector('.pbg-hour')) return;
    var d = document.createElement('div'); d.className = 'pbg-hour'; d.textContent = text;
    d.style.cssText = 'max-width:480px;margin:12px auto;padding:10px 14px;box-sizing:border-box;border:1px solid rgba(201,164,92,.4);border-radius:12px;background:#1a1e2b;color:#d8cfbb;font-size:13px;line-height:1.6;text-align:left;word-break:keep-all';
    after.insertAdjacentElement('afterend', d);
  }

  window.PicoBirthGate = {
    hourNote: hourNote,
    profile: prof,
    redirectFromProfile: function () { var p = prof(); if (!p) return false; go(p); return true; },
    mount: mount
  };
})();
