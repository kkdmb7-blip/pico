// PICO Lab 5대 운세 점수 엔진 — score.js
'use strict';

const SCORE_WORKER = 'https://fortuna.kkdmb7.workers.dev';

const SCORE_DOMAINS = ['money','love','health','wisdom','travel'];
const SCORE_DOMAIN_INFO = {
  money:  { emoji:'<i class="pi pi-briefcase"></i>', label:'재물/사업' },
  love:   { emoji:'<i class="pi pi-heart"></i>', label:'관계/연애' },
  health: { emoji:'<i class="pi pi-bolt"></i>', label:'건강/활력' },
  wisdom: { emoji:'<i class="pi pi-book"></i>', label:'학업/창의' },
  travel: { emoji:'<i class="pi pi-globe"></i>', label:'이동/변화' },
};

function _clamp(v, lo=1, hi=100) { return Math.min(hi, Math.max(lo, Math.round(v))); }

// ── 한줄 요약 ─────────────────────────────────────────────────
function _makeSummary(final, overall) {
  const best  = SCORE_DOMAINS.reduce((a, b) => final[a] >= final[b] ? a : b);
  const worst = SCORE_DOMAINS.reduce((a, b) => final[a] <= final[b] ? a : b);
  const bi = SCORE_DOMAIN_INFO[best], wi = SCORE_DOMAIN_INFO[worst];

  if (overall >= 78) return `오늘은 매우 좋은 흐름입니다. 특히 ${bi.label}(${final[best]}점)에서 강한 기운이 흐릅니다. 적극적으로 행동하기 좋은 날!`;
  if (overall >= 60) return `긍정적인 에너지가 흐르는 날입니다. ${bi.label}을 중심으로 움직이면 성과를 낼 수 있습니다.`;
  if (overall >= 40) return `평온한 하루입니다. ${bi.label}(${final[best]}점)은 양호하지만 ${wi.label}(${final[worst]}점) 쪽은 무리하지 않는 게 좋습니다.`;
  if (overall >= 20) return `다소 조심스러운 날입니다. ${wi.label}(${final[worst]}점) 분야에서는 신중히 판단하세요.`;
  return `오늘은 차분하게 지내는 것이 좋습니다. 중요한 결정이나 도전적인 행동은 내일로 미루는 것을 권장합니다.`;
}

// ── 점수 색상 ─────────────────────────────────────────────────
function scoreColor(score) {
  if (score >= 80) return '#e8b86d'; // 금
  if (score >= 60) return '#4caf82'; // 초록
  if (score >= 40) return '#5b8dee'; // 파랑
  return '#e05c6a';                  // 빨강
}

function scoreLabel(score) {
  if (score >= 80) return '매우 좋음';
  if (score >= 65) return '좋음';
  if (score >= 50) return '보통';
  if (score >= 35) return '주의';
  return '어려움';
}

// ── 점수 가리고 맞춰보기 (사주일기) ─────────────────────────────
// 켜 두면 그날 일기를 쓸 때까지 점수를 보여주지 않는다. 점수를 먼저 보면 기분이 끌려가서 비교가 안 되기 때문.
function _kstToday() { return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10); }
const BlindTest = {
  on()   { try { return localStorage.getItem('pico_blind_test') === '1' && !!localStorage.getItem('pico_user'); } catch (e) { return false; } },
  set(v) { try { v ? localStorage.setItem('pico_blind_test', '1') : localStorage.removeItem('pico_blind_test'); } catch (e) {} },
  wrote() { try { return !!localStorage.getItem('pico_diary_' + _kstToday()); } catch (e) { return false; } },
  hidden() { return this.on() && !this.wrote(); },
  markSeen() { try { localStorage.setItem('pico_score_seen', _kstToday()); } catch (e) {} },
  seen() { try { return localStorage.getItem('pico_score_seen') === _kstToday(); } catch (e) { return false; } },
};

/** 날짜별 점수 주소. dates 는 'YYYY-MM-DD' 배열(최대 31) */
function dayScoreUrl(profile, dates) {
  const q = new URLSearchParams({
    year: parseInt(profile.year), month: parseInt(profile.month), day: parseInt(profile.day),
    gender: (profile.gender === 'M' || profile.gender === 'male') ? 'male' : 'female', dates: dates.join(','),
  });
  const h = profile.hour;
  if (h !== 'unknown' && h != null && h !== '') { q.set('hour', parseInt(h)); q.set('minute', parseInt(profile.minute) || 0); }
  if (profile.lat && profile.lon) { q.set('lat', profile.lat); q.set('lon', profile.lon); }
  return `${SCORE_WORKER}/day-scores?${q}`;
}

// ── 메인 함수 ─────────────────────────────────────────────────
// 2026-12-22: 다섯 체계가 각자 '그날'을 보는 방법으로 서버(day-score.js)에서 계산한다.
// 예전엔 사주·점성술·자미두수가 태어난 정보로만 매겨져 날마다 같은 점수였다.
async function calcFortuneScore(profile) {
  const today = _kstToday();
  const url = dayScoreUrl(profile, [today]);
  const cacheKey = 'pico_score_d1_' + url.split('?')[1];
  let day = null, pillars = null;
  try { const c = JSON.parse(localStorage.getItem(cacheKey)); if (c && c.day) { day = c.day; pillars = c.pillars; } } catch (e) {}
  if (!day) {
    const res = await fetch(url), data = await res.json();
    if (!res.ok || !data.days || !data.days[0]) throw new Error(data.error || '점수 계산 실패');
    day = data.days[0]; pillars = data.pillars;
    try {
      Object.keys(localStorage).filter(k => /^pico_score_(q2|d1)_/.test(k)).forEach(k => localStorage.removeItem(k)); // 지난 날 것 정리
      localStorage.setItem(cacheKey, JSON.stringify({ day, pillars }));
    } catch (e) {}
  }
  BlindTest.markSeen();
  return {
    final: day.final, scores: day.scores, systems: day.systems, overall: day.overall,
    summary: _makeSummary(day.final, day.overall), today: today.replace(/-/g, '.'),
    rawData: { saju: { summary: { pillars } } },
  };
}
