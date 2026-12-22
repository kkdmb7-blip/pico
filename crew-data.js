/* crew.html "우리 단톡방 케미" 의 글과 계산 (2026-12-22). 그림·유형 이름은 me-data.js 의 TYPES 를 같이 쓴다.
   원칙: 놀릴 수는 있어도 상처가 되면 안 된다 — '제일 안 맞는 사람', 순위, 꼴찌는 넣지 않는다. */
window.CREW = (function () {
  // 기운 다섯: 0 나 · 1 표현 · 2 돈 · 3 책임 · 4 생각.  [어느 기운, 많을수록(+1)/적을수록(-1), 이름, 한마디]
  var ROLES = [
    [1, 1, '정적을 못 참는 사람', '3초만 조용해도 먼저 말을 꺼내요'],
    [1, -1, '속으로 답장한 사람', '답장은 했어요. 마음속으로요'],
    [3, 1, '약속 잡는 사람', '이 사람이 없으면 "언제 한번 보자"로 끝나요'],
    [3, -1, '"나 출발했어" 하는 사람', '아직 집이에요'],
    [2, 1, '정산 요정', '계산이 끝나기도 전에 1인당 얼마인지 알아요'],
    [2, -1, '"이거 사자" 하는 사람', '필요한지는 사고 나서 생각해요'],
    [4, 1, '후기 다 찾아본 사람', '별점 4.3 밑으로는 안 가요'],
    [4, -1, '갑자기 여행 가자는 사람', '계획은 없고 진심이에요'],
    [0, 1, '메뉴 정해 주는 사람', '"아무거나"를 들으면 3초 안에 정해요'],
    [0, -1, '"난 다 좋아" 하는 사람', '사실 먹고 싶은 게 있었어요']
  ];
  var CARE = [3, 5, 9, 1], CARE_ROLE = ['고민 상담소', '새벽 두 시에도 읽어 줘요'], SHINE = [2, 0, 8], SHINE_ROLE = ['"일단 모여" 하는 사람', '왜 모이는지는 모여서 정해요'];
  var MID = [26, 16, 16, 16, 16], WID = [12, 11, 11, 11, 10];   // me-data.js 의 경계(few·mid·many)를 가운데로
  function z(m, k) { return (m.v[k] - MID[k]) / WID[k]; }
  /* 역할은 겹치지 않게 — 가장 뚜렷한 사람부터 하나씩 */
  function roles(ms) {
    var all = [];
    ms.forEach(function (m, i) {
      var h = ((m.stem * 7 + m.branch * 5) % 10) / 100;   // 같은 값일 때 순서가 흔들리지 않게
      ROLES.forEach(function (r, j) { all.push([z(m, r[0]) * r[1] + h, i, j]); });
      all.push([(CARE.indexOf(m.stem) >= 0 ? 1.05 : -1) + h, i, 10]); all.push([(SHINE.indexOf(m.stem) >= 0 ? .95 : -1) + h, i, 11]);
    });
    all.sort(function (a, b) { return b[0] - a[0] || a[1] - b[1] || a[2] - b[2]; });
    var got = {}, used = {};
    all.forEach(function (x) { if (got[x[1]] == null && !used[x[2]]) { got[x[1]] = x[2]; used[x[2]] = 1; } });
    return ms.map(function (m, i) { var j = got[i]; return j === 10 ? CARE_ROLE : j === 11 ? SHINE_ROLE : [ROLES[j][2], ROLES[j][3]]; });
  }
  function rel(a, b) {
    var x = a >> 1, y = b >> 1;
    return Math.abs(a - b) === 5 ? 'hap' : x === y ? 'same' : { 1: 'give', 4: 'take', 2: 'lead', 3: 'led' }[(y - x + 5) % 5];
  }
  var HAP = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
  function score(a, b) {
    var s = { hap: 5, give: 3, take: 3, same: 2.5, lead: 2, led: 2 }[rel(a.stem, b.stem)];
    if (HAP[a.branch] === b.branch) s += 2; else if (a.branch !== b.branch && a.branch % 4 === b.branch % 4) s += 1.5;
    return s;
  }
  /* 두 사람 사이를 제3자가 읽는 말 (A, B 별명 자리) */
  var PAIR = {
    hap: '한 명이 말을 꺼내면 한 명이 끝내 줘요. 둘이 있으면 시간이 빨리 가요.',
    same: '웃음 터지는 지점이 같아요. 눈만 마주쳐도 끝나요.',
    give: '{A}이(가) 챙기고 {B}은(는) 잘 받아요. 둘 다 편해요.',
    take: '{B}이(가) 챙기고 {A}은(는) 잘 받아요. 둘 다 편해요.',
    lead: '{A}이(가) 정하면 {B}은(는) 따라가요. 그래서 일이 빨라요.',
    led: '{B}이(가) 정하면 {A}은(는) 따라가요. 그래서 일이 빨라요.'
  };
  function josa(t) { return t.replace(/(\S)(이\(가\)|은\(는\)|과\(와\))/g, function (_, c, j) { var k = c.charCodeAt(0) - 44032, b = k >= 0 && k < 11172 ? k % 28 > 0 : /[lmnrLMNR136780]/.test(c); return c + { '이(가)': b ? '이' : '가', '은(는)': b ? '은' : '는', '과(와)': b ? '과' : '와' }[j]; }); }
  function pairs(ms) {
    var out = [];
    for (var i = 0; i < ms.length; i++) for (var j = i + 1; j < ms.length; j++) out.push({ a: i, b: j, s: score(ms[i], ms[j]), r: rel(ms[i].stem, ms[j].stem) });
    return out.sort(function (x, y) { return y.s - x.s || x.a - y.a || x.b - y.b; });
  }
  function pairText(ms, p) { return josa(PAIR[p.r].replace(/\{A\}/g, ms[p.a].nick).replace(/\{B\}/g, ms[p.b].nick)); }
  /* 풀어 주는 사람: 다른 사람들과 주고받는(생) 사이가 가장 많은 사람 */
  function healer(ms) {
    var best = 0, bs = -1;
    ms.forEach(function (m, i) { var n = 0; ms.forEach(function (o, j) { if (i !== j) { var r = rel(m.stem, o.stem); n += r === 'give' ? 1.2 : r === 'take' ? 1 : r === 'hap' ? .8 : 0; } }); if (n > bs) { bs = n; best = i; } });
    return best;
  }
  var TOP = ['다들 하고 싶은 건 뚜렷한데', '말은 쉬지 않고 하는데', '맛집이랑 할인은 다 꿰고 있는데', '한번 정한 약속은 꼭 지키는데', '계획은 완벽하게 짜는데'];
  var LOW = ['메뉴는 늘 "아무거나"인 방', '서운한 건 아무도 말 안 하는 방', '모이면 꼭 예산을 넘기는 방', '언제 볼지는 아직도 안 정한 방', '막상 가면 계획대로 안 하는 방'];
  function line(ms) {
    var a = [0, 1, 2, 3, 4].map(function (k) { return ms.reduce(function (s, m) { return s + z(m, k); }, 0) / ms.length; });
    var t = a.indexOf(Math.max.apply(0, a)), l = a.indexOf(Math.min.apply(0, a));
    return [TOP[t], LOW[l === t ? (t + 1) % 5 : l]];
  }
  return { roles: roles, pairs: pairs, pairText: pairText, healer: healer, line: line, rel: rel, josa: josa, ROLE_N: 12 };
})();
