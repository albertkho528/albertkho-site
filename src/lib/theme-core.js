// Theme engine: every colour on the site is derived from four inputs.
//   hue      0–359   base hue on the OKLCH colour wheel
//   light    0–100   0 = light page, 100 = dark page
//   vivid    0–100   how saturated backgrounds and accents are
//   harmony  analogous | complementary | triadic | split
// Colours are worked out in OKLCH (perceptually even), then converted to
// sRGB with gamut mapping, so every browser gets plain rgb() values.
// This file is plain JS with no imports: it is inlined in <head> to paint
// the saved theme before first render, and imported by the client scripts.

var HARMONY_OFFSETS = {
  analogous: [32, -32],
  complementary: [180, 200],
  triadic: [120, 240],
  split: [150, 210],
};

var DEFAULT_THEME = { hue: 258, light: 82, vivid: 62, harmony: 'analogous' };

function wrapHue(h) {
  return ((h % 360) + 360) % 360;
}

function oklchToLinear(L, C, h) {
  var hr = (h * Math.PI) / 180;
  var a = C * Math.cos(hr);
  var b = C * Math.sin(hr);
  var l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  var m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  var s_ = L - 0.0894841775 * a - 1.291485548 * b;
  var l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function inGamut(rgb) {
  return rgb[0] >= -0.0005 && rgb[0] <= 1.0005 && rgb[1] >= -0.0005 && rgb[1] <= 1.0005 && rgb[2] >= -0.0005 && rgb[2] <= 1.0005;
}

function gammaEncode(x) {
  x = Math.max(0, Math.min(1, x));
  return x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
}

// OKLCH -> [r,g,b] 0..255, reducing chroma until it fits sRGB.
function oklchToRgb(L, C, h) {
  var rgb = oklchToLinear(L, C, h);
  if (!inGamut(rgb)) {
    var lo = 0, hi = C;
    for (var i = 0; i < 18; i++) {
      var mid = (lo + hi) / 2;
      if (inGamut(oklchToLinear(L, mid, h))) lo = mid; else hi = mid;
    }
    rgb = oklchToLinear(L, lo, h);
  }
  return [Math.round(gammaEncode(rgb[0]) * 255), Math.round(gammaEncode(rgb[1]) * 255), Math.round(gammaEncode(rgb[2]) * 255)];
}

function col(L, C, h, alpha) {
  var c = oklchToRgb(L, C, wrapHue(h));
  return alpha == null ? 'rgb(' + c[0] + ' ' + c[1] + ' ' + c[2] + ')' : 'rgb(' + c[0] + ' ' + c[1] + ' ' + c[2] + ' / ' + alpha + ')';
}

// Background lightness: moves gently through the light and dark halves
// and quickly through the middle, where no text colour reads well.
function bgLightness(t) {
  if (t <= 0.45) return 0.975 - (t / 0.45) * 0.17;
  if (t < 0.55) return 0.805 - ((t - 0.45) / 0.1) * 0.5;
  return 0.305 - ((t - 0.55) / 0.45) * 0.165;
}

function normaliseTheme(input) {
  var s = input || {};
  var num = function (v, d, min, max) { v = Number(v); return isFinite(v) ? Math.max(min, Math.min(max, v)) : d; };
  return {
    hue: Math.round(num(s.hue, DEFAULT_THEME.hue, 0, 359)),
    light: Math.round(num(s.light, DEFAULT_THEME.light, 0, 100)),
    vivid: Math.round(num(s.vivid, DEFAULT_THEME.vivid, 0, 100)),
    harmony: HARMONY_OFFSETS[s.harmony] ? s.harmony : DEFAULT_THEME.harmony,
  };
}

function palette(input) {
  var s = normaliseTheme(input);
  var h = s.hue, t = s.light / 100, v = s.vivid / 100;
  var dark = t >= 0.5;
  var off = HARMONY_OFFSETS[s.harmony];
  var h2 = wrapHue(h + off[0]), h3 = wrapHue(h + off[1]);
  var bgL = bgLightness(t);
  var bgC = (0.012 + 0.06 * v) * (dark ? 0.9 : 0.7);
  var aL = dark ? 0.74 : 0.6;
  var aC = 0.06 + 0.16 * v;
  var raise = function (d) { return dark ? bgL + d : Math.min(0.995, bgL + d / 2); };

  var a1 = col(aL, aC, h), a2 = col(aL, aC, h2), a3 = col(aL + 0.04, aC, h3);
  var onDarkText = aL > 0.68; // accents are light in dark mode, so text on them is dark

  var hueStops = [];
  for (var d = 0; d <= 360; d += 30) hueStops.push(col(aL, Math.max(0.1, aC), d));
  var wheelStops = [];
  for (var w = 0; w <= 360; w += 30) wheelStops.push(col(0.72, 0.15, w));

  var vars = {
    '--bg': col(bgL, bgC, h),
    '--ink': col(dark ? 0.97 : 0.2, 0.02 + 0.02 * v, h),
    '--muted': col(dark ? 0.8 : 0.42, 0.02 + 0.03 * v, h),
    '--card': col(raise(0.04), bgC * 0.8, h, dark ? 0.7 : 0.78),
    '--glass': col(raise(0.03), bgC, h, 0.72),
    '--sheet': col(raise(0.05), bgC, h),
    '--chip': col(dark ? 0.98 : 0.2, 0.02, h, dark ? 0.08 : 0.06),
    '--line': col(dark ? 0.98 : 0.2, 0.03, h, dark ? 0.15 : 0.13),
    '--a1': a1,
    '--a2': a2,
    '--a3': a3,
    '--a3-soft': col(aL + 0.04, aC, h3, 0.25),
    '--grad': 'linear-gradient(120deg, ' + a1 + ', ' + a2 + ' 55%, ' + a3 + ')',
    '--on': onDarkText ? col(0.18, 0.04, h) : col(0.99, 0.01, h),
    '--on-inv': onDarkText ? col(0.97, 0.02, h) : col(0.2, 0.04, h),
    '--wheel': 'conic-gradient(from 90deg, ' + wheelStops.join(', ') + ')',
    '--track-hue': 'linear-gradient(90deg, ' + hueStops.join(', ') + ')',
    '--track-light': 'linear-gradient(90deg, ' + col(0.975, bgC + 0.02, h) + ', ' + col(0.8, aC * 0.6, h) + ', ' + col(0.3, aC * 0.6, h) + ', ' + col(0.14, bgC, h) + ')',
    '--track-vivid': 'linear-gradient(90deg, ' + col(aL, 0, h) + ', ' + col(aL, 0.24, h) + ')',
  };

  return {
    theme: s,
    dark: dark,
    hues: [h, h2, h3],
    vars: vars,
    // raw 0..1 sRGB triples for WebGL
    gl: {
      a1: oklchToRgb(aL, aC, h).map(function (x) { return x / 255; }),
      a2: oklchToRgb(aL, aC, h2).map(function (x) { return x / 255; }),
      a3: oklchToRgb(aL + 0.04, aC, h3).map(function (x) { return x / 255; }),
      bg: oklchToRgb(bgL, bgC, h).map(function (x) { return x / 255; }),
    },
    swatch: function (L, C, hh) { return col(L, C, hh); },
  };
}

function cssText(vars) {
  var out = '';
  for (var k in vars) out += k + ':' + vars[k] + ';';
  return out;
}

export { palette, normaliseTheme, cssText, DEFAULT_THEME, HARMONY_OFFSETS, wrapHue };
