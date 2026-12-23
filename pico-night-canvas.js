/* pico-night-canvas.js — 공유 카드(캔버스 그림)를 A안 '밤하늘 먹빛' 색으로 (2026-12-09)
 *   사장님: "공유카드도 바꿔주고, 그냥 전부 연결된 건 다 바꿔줘"
 * 공유 카드는 페이지마다 따로 그리는 함수가 9개다(_drawSajuCard·_drawAstroCard … ). 하나씩 고치지 않고,
 * '화면에 붙지 않은 캔버스'(= 공유용으로 따로 만든 캔버스)에서 쓰는 색만 바꿔 준다.
 *   종이·흰 바탕 → 먹빛 남색 · 진한 먹 글자 → 상아색 · 중간 글자 → 흐린 상아 · 붉은 먹 → 금
 *   오행 색처럼 채도 높은 색, 사진·그림(drawImage)은 그대로.
 * 화면에 붙은 캔버스(그래프)는 손대지 않는다. 화면에 붙어 있어도 바꾸려면 data-night="1",
 * 붙어 있지 않아도 빼려면 data-no-night="1".
 */
(function () {
  if (!window.CanvasRenderingContext2D || window.__picoNightCanvas) return;
  window.__picoNightCanvas = true;
  function parse(c) {
    c = String(c).trim().toLowerCase(); var m;
    if ((m = c.match(/^#([0-9a-f]{3})$/))) return [parseInt(m[1][0] + m[1][0], 16), parseInt(m[1][1] + m[1][1], 16), parseInt(m[1][2] + m[1][2], 16), 1];
    if ((m = c.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/))) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16), m[2] ? parseInt(m[2], 16) / 255 : 1];
    if ((m = c.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+))?\s*\)$/))) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]];
    if (c === 'white') return [255, 255, 255, 1];
    if (c === 'black') return [0, 0, 0, 1];
    return null;
  }
  function rgba(r, g, b, a) { return a >= 1 ? 'rgb(' + r + ',' + g + ',' + b + ')' : 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }
  var cache = {};
  function map(c) {
    if (typeof c !== 'string') return c;
    if (cache[c] !== undefined) return cache[c];
    var v = parse(c), out = c;
    if (v) {
      var r = v[0], g = v[1], b = v[2], a = v[3];
      var L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      var mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
      if (r === 254 && g === 229 && b === 0) out = c;                                  // 카카오 노랑
      else if (r > 100 && r < 200 && g < 70 && b < 60) out = rgba(226, 185, 121, a);   // 붉은 먹 → 금
      else if (mx <= 100 && r >= g && g >= b && L < 0.3) out = rgba(165, 157, 140, a);   // 12-23 진한 갈색 먹 글자(80,55,30) → 흐린 상아 (밤 바탕에서 안 보이던 것)
      else if (sat > 0.45 && L > 0.2) out = c;                                          // 오행 같은 의미 색
      else if (L > 0.92) out = rgba(18, 21, 31, a);                                     // 흰 종이 → 바탕
      else if (L > 0.72) out = rgba(26, 30, 43, a);                                     // 옅은 종이 → 카드
      else if (L < 0.2) out = rgba(236, 228, 210, a);                                   // 진한 먹 → 상아
      else if (L < 0.45 && sat < 0.45) out = rgba(165, 157, 140, a);                    // 중간 글자 → 흐린 상아
    }
    cache[c] = out; return out;
  }
  var P = CanvasRenderingContext2D.prototype;
  var dFill = Object.getOwnPropertyDescriptor(P, 'fillStyle'), dStroke = Object.getOwnPropertyDescriptor(P, 'strokeStyle'), dShadow = Object.getOwnPropertyDescriptor(P, 'shadowColor');
  function wrapGrad(g) {
    if (!g || g.__night) return g; g.__night = true;
    var add = g.addColorStop; g.addColorStop = function (o, col) { return add.call(this, o, map(col)); }; return g;
  }
  var orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, opts) {
    var ctx = orig.call(this, type, opts);
    if (type !== '2d' || !ctx || ctx.__night) return ctx;
    var ds = this.dataset || {};
    if (ds.noNight === '1' || (this.isConnected && ds.night !== '1')) return ctx;
    ctx.__night = true;
    Object.defineProperty(ctx, 'fillStyle', { configurable: true, get: function () { return dFill.get.call(this); }, set: function (v) { this.__orig = v; dFill.set.call(this, map(v)); } });
    // 밝은 칸(오행 노랑·빨강 등) 위에 쓰는 진한 글자는 원래 색 그대로 — 상아색으로 바꾸면 안 보인다
    var ft = ctx.fillText;
    ctx.fillText = function (text, x, y, mw) {
      var o = this.__orig, swapped = typeof o === 'string' && map(o) !== o;
      var ov = swapped && parse(o);
      if (ov && (0.2126 * ov[0] + 0.7152 * ov[1] + 0.0722 * ov[2]) / 255 < 0.2) {
        try {
          var fs = parseFloat((this.font.match(/(\d+(?:\.\d+)?)px/) || [0, 16])[1]);
          var bl = this.textBaseline, dy = bl === 'top' || bl === 'hanging' ? fs * 0.5 : bl === 'middle' ? 0 : -fs * 0.35;
          var al = this.textAlign, w = this.measureText(String(text)).width, dx = al === 'center' ? 0 : al === 'right' || al === 'end' ? -w / 2 : w / 2;
          var t = this.getTransform ? this.getTransform() : null;
          var px = x + dx, py = y + dy;
          if (t) { var X = t.a * px + t.c * py + t.e, Y = t.b * px + t.d * py + t.f; px = X; py = Y; }
          // 글자 바로 옆(글자 칸 가장자리) 바탕을 본다
          var d = this.getImageData(Math.max(0, Math.round(px - w * 0.5 - 2)), Math.max(0, Math.round(py)), 1, 1).data;
          if (d[3] > 200 && (0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]) / 255 > 0.5) {
            var keep = dFill.get.call(this); dFill.set.call(this, o);
            var r = ft.call(this, text, x, y, mw); dFill.set.call(this, keep); return r;
          }
        } catch (e) {}
      }
      return mw === undefined ? ft.call(this, text, x, y) : ft.call(this, text, x, y, mw);
    };
    Object.defineProperty(ctx, 'strokeStyle', { configurable: true, get: function () { return dStroke.get.call(this); }, set: function (v) { dStroke.set.call(this, map(v)); } });
    Object.defineProperty(ctx, 'shadowColor', { configurable: true, get: function () { return dShadow.get.call(this); }, set: function (v) { dShadow.set.call(this, map(v)); } });
    var lg = ctx.createLinearGradient, rg = ctx.createRadialGradient;
    ctx.createLinearGradient = function () { return wrapGrad(lg.apply(this, arguments)); };
    ctx.createRadialGradient = function () { return wrapGrad(rg.apply(this, arguments)); };
    return ctx;
  };
})();
