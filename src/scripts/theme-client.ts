// Theme sheet: sliders, colour wheel, harmony and presets.
// Changes are applied once per animation frame, so dragging stays smooth.
import { palette, normaliseTheme, DEFAULT_THEME, wrapHue } from '../lib/theme-core.js';

type Harmony = 'analogous' | 'complementary' | 'triadic' | 'split';
interface Theme { hue: number; light: number; vivid: number; harmony: Harmony }

const KEY = 'ak-theme';
const root = document.documentElement;
const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

const load = (): Theme => {
  try { return normaliseTheme(JSON.parse(localStorage.getItem(KEY) || 'null') || DEFAULT_THEME) as Theme; }
  catch { return { ...DEFAULT_THEME } as Theme; }
};
let state: Theme = load();
let frame = 0;
let saveTimer = 0;
let tween = 0;

const $ = <T extends Element>(sel: string) => document.querySelector<T>(sel);
const $$ = <T extends Element>(sel: string) => Array.from(document.querySelectorAll<T>(sel));

const hue = $<HTMLInputElement>('#r-hue');
const light = $<HTMLInputElement>('#r-light');
const vivid = $<HTMLInputElement>('#r-vivid');
const hueOut = $<HTMLOutputElement>('#o-hue');
const lightOut = $<HTMLOutputElement>('#o-light');
const vividOut = $<HTMLOutputElement>('#o-vivid');
const wheel = $<HTMLElement>('#wheel');
const wheelDots = $$<HTMLElement>('.wheel-dot');

function apply() {
  frame = 0;
  const p = palette(state);
  for (const k in p.vars) root.style.setProperty(k, p.vars[k as keyof typeof p.vars]);
  root.style.colorScheme = p.dark ? 'dark' : 'light';
  root.dataset.mode = p.dark ? 'dark' : 'light';
  metaTheme?.setAttribute('content', p.vars['--bg']);
  syncControls(p);
  window.dispatchEvent(new CustomEvent('ak:theme', { detail: p }));
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(apply);
}

function save() {
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ } }, 250);
}

function set(partial: Partial<Theme>, fromTween = false) {
  if (!fromTween) cancelAnimationFrame(tween);
  state = normaliseTheme({ ...state, ...partial }) as Theme;
  schedule();
  save();
}

function syncControls(p: ReturnType<typeof palette>) {
  if (hue && document.activeElement !== hue) hue.value = String(state.hue);
  if (light && document.activeElement !== light) light.value = String(state.light);
  if (vivid && document.activeElement !== vivid) vivid.value = String(state.vivid);
  if (hueOut) hueOut.value = state.hue + '°';
  if (vividOut) vividOut.value = state.vivid + '%';
  if (lightOut) {
    const d = lightOut.dataset;
    lightOut.value = state.light < 45 ? d.light! : state.light > 55 ? d.dark! : d.between!;
  }
  hue?.setAttribute('aria-valuetext', state.hue + '°');
  // wheel markers: main hue plus its two harmony partners
  p.hues.forEach((h: number, i: number) => {
    const el = wheelDots[i];
    if (!el) return;
    const a = (h * Math.PI) / 180;
    el.style.left = 44 + 33 * Math.cos(a) + 'px';
    el.style.top = 44 + 33 * Math.sin(a) + 'px';
  });
  // harmony swatches preview the current hue under each rule
  $$<HTMLButtonElement>('[data-harmony]').forEach((b) => {
    const k = b.dataset.harmony as Harmony;
    b.setAttribute('aria-pressed', String(k === state.harmony));
    const prev = palette({ ...state, harmony: k });
    b.querySelectorAll<HTMLElement>('.sw i').forEach((dot, i) => {
      dot.style.background = [prev.vars['--a1'], prev.vars['--a2'], prev.vars['--a3']][i];
    });
  });
}

// Smoothly glide to a preset over 700 ms.
function tweenTo(target: Theme) {
  cancelAnimationFrame(tween);
  const from = { ...state };
  const dh = ((target.hue - from.hue + 540) % 360) - 180; // shortest way round the wheel
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t0 = performance.now();
  const D = reduce ? 0 : 700;
  const step = (now: number) => {
    const k = D ? Math.min(1, (now - t0) / D) : 1;
    const e = 1 - Math.pow(1 - k, 3);
    set({
      hue: Math.round(wrapHue(from.hue + dh * e)),
      light: Math.round(from.light + (target.light - from.light) * e),
      vivid: Math.round(from.vivid + (target.vivid - from.vivid) * e),
      harmony: k >= 0.5 ? target.harmony : from.harmony,
    }, true);
    if (k < 1) tween = requestAnimationFrame(step);
  };
  tween = requestAnimationFrame(step);
}

hue?.addEventListener('input', () => set({ hue: Number(hue.value) }));
light?.addEventListener('input', () => set({ light: Number(light.value) }));
vivid?.addEventListener('input', () => set({ vivid: Number(vivid.value) }));

$$<HTMLButtonElement>('[data-harmony]').forEach((b) =>
  b.addEventListener('click', () => set({ harmony: b.dataset.harmony as Harmony })));

$$<HTMLButtonElement>('[data-preset]').forEach((b) =>
  b.addEventListener('click', () => tweenTo({
    hue: Number(b.dataset.hue), light: Number(b.dataset.light), vivid: Number(b.dataset.vivid), harmony: b.dataset.harmonyTo as Harmony,
  })));

$('#theme-reset')?.addEventListener('click', () => tweenTo({ ...DEFAULT_THEME } as Theme));

// Colour wheel: drag (mouse or touch) to set the hue; arrow keys nudge it.
if (wheel) {
  let dragging = false;
  const fromPointer = (e: PointerEvent) => {
    const r = wheel.getBoundingClientRect();
    const deg = (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
    set({ hue: Math.round(wrapHue(deg)) });
  };
  wheel.addEventListener('pointerdown', (e) => { dragging = true; wheel.setPointerCapture(e.pointerId); fromPointer(e); });
  wheel.addEventListener('pointermove', (e) => { if (dragging) fromPointer(e); });
  const stop = () => { dragging = false; };
  wheel.addEventListener('pointerup', stop);
  wheel.addEventListener('pointercancel', stop);
  wheel.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 15 : 3;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { set({ hue: wrapHue(state.hue + step) }); e.preventDefault(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { set({ hue: wrapHue(state.hue - step) }); e.preventDefault(); }
  });
}

// Sheet open / close (native <dialog>: focus is trapped and Esc closes it).
const sheet = $<HTMLDialogElement>('#theme-sheet');
let opener: HTMLElement | null = null;
$$<HTMLElement>('[data-open-theme]').forEach((b) => b.addEventListener('click', () => {
  if (!sheet) return;
  opener = b;
  sheet.showModal();
  b.setAttribute('aria-expanded', 'true');
}));
$$<HTMLElement>('[data-close-theme]').forEach((b) => b.addEventListener('click', () => sheet?.close()));
sheet?.addEventListener('close', () => {
  $$<HTMLElement>('[data-open-theme]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  opener?.focus();
});

apply();
