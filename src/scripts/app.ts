const $$ = <T extends Element>(sel: string, el: ParentNode = document) => Array.from(el.querySelectorAll<T>(sel));

// ---- dock: highlight the section in view ----
const dockLinks = $$<HTMLAnchorElement>('.dock a');
const spy = new IntersectionObserver((items) => {
  items.forEach((it) => {
    if (!it.isIntersecting) return;
    const key = (it.target as HTMLElement).dataset.spy;
    dockLinks.forEach((a) => a.setAttribute('aria-current', String(a.dataset.key === key)));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
$$<HTMLElement>('[data-spy]').forEach((s) => spy.observe(s));

// ---- language links keep your place on the page ----
$$<HTMLAnchorElement>('[data-lang-link]').forEach((a) => a.addEventListener('click', () => {
  try { localStorage.setItem('ak-lang', a.dataset.langLink!); } catch { /* ignore */ }
  if (location.hash) a.href = a.pathname + location.hash;
}));
