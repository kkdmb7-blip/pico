/**
 * pico-night.css 의 '자동 덮기' 절을 만든다 (2026-12-09 A안 전체 적용)
 *   node scripts/gen-night.cjs
 * 페이지마다 <style> 안에 밝은 바탕·진한 글자가 박혀 있어서 변수만 바꿔선 안 바뀐다.
 * 모든 손님 페이지(pico-night.css 를 읽는 html)의 CSS 규칙과 style="" 속성에서 색을 찾아
 *   밝은 바탕 → 카드색, 진한 글자 → 상아색, 중간 글자 → 흐린 상아, 붉은 먹 → 금, 옅은 먹 테두리 → 옅은 금
 * 으로 덮는 규칙을 만들어 AUTO-START ~ AUTO-END 표시 사이에 넣는다. 손으로 고치지 말고 다시 돌린다.
 * 건드리지 않는 것: 카카오 노랑(fee500), 오행 색(목화토금수 막대·점), 캔버스, 이미지.
 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const pages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && fs.readFileSync(path.join(ROOT, f), 'utf8').includes('pico-night.css'));

function rgb(c) {
  c = c.trim().toLowerCase();
  let m;
  if ((m = c.match(/^#([0-9a-f]{3})$/))) return m[1].split('').map(x => parseInt(x + x, 16)).concat(1);
  if ((m = c.match(/^#([0-9a-f]{6})$/))) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)).concat(1);
  if ((m = c.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\s*\)$/))) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]];
  if (c === 'white') return [255, 255, 255, 1];
  return null;
}
const lum = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const isKakao = c => /fee500|254,\s*229,\s*0/i.test(c);
// 오행·상태 색(초록·파랑·빨강 막대 등)은 남긴다: 채도가 높으면 의미 색으로 본다
const sat = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx === 0 ? 0 : (mx - mn) / mx; };
const isRedInk = c => { const v = rgb(c); return v && v[0] > 100 && v[0] < 200 && v[1] < 70 && v[2] < 60; };

function bgFix(val) {
  if (isKakao(val)) return null;
  if (/gradient/i.test(val)) {
    // 그라데이션: 밝은 색이 섞였으면 카드색 한 가지로
    const cs = (val.match(/#[0-9a-f]{3,6}\b|rgba?\([^)]*\)/gi) || []).map(rgb).filter(Boolean);
    if (cs.some(v => lum(v) > 0.6 && v[3] > 0.3)) return '#1a1e2b';
    return null;
  }
  const c = (val.match(/#[0-9a-f]{3,6}\b|rgba?\([^)]*\)|\bwhite\b/i) || [])[0];
  const v = c && rgb(c); if (!v) return null;
  if (sat(v) > 0.45 && v[3] > 0.5) return null;              // 의미 색
  if (lum(v) > 0.6 && v[3] >= 0.5) return '#1a1e2b';          // 종이·흰 바탕
  if (lum(v) > 0.6 && v[3] < 0.5) return 'rgba(201,164,92,0.06)';
  return null;
}
// 뜻이 있는 붉은색(오행 화·흉·나쁨·오류)은 금색으로 바꾸지 않고 어두운 바탕에서 보이는 붉은색으로
const MEAN_RED = /화|火|fire|flame|흉|bad|err|warn|상극|danger|yang|양/i;
function colorFix(val, sel) {
  const v = rgb(val); if (!v || isKakao(val)) return null;
  if (isRedInk(val)) return sel && MEAN_RED.test(sel) ? '#e8826f' : '#e2b979';
  if (sat(v) > 0.5 && lum(v) > 0.25) return null;            // 의미 색
  const L = lum(v);
  if (L < 0.22) return '#ece4d2';
  if (L < 0.48) return '#a59d8c';
  return null;
}
function borderFix(val) {
  const c = (val.match(/#[0-9a-f]{3,6}\b|rgba?\([^)]*\)/i) || [])[0];
  const v = c && rgb(c); if (!v) return null;
  if (lum(v) < 0.45 && sat(v) < 0.6) return val.replace(c, 'rgba(201,164,92,0.25)');
  if (lum(v) > 0.8) return val.replace(c, 'rgba(201,164,92,0.2)');
  return null;
}

const rules = new Map();   // selector → {prop: value}
const put = (sel, prop, val) => { if (!rules.has(sel)) rules.set(sel, {}); rules.get(sel)[prop] = val; };
for (const f of pages) {
  const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
    const css = m[1].replace(/\/\*[\s\S]*?\*\//g, '');
    for (const r of css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
      const sel = r[1].trim().replace(/\s+/g, ' ');
      if (!sel || /^(from|to|\d+%)/.test(sel) || /:root|^html|^body$|canvas|::-webkit/.test(sel)) continue;
      for (const d of r[2].split(';')) {
        const i = d.indexOf(':'); if (i < 0) continue;
        const prop = d.slice(0, i).trim().toLowerCase(), val = d.slice(i + 1).replace(/!important/, '').trim();
        // 먹색 변수를 바탕으로 쓴 단추(var(--ink)·var(--accent2)) — 변수가 밝아졌으니 금빛 단추로
        if ((prop === 'background' || prop === 'background-color') && /var\(--(ink|accent2|text)\)/.test(val)) { put(sel, 'background', 'rgba(201,164,92,0.16)'); put(sel, 'color', '#e9d9b0'); put(sel, 'border', '1px solid rgba(201,164,92,0.55)'); continue; }
        if (/var\(/.test(val)) continue;
        // 막대·점·별 같은 채움은 바탕을 건드리지 않는다(채움이 사라진다)
        if ((prop === 'background' || prop === 'background-color') && /fill|bar|progress|meter|gauge|dot|star|track|line/i.test(sel)) continue;
        if (prop === 'background' || prop === 'background-color') { const x = bgFix(val); if (x) put(sel, 'background', x); }
        else if (prop === 'color') { const x = colorFix(val, sel); if (x) put(sel, 'color', x); }
        else if (/^border(-top|-bottom|-left|-right)?(-color)?$/.test(prop)) { const x = borderFix(val); if (x) put(sel, prop, x); }
      }
    }
  }
}
// style="" 속성 (HTML 과 JS 문자열 둘 다) — 값 그대로 속성 선택자로
const inlineBg = new Set(), inlineColor = new Set();
for (const f of pages.concat(fs.readdirSync(ROOT).filter(f => f.endsWith('.js')))) {
  const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const m of t.matchAll(/background(?:-color)?:\s*(#[0-9a-fA-F]{3,6}\b|rgba?\([^)]*\)|white)/g)) if (bgFix(m[1])) inlineBg.add(m[0].replace(/\s+/g, ''));
  for (const m of t.matchAll(/(?<![-\w])color:\s*(#[0-9a-fA-F]{3,6}\b|rgba?\([^)]*\))/g)) if (colorFix(m[1])) inlineColor.add(m[0]);
  // 인라인 그라데이션 바탕(밝은 색이 섞인 것) — 진로 티저 카드 등. 속성 앞부분만 잡아도 충분하다
  for (const m of t.matchAll(/background:(linear-gradient\((?:[^()]|\([^()]*\))*\))/g)) if (bgFix(m[1])) inlineBg.add(m[0].slice(0, 60));
}
const esc = s => s.replace(/"/g, '\\"');
let out = '/* AUTO-START — scripts/gen-night.cjs 가 만든다. 손으로 고치지 말 것 */\n';
// 페이지 안 규칙이 pico-night.css 보다 뒤에 오고 !important 도 쓰므로, 선택자마다 html 을 붙여 한 단계 세게
const up = sel => sel.split(',').map(x => { x = x.trim(); return /^html/.test(x) ? x : /^body/.test(x) ? 'html ' + x : 'html ' + x; }).join(', ');
for (const [sel, ds] of rules) {
  out += `${up(sel)} { ${Object.entries(ds).map(([p, v]) => `${p}:${v} !important`).join('; ')}; }\n`;
}
for (const s of inlineBg) {
  const fix = bgFix(s.split(':').slice(1).join(':')) || '#1a1e2b';
  out += `html [style*="${esc(s)}"]:not([style*="fee500"]) { background:${fix} !important; }\n`;
}
for (const s of inlineColor) {
  const fix = colorFix(s.split(':').slice(1).join(':').trim());
  out += `html [style*="${esc(s)}"] { color:${fix} !important; }\n`;
}
out += '/* AUTO-END */\n';
const P = path.join(ROOT, 'pico-night.css');
let css = fs.readFileSync(P, 'utf8');
css = css.includes('/* AUTO-START') ? css.replace(/\/\* AUTO-START[\s\S]*?\/\* AUTO-END \*\/\n?/, out) : css + '\n' + out;
fs.writeFileSync(P, css);
console.log(`pages ${pages.length} · rules ${rules.size} · inline bg ${inlineBg.size} · inline color ${inlineColor.size}`);
