/**
 * qimen-now.js — '지금 이 시간 기문' (홈 카드 + qimen.html 첫 화면이 같이 쓴다)
 * 손님에게는 등급·한마디·방향·시간만 보인다. 한자와 포국은 qimen.html 의 '전문가용 포국'에만 있다.
 * 시간대는 서버와 같은 기준(한국시각 - 30분)이다.
 */
(function () {
  'use strict';
  var API = 'https://fortuna.kkdmb7.workers.dev';
  var JA = localStorage.getItem('pico_lang') === 'ja';
  var SCORE = { '生': 2, '開': 2, '休': 1, '景': 1, '傷': -1, '杜': -1, '驚': -1, '死': -2 };
  var DOOR_EL = { '生': '토', '傷': '목', '杜': '목', '景': '화', '死': '토', '開': '금', '驚': '금', '休': '수' };
  var STEM_EL = { 갑: '목', 을: '목', 병: '화', 정: '화', 무: '토', 기: '토', 경: '금', 신: '금', 임: '수', 계: '수' };
  var SAENG = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
  var GEUK = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
  var GOD = { '直符': 1, '太陰': 1, '六合': 1, '九地': 1, '九天': 1, '白虎': -1, '玄武': -1, '騰蛇': -1 };
  var RING = [1, 8, 3, 4, 9, 2, 7, 6]; // 북쪽부터 시계방향
  var DIR = JA ? { 1: '北', 8: '北東', 3: '東', 4: '南東', 9: '南', 2: '南西', 7: '西', 6: '北西' }
               : { 1: '북', 8: '북동', 3: '동', 4: '남동', 9: '남', 2: '남서', 7: '서', 6: '북서' };
  var G = JA ? ['休む時', '注意', '普通', '良い', 'とても良い'] : ['쉬어갈 때', '조심', '보통', '좋음', '아주 좋음'];
  var HEAD = JA ? ['大きな決断は少し先へ', '急がないほうが良い時です', 'いつも通りで大丈夫な時です', '気持ちよく動ける時です', '思いきって進めて良い時です']
                : ['큰 결정은 잠시 미뤄 두세요', '서두르지 않는 편이 좋아요', '하던 대로 하면 무난해요', '편하게 움직이기 좋아요', '마음먹은 일을 해 보세요'];
  var ACT = JA ? { '生': '始めること、契約', '開': '人に会う、提案', '休': '休む、体を整える', '景': '発表、勉強、書きもの', '傷': '運動、体を使うこと', '杜': '一人で考えをまとめる', '驚': '見直し、確認', '死': '片づけ、しめくくり' }
               : { '生': '새로 시작하기, 계약', '開': '사람 만나기, 제안하기', '休': '쉬기, 몸 돌보기', '景': '발표, 공부, 글쓰기', '傷': '운동, 몸 쓰는 일', '杜': '혼자 생각 정리하기', '驚': '한 번 더 확인하기', '死': '정리하기, 마무리하기' };
  var WARN = JA ? { '傷': '言い争いとけが', '杜': '無理に押し進めること', '驚': 'あわてて決めること', '死': '新しく始めること、大きな契約' }
                : { '傷': '말다툼과 다치는 일', '杜': '억지로 밀어붙이는 일', '驚': '급하게 정하는 일', '死': '새로 벌이는 일, 큰 계약' };
  var T = JA ? { me: '私に合わせた結果', all: 'みんな共通の結果', act: 'しやすいこと', warn: '気をつけること', dir: '良い方角', bad: '避けたい方角', next: '次の良い時間', none: 'この日はもうありません', now: '今', list: '今日の時間帯', past: '過ぎた時間も見る', add: '生年月日を入れると自分に合わせて見られます', side: '', free: '無料', fail: '結果を読み込めませんでした。', retry: 'もう一度', title: '今この時間', more: '見る', day: 'その日の時間帯' }
             : { me: '내 생일에 맞춘 결과', all: '누구에게나 같은 결과', act: '하기 좋은 일', warn: '조심할 일', dir: '좋은 방향', bad: '피할 방향', next: '다음 좋은 시간', none: '이날은 더 없어요', now: '지금', list: '오늘 시간대', past: '지난 시간도 보기', add: '생일을 넣으면 나에게 맞춰 보여드려요', side: '쪽', free: '무료', fail: '결과를 불러오지 못했어요.', retry: '다시 불러오기', title: '지금 이 시간', more: '보기', day: '그날 시간대' };

  // 문박(門迫): 문의 오행이 앉은 궁의 오행을 누르는 자리. 좋은 문은 힘을 못 쓰고 나쁜 문은 더 나빠진다
  var GONG_EL = { 1: '수', 8: '토', 3: '목', 4: '목', 9: '화', 2: '토', 7: '금', 6: '금' };
  function forced(door, g) { return GEUK[DOOR_EL[door]] === GONG_EL[g]; }
  function doorScore(door, g) { var s = SCORE[door] || 0; return !forced(door, g) ? s : s > 0 ? -0.5 : s - 1; }
  // 역마궁: 그 판의 지지(시가는 시지)로 찾는다. 申子辰→寅 巳酉丑→亥 寅午戌→申 亥卯未→巳. 일가 판에는 없다
  function horse(d) { var m = d.meta, z = m.시주 || m.월주 || m.년주; return z ? [8, 6, 2, 4]['자축인묘진사오미신유술해'.indexOf(z[1]) % 4] : 0; }
  function el(a, b) { return !a || !b || a === b ? 0 : SAENG[a] === b ? 1 : GEUK[a] === b ? -1 : 0; }
  function shiIdx(d) { return Math.floor((Math.floor(((d.getHours() * 60 + d.getMinutes() - 30 + 1440) % 1440) / 60) + 1) / 2) % 12; }
  // 23:30부터는 다음 날 자시다
  function shiDay(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); if (d.getHours() * 60 + d.getMinutes() >= 1410) x.setDate(x.getDate() + 1); return x; }
  function clock(h) {
    h = (h + 24) % 24; var a = h < 12, k = h % 12 || 12;
    return JA ? (a ? '午前' : '午後') + (h % 12) + ':30' : (a ? '오전 ' : '오후 ') + k + ':30';
  }
  function range(i) { var s = (i * 2 + 23) % 24, a = clock(s), b = clock(s + 2); var same = a.slice(0, 2) === b.slice(0, 2); return a + '~' + (same ? b.replace(/^(오전 |오후 |午前|午後)/, '') : b); }

  // 본명궁: 남 11-합, 여 4+합 (연도 숫자를 한 자리까지 더한 값). 입춘 전 생일은 전년도로 본다
  // yp: 서버가 준 년주(입춘 시각까지 따진 값). 전년 간지면 전년도다
  function gua(year, gender, yp) {
    var y = parseInt(year); if (yp === '갑을병정무기경신임계'[(y + 5) % 10] + '자축인묘진사오미신유술해'[(y + 7) % 12]) y--;
    while (y > 9) y = String(y).split('').reduce(function (a, c) { return a + +c; }, 0);
    var f = /^(f|여)/i.test(gender || ''), g = ((f ? y + 4 : 11 - y) - 1 + 9) % 9 + 1;
    return g === 5 ? (f ? 8 : 2) : g;
  }
  function myProfile() {
    try { var p = JSON.parse(localStorage.getItem('pico_profile')); return p && p.year && p.month && p.day ? p : null; } catch (e) { return null; }
  }
  // 생일 → { dayPillar, el, gong }. 일주·년주는 바뀌지 않으므로 한 번 받으면 '일주년주'로 저장해 둔다
  var _personP = {};   // 12-23: 같은 생일을 동시에 3번 묻던 것 → 한 번만
  function person(p) {
    if (!p) return Promise.resolve(null);
    var k = [p.year, p.month, p.day, p.hour, p.minute || 0, p.gender].join('_');
    if (!_personP[k]) _personP[k] = person0(p).catch(function (e) { delete _personP[k]; throw e; });
    return _personP[k];
  }
  async function person0(p) {
    var hour = p.hour == null || p.hour === '' || p.hour === 'unknown' ? 12 : p.hour;
    var key = 'pico_qmday_' + [p.year, p.month, p.day, hour, p.minute || 0].join('_'), dp = localStorage.getItem(key);
    if (!dp || dp.length < 4) {
      var r = await fetch(API + '/saju-test?' + new URLSearchParams({ year: p.year, month: p.month, day: p.day, hour: hour, minute: p.minute || 0, gender: /^(f|여)/i.test(p.gender || '') ? 'female' : 'male' }));
      var d = await r.json(); var ps = d.summary && d.summary.pillars;
      if (!ps || !ps.day || !ps.year) return null;
      dp = ps.day + ps.year;
      try { localStorage.setItem(key, dp); } catch (e) {}
    }
    return { dayPillar: dp.slice(0, 2), el: STEM_EL[dp[0]], gong: gua(p.year, p.gender, dp.slice(2)) };
  }
  async function day(date) {
    var r = await fetch(API + '/qimen?' + new URLSearchParams({ year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(), day12: 1 }));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    var d = await r.json(); if (!Array.isArray(d.list) || d.list.length !== 12) throw new Error('list');
    return d.list;
  }
  // 등급 0~4. 내 생일이 있으면 내 자리(본명궁)의 문을, 없으면 이 시간의 중심 자리 문을 본다
  function read(d, me) {
    var door = d.palaces[String(me ? me.gong : d.직부궁)].팔문;
    var t = (SCORE[d.직사문] || 0) + (SCORE[door] || 0);
    if (me) { var m = d.meta, st = m.시주 || m.월주 || m.년주 || m.일주 || ''; t += el(DOOR_EL[d.직사문], me.el) + el(STEM_EL[st[0]], me.el); }
    var dirs = RING.map(function (g) { var p = d.palaces[String(g)]; return { g: g, s: doorScore(p.팔문, g) * 2 + (GOD[p.팔신] || 0) }; });
    var up = dirs.slice().sort(function (a, b) { return b.s - a.s; });
    return { grade: t >= 4 ? 4 : t >= 2 ? 3 : t >= -1 ? 2 : t >= -3 ? 1 : 0, door: door, good: [up[0].g, up[1].g], bad: up[7].g };
  }

  function dial(r) {
    var s = '<svg class="qn-dial" viewBox="0 0 200 200" role="img" aria-label="' + T.dir + ' ' + DIR[r.good[0]] + '">'
      + '<circle cx="100" cy="100" r="74" class="qn-ring"/><circle cx="100" cy="100" r="46" class="qn-ring2"/>';
    RING.forEach(function (g, i) {
      var a = (i * 45 - 90) * Math.PI / 180, x = 100 + 74 * Math.cos(a), y = 100 + 74 * Math.sin(a);
      var c = g === r.good[0] ? 'g1' : g === r.good[1] ? 'g2' : g === r.bad ? 'b' : '';
      if (c === 'g1') s += '<path class="qn-needle" d="M' + (100 + 9 * Math.cos(a + 1.57)) + ' ' + (100 + 9 * Math.sin(a + 1.57)) + ' L' + (100 + 50 * Math.cos(a)) + ' ' + (100 + 50 * Math.sin(a)) + ' L' + (100 + 9 * Math.cos(a - 1.57)) + ' ' + (100 + 9 * Math.sin(a - 1.57)) + ' Z"/>';
      s += '<circle cx="' + x + '" cy="' + y + '" r="' + (c ? 20 : 17) + '" class="qn-pt ' + c + '"/><text x="' + x + '" y="' + (y + 4.5) + '" class="qn-tx ' + c + '">' + DIR[g] + '</text>';
    });
    return s + '<circle cx="100" cy="100" r="6" class="qn-hub"/></svg>';
  }

  function css() {
    if (document.getElementById('qn-css')) return;
    var s = document.createElement('style'); s.id = 'qn-css';
    s.textContent = '.qn-card{background:#1a1e2b;border:1px solid rgba(201,164,92,.38);border-radius:18px;padding:22px 20px;color:#ece4d2;position:relative;z-index:1}'
      + '.qn-top{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;color:#a59d8c;white-space:nowrap}'
      + '.qn-g{display:inline-block;font-size:13px;font-weight:700;padding:4px 12px;border-radius:20px;border:1px solid rgba(201,164,92,.35);color:#c9bfa9;white-space:nowrap}'
      + '.qn-g4{background:#c9a45c;border-color:#c9a45c;color:#1a1408}.qn-g3{border-color:#c9a45c;color:#e9d9b0;background:rgba(201,164,92,.16)}.qn-g1,.qn-g0{border-color:rgba(232,130,111,.45);color:#e8a090}'
      + '.qn-head{font-family:"PicoSerif","Noto Serif KR",serif;font-size:22px;line-height:1.45;font-weight:700;color:#e9d9b0;margin:16px 0 4px;word-break:keep-all}'
      + '.qn-who{font-size:12px;color:#a59d8c}.qn-who a{color:#e2b979}'
      + '.qn-dial{display:block;width:min(230px,72%);margin:16px auto 10px}'
      + '.qn-ring,.qn-ring2{fill:none;stroke:rgba(201,164,92,.28)}.qn-ring2{stroke:rgba(201,164,92,.14)}.qn-needle{fill:#c9a45c}.qn-hub{fill:#1a1e2b;stroke:#c9a45c;stroke-width:2}'
      + '.qn-pt{fill:#1a1e2b;stroke:rgba(201,164,92,.22)}.qn-pt.g1{fill:#c9a45c;stroke:#c9a45c}.qn-pt.g2{stroke:#c9a45c;stroke-width:1.5}.qn-pt.b{stroke:rgba(232,130,111,.6)}'
      + '.qn-tx{font-size:12px;text-anchor:middle;fill:#8d8676}.qn-tx.g1{fill:#1a1408;font-weight:700}.qn-tx.g2{fill:#e9d9b0;font-weight:700}.qn-tx.b{fill:#e8a090}'
      + '.qn-rows{margin:0}.qn-row{display:flex;gap:12px;padding:11px 0;border-top:1px solid rgba(201,164,92,.14);font-size:14.5px;line-height:1.5}.qn-row dt{flex:0 0 86px;color:#a59d8c;font-size:13px;line-height:1.7;white-space:nowrap}.qn-row dd{margin:0;flex:1;color:#ece4d2;word-break:keep-all}.qn-row dd b{color:#e9d9b0}'
      + '.qn-sec{display:flex;align-items:baseline;justify-content:space-between;margin:26px 2px 10px;font-size:15px;font-weight:700;color:#e9d9b0}.qn-sec button{background:none;border:0;color:#a59d8c;font:inherit;font-size:12.5px;font-weight:400;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:6px 0}'
      + '.qn-list{border:1px solid rgba(201,164,92,.22);border-radius:16px;background:#1a1e2b;padding:2px 16px;position:relative;z-index:1}'
      + '.qn-li{display:flex;align-items:center;gap:10px;padding:11px 0;border-top:1px solid rgba(201,164,92,.12);font-size:13.5px}.qn-li:first-child,.qn-li.first{border-top:0}.qn-li time{flex:1;color:#c9bfa9;white-space:nowrap}.qn-li.now time{color:#e9d9b0;font-weight:700}.qn-li.past{opacity:.5}.qn-li .qn-g{font-size:12px;padding:3px 10px}'
      + '.qn-home{display:block;width:100%;text-align:left;font:inherit;cursor:pointer;text-decoration:none;box-sizing:border-box;padding:16px 18px}.qn-home .qn-head{font-size:18px;margin:10px 0 8px}.qn-line{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;font-size:13px;line-height:1.7;color:#c9bfa9}.qn-go{color:#e2b979;font-weight:700;white-space:nowrap}'
      + '.qn-week{display:flex;gap:5px;margin-bottom:16px}.qn-day{flex:1;min-width:0;background:none;border:1px solid transparent;border-radius:10px;padding:6px 0;font:inherit;color:#a59d8c;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px}.qn-day.on{border-color:rgba(201,164,92,.5);color:#e9d9b0}.qn-day b{font-size:12px;font-weight:600;white-space:nowrap}.qn-day span{font-size:12px}'
      + '.qn-day i{width:8px;border-radius:4px;height:46px;background:linear-gradient(to top,#c9a45c var(--h),rgba(201,164,92,.14) var(--h))}.qn-day.h0{--h:12%}.qn-day.h1{--h:30%}.qn-day.h2{--h:52%}.qn-day.h3{--h:76%}.qn-day.h4{--h:100%}.qn-day.h0 i,.qn-day.h1 i{background:linear-gradient(to top,#b8705f var(--h),rgba(201,164,92,.14) var(--h))}'
      + '.qn-wd{font-size:16px;font-weight:700;color:#e9d9b0;margin:8px 0 6px;word-break:keep-all}'
      + '.qn-msg{text-align:center;color:#a59d8c;font-size:14px;padding:28px 0}.qn-msg button{margin-left:8px;background:none;border:1px solid rgba(201,164,92,.5);border-radius:10px;color:#e9d9b0;padding:6px 12px;font:inherit;cursor:pointer}';
    document.head.appendChild(s);
  }
  function nextGood(list, me, cur) {
    for (var i = cur + 1; i < 12; i++) { var r = read(list[i], me); if (r.grade >= 3) return i; }
    return -1;
  }

  /* 첫 화면. opts: { at:Date(없으면 지금), who:생일(없으면 저장된 프로필), title } — 결과로 { me, data } 를 돌려준다 */
  async function render(box, opts) {
    css(); opts = opts || {};
    var isNow = !opts.at, at = opts.at || new Date(), cur = shiIdx(at), d0 = shiDay(at);
    var who = opts.who || myProfile(), turn = box._turn = (box._turn || 0) + 1;
    if (!box.firstChild) box.innerHTML = '<div class="qn-card"><div class="qn-msg">' + (JA ? '読み込み中…' : '불러오는 중…') + '</div></div>';
    try {
      var got = await Promise.all([day(d0), person(who)]);
      if (turn !== box._turn) return null;   // 그 사이 다른 날짜를 눌렀으면 버린다
      var list = got[0], me = got[1], d = list[cur], r = read(d, me), nx = nextGood(list, me, cur);
      // 12-23: 밤에는 '이날은 더 없어요'만 나오던 것 → 다음 날 첫 좋은 시간
      var nxTxt = nx < 0 ? T.none : range(nx);
      if (nx < 0 && isNow) {
        try {
          var d1 = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + 1), l1 = await day(d1);
          if (turn !== box._turn) return null;
          nxTxt = JA ? '明日までありません' : '내일까지는 없어요';
          for (var j = 0; j < 12; j++) if (read(l1[j], me).grade >= 3) { nxTxt = (j === 0 ? (JA ? '今夜 ' : '오늘 밤 ') : (JA ? '明日 ' : '내일 ')) + range(j); break; }
        } catch (e2) {}
      }
      var md = JA ? (d0.getMonth() + 1) + '月' + d0.getDate() + '日' : (d0.getMonth() + 1) + '월 ' + d0.getDate() + '일';
      var h = '<div class="qn-card"><div class="qn-top"><span>' + (isNow ? '' : md + ' ') + range(cur) + '</span><span class="qn-g qn-g' + r.grade + '">' + G[r.grade] + '</span></div>'
        + '<div class="qn-head">' + HEAD[r.grade] + '</div>'
        + '<div class="qn-who">' + (me ? T.me : '<a href="/?edit=birth" onclick="return QimenNow.addBirth()">' + T.add + '</a>') + '</div>'
        + dial(r) + '<dl class="qn-rows">'
        + '<div class="qn-row"><dt>' + T.dir + '</dt><dd><b>' + DIR[r.good[0]] + T.side + '</b>, ' + DIR[r.good[1]] + T.side + '</dd></div>'
        + '<div class="qn-row"><dt>' + T.bad + '</dt><dd>' + DIR[r.bad] + T.side + '</dd></div>'
        + '<div class="qn-row"><dt>' + T.act + '</dt><dd>' + ACT[r.door] + '</dd></div>'
        + (WARN[r.door] ? '<div class="qn-row"><dt>' + T.warn + '</dt><dd>' + WARN[r.door] + '</dd></div>' : '')
        + '<div class="qn-row"><dt>' + T.next + '</dt><dd>' + nxTxt + '</dd></div></dl></div>'
        + '<div class="qn-sec"><span>' + (isNow ? T.list : T.day) + '</span>' + (isNow && cur > 0 ? '<button type="button">' + T.past + '</button>' : '') + '</div><div class="qn-list">';
      list.forEach(function (x, i) {
        var past = isNow && i < cur, q = read(x, me);
        h += '<div class="qn-li' + (past ? ' past' : '') + (i === cur ? ' now' : '') + (isNow && i === cur ? ' first' : '') + '"' + (past ? ' hidden style="display:none"' : '') + '><time>' + range(i) + (isNow && i === cur ? ' · ' + T.now : '') + '</time><span class="qn-g qn-g' + q.grade + '">' + G[q.grade] + '</span></div>';
      });
      box.innerHTML = h + '</div>';
      var b = box.querySelector('.qn-sec button');
      if (b) b.onclick = function () { box.querySelectorAll('.qn-li').forEach(function (n) { n.hidden = false; n.style.display = ''; n.classList.remove('first'); }); b.remove(); };
      return { me: me, data: d };
    } catch (e) {
      console.error('[qimen-now]', e);
      if (turn !== box._turn) return null;
      box.innerHTML = '<div class="qn-card"><div class="qn-msg">' + T.fail + '<button type="button">' + T.retry + '</button></div></div>';
      box.querySelector('button').onclick = function () { box.innerHTML = ''; render(box, opts); };
      return null;
    }
  }

  // 홈에 놓는 작은 카드 — 누르면 qimen.html
  async function home(box) {
    css();
    try {
      var at = new Date(), cur = shiIdx(at), got = await Promise.all([day(shiDay(at)), person(myProfile())]);
      var r = read(got[0][cur], got[1]), nx = nextGood(got[0], got[1], cur);
      var nxTxt = nx < 0 ? '' : range(nx);   // 12-23: 밤에는 다음 날 첫 좋은 시간
      if (nx < 0) { try { var l1 = await day(new Date(shiDay(at).getFullYear(), shiDay(at).getMonth(), shiDay(at).getDate() + 1)); for (var j = 0; j < 12; j++) if (read(l1[j], got[1]).grade >= 3) { nxTxt = (j === 0 ? (JA ? '今夜 ' : '오늘 밤 ') : (JA ? '明日 ' : '내일 ')) + range(j); break; } } catch (e2) {} }
      box.innerHTML = '<a class="qn-card qn-home" href="qimen.html"><div class="qn-top"><span>' + T.title + ' ' + range(cur) + '</span><span class="qn-g qn-g' + r.grade + '">' + G[r.grade] + '</span></div>'
        + '<div class="qn-head">' + HEAD[r.grade] + '</div><div class="qn-line"><span>' + T.dir + ' ' + DIR[r.good[0]] + T.side + (nxTxt ? '<br>' + T.next + ' ' + nxTxt : '') + '</span><span class="qn-go">' + T.free + ' ' + T.more + ' ›</span></div></a>';
      box.style.display = '';
    } catch (e) { console.error('[qimen-now home]', e); box.style.display = 'none'; }
  }
  // ── 날 단위 (일가기문: 팔문 + 태을구성 + 황도) ──
  var STAR = { '太乙': 1, '青龍': 1, '太陰': 1, '天乙': 1, '軒轅': 0, '招搖': 0, '攝提': -1, '天符': -1, '咸池': -1 };
  var BR = '자축인묘진사오미신유술해';
  async function days(date, n) {
    var r = await fetch(API + '/qimen?' + new URLSearchParams({ year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(), type: 'ilga', days: n }));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    var d = await r.json(); if (!Array.isArray(d.list) || d.list.length !== n) throw new Error('list');
    return d.list;
  }
  // 내 생일이 있으면 내 자리(본명궁)의 문·별, 없으면 그날 가운데 든 별. 여기에 황도일이면 더하고, 내 일지와 부딪히는 날이면 뺀다
  function dayRead(d, me) {
    var clash = !!me && (BR.indexOf(me.dayPillar[1]) + 6) % 12 === BR.indexOf(d.meta.일주[1]);
    var p = me ? d.palaces[String(me.gong)] : null, t = d.황도 ? 1 : -1;
    t += me ? SCORE[p.팔문] + STAR[p.구성] - (clash ? 2 : 0) : STAR[d.중궁별] * 2;
    var dirs = RING.map(function (g) { var x = d.palaces[String(g)]; return { g: g, s: doorScore(x.팔문, g) * 2 + STAR[x.구성] }; }).sort(function (a, b) { return b.s - a.s; });
    return { t: t, grade: t >= 4 ? 4 : t >= 2 ? 3 : t >= 0 ? 2 : t >= -2 ? 1 : 0, door: p && p.팔문, clash: clash, good: [dirs[0].g, dirs[1].g], bad: dirs[7].g };
  }
  function parseDay(s) { var a = s.split('-'); return new Date(+a[0], a[1] - 1, +a[2]); }
  var DOW = JA ? '日月火水木金土' : '일월화수목금토';
  function dayName(s) { var d = parseDay(s); return JA ? (d.getMonth() + 1) + '月' + d.getDate() + '日(' + DOW[d.getDay()] + ')' : (d.getMonth() + 1) + '월 ' + d.getDate() + '일(' + DOW[d.getDay()] + ')'; }

  // 그날의 좋은 시간: 황도시이면서 내 시간 기문이 '좋음' 이상인 낮 시간(07:30~21:30)
  function goodHours(ilga, sigaList, me) {
    return [4, 5, 6, 7, 8, 9, 10].filter(function (i) { return ilga.황도시.indexOf(i) >= 0 && read(sigaList[i], me).grade >= 3; });
  }
  /* 14일 택일. 날짜는 여기서 정하고 글(AI)은 설명만 한다. → { list, picks:{biz,move,meet,avoid} } 각 pick: { date, name, dir, hours } */
  async function plan(date, n, me) {
    var nowIdx = shiIdx(date), list = await days(date, n), all = list.map(function (d) { return { d: d, r: dayRead(d, me) }; });
    function top(doors, k) {
      return all.filter(function (x) { return x.r.grade >= 3 && !x.r.clash && (!me || SCORE[x.r.door] > 0); })
        .map(function (x) { return { x: x, s: x.r.t + (doors.indexOf(x.r.door) >= 0 ? 2 : 0) }; })
        .sort(function (a, b) { return b.s - a.s; }).slice(0, k).map(function (y) { return y.x; });
    }
    var raw = { biz: top(['生', '開'], 3), move: top(['開', '休'], 3), meet: top(['景', '開', '休'], 2) };
    var bad = all.filter(function (x) { return x.r.grade <= 1; }).sort(function (a, b) { return a.r.t - b.r.t; }).slice(0, 2);
    var need = {}; ['biz', 'move', 'meet'].forEach(function (k) { raw[k].forEach(function (x) { need[x.d.날짜] = 1; }); });
    await Promise.all(Object.keys(need).map(async function (k) { need[k] = await day(parseDay(k)); }));
    function out(x) {
      var h = need[x.d.날짜] ? goodHours(x.d, need[x.d.날짜], me).filter(function (i) { return x.d.날짜 !== list[0].날짜 || i > nowIdx; }).slice(0, 2) : [];
      return { date: x.d.날짜, name: dayName(x.d.날짜), grade: G[x.r.grade], door: x.r.door, dir: DIR[x.r.good[0]] + T.side, bad: DIR[x.r.bad] + T.side, clash: x.r.clash, hwangdo: x.d.황도, hours: h.map(range), pillar: x.d.meta.일주 };
    }
    var picks = { avoid: bad.map(out) };
    ['biz', 'move', 'meet'].forEach(function (k) { picks[k] = raw[k].map(out).sort(function (a, b) { return a.date < b.date ? -1 : 1; }); });
    return { list: all.map(out), picks: picks };
  }
  // 오늘 열두 시간대 정리 (유료 '오늘의 기문'용)
  async function hours(at, me) {
    var list = await day(shiDay(at)), cur = shiIdx(at);
    var all = list.map(function (d, i) { var r = read(d, me); return { i: i, time: range(i), grade: G[r.grade], g: r.grade, dir: DIR[r.good[0]] + T.side, dir2: DIR[r.good[1]] + T.side, bad: DIR[r.bad] + T.side, act: ACT[r.door], warn: WARN[r.door] || '', past: i < cur }; });
    var by = all.slice(1).filter(function (x) { return !x.past; }).sort(function (a, b) { return b.g - a.g || a.i - b.i; });
    return { all: all, now: all[cur], best: by.filter(function (x) { return x.g >= 3; }).slice(0, 3).sort(function (a, b) { return a.i - b.i; }), worst: by.filter(function (x) { return x.g <= 1; }).slice(-2).sort(function (a, b) { return a.i - b.i; }) };
  }

  // 홈 '이번 주 좋은 날' — 오늘부터 7일
  async function week(box) {
    css();
    try {
      var got = await Promise.all([days(shiDay(new Date()), 7), person(myProfile())]), me = got[1];
      var all = got[0].map(function (d) { return { d: d, r: dayRead(d, me) }; });
      function draw(n) {
        var x = all[n], h = '<div class="qn-week">';
        all.forEach(function (y, i) { var dt = parseDay(y.d.날짜); h += '<button type="button" class="qn-day h' + y.r.grade + (i === n ? ' on' : '') + '" data-i="' + i + '" aria-label="' + dayName(y.d.날짜) + ' ' + G[y.r.grade] + '"><i></i><b>' + (i ? DOW[dt.getDay()] : (JA ? '今日' : '오늘')) + '</b><span>' + dt.getDate() + '</span></button>'; });
        box.innerHTML = h + '</div><div class="qn-top"><span>' + dayName(x.d.날짜) + '</span><span class="qn-g qn-g' + x.r.grade + '">' + G[x.r.grade] + '</span></div><div class="qn-wd">' + HEAD[x.r.grade] + '</div>'
          + '<div class="qn-line"><span>' + T.dir + ' ' + DIR[x.r.good[0]] + T.side + (x.r.door ? '<br>' + T.act + ' ' + ACT[x.r.door] : '') + '</span></div>';
        box.querySelectorAll('.qn-day').forEach(function (b) { b.onclick = function () { draw(+b.dataset.i); }; });
      }
      draw(0); return true;
    } catch (e) { console.error('[qimen-now week]', e); return false; }
  }
  window.QimenNow = { forced: forced, horse: horse, week: week, days: days, dayRead: dayRead, plan: plan, hours: hours, myProfile: myProfile, DIR: DIR, render: render, home: home, gua: gua, shiIdx: shiIdx, read: read, person: person, addBirth: function () { location.href = '/'; return false; } };
})();
