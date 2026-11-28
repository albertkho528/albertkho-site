const $ = id => document.getElementById(id);
const languages = {en: 'English', id: 'Indonesia', zh: '中文'};
let projects = [], version, selected = 0, lang = 'en', dirty = false, busy = false;
let changedSources = new WeakMap();

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function action(label, click, className) {
  const button = el('button', label, className);
  button.type = 'button';
  button.addEventListener('click', click);
  return button;
}
function status(message, error = false) {
  $('status').textContent = message;
  $('status').dataset.tone = error ? 'error' : '';
}
function controls() {
  $('publish').disabled = busy || !dirty || !version;
  $('reload').disabled = busy;
  $('add').disabled = busy || !version || projects.length >= 80;
  $('editor').inert = busy;
  $('projects').inert = busy;
}
function changed() {
  dirty = true;
  status('Unpublished changes');
  controls();
}
function translation(value, language) {
  return typeof value === 'string' ? value : value?.[language] ?? '';
}
function list() {
  $('projects').replaceChildren(...projects.map((p, i) => {
    const item = el('li');
    const button = action(translation(p.name, 'en') || 'Untitled project', () => { selected = i; render(); });
    button.append(el('small', translation(p.kind, 'en') || 'Uncategorized'));
    button.setAttribute('aria-current', String(i === selected));
    item.append(button);
    return item;
  }));
}
function field(label, value, write, {area = false, max = 3000, options} = {}) {
  const wrap = el('label', label, 'field');
  const input = el(options ? 'select' : area ? 'textarea' : 'input');
  if (options) for (const [key, text] of Object.entries(options)) input.add(new Option(text, key));
  else input.maxLength = max;
  input.value = value;
  input.addEventListener(options ? 'change' : 'input', () => { changed(); write(input.value); });
  wrap.append(input);
  return wrap;
}
function localized(target, key, label, settings) {
  const inputValue = typeof target[key] === 'string' && lang !== 'en' ? '' : translation(target[key], lang);
  return field(label, inputValue, value => {
    const old = target[key];
    if (!old || typeof old === 'string') target[key] = {en: old || ''};
    target[key][lang] = value;
    if (lang === 'en') {
      const keys = changedSources.get(target) ?? new Set();
      keys.add(key);
      changedSources.set(target, keys);
    }
    if (lang === 'en' && ['name', 'kind'].includes(key)) list();
  }, settings);
}
function move(offset) {
  const next = selected + offset;
  [projects[next],projects[selected]] = [projects[selected],projects[next]];
  selected = next;
  changed(); render();
}
function render() {
  list(); controls();
  const editor = $('editor');
  editor.replaceChildren();
  const p = projects[selected];
  if (!p) { editor.append(el('p', 'Add a project to start your portfolio.', 'empty')); return; }
  const head = el('div', undefined, 'editorhead');
  const tools = el('div', undefined, 'row');
  const up = action('Move up', () => move(-1)), down = action('Move down', () => move(1));
  up.disabled = selected === 0; down.disabled = selected === projects.length - 1;
  tools.append(up, down, action('Remove', () => {
    if (!confirm('Remove this project from the list? Publishing will update the website.')) return;
    projects.splice(selected, 1);
    selected = Math.max(0, Math.min(selected, projects.length - 1));
    changed(); render();
  }, 'danger'));
  head.append(el('h2', 'Project details'), tools);
  const copy = el('div', undefined, 'block');
  const tabs = el('div', undefined, 'tabs');
  for (const [key, name] of Object.entries(languages)) {
    const tab = action(name, () => { lang = key; render(); });
    tab.setAttribute('aria-pressed', String(key === lang));
    tabs.append(tab);
  }
  copy.append(tabs, action('Translate from English', () => translateProject(p)),
    el('p', 'Generate Indonesian and Chinese drafts, then review either language. Blank translations follow the English text.', 'hint'),
    localized(p,'name','Project title',{max:160}), localized(p,'kind','Category',{max:100}),
    localized(p,'body','Description',{area:true}));
  const media = el('div', undefined, 'block');
  media.append(el('h3','Tags and screenshot'), field('Technology tags (comma-separated)', (p.stack ?? []).join(', '), value => {
    p.stack = value.split(',').map(t => t.trim()).filter(Boolean);
  }), field('Screenshot', p.image ?? '', value => {
    if (value) { p.image = value; p.imageAlt ??= ''; } else { delete p.image; delete p.imageAlt; }
    render();
  }, {options:{'':'None',btc:'Bitcoin study',intikepri:'INTI Kepri',waterstop:'Waterstop'}}));
  if (p.image) media.append(localized(p,'imageAlt','Screenshot description',{max:300}));
  const links = el('div', undefined, 'block'), linkHead = el('div', undefined, 'sectionhead');
  const addLink = action('Add link', () => { p.links.push({href:'',label:''}); changed(); render(); });
  addLink.disabled = p.links.length >= 8;
  linkHead.append(el('h3','Project links'), addLink); links.append(linkHead);
  p.links.forEach((link, i) => {
    const card = el('div', undefined, 'linkcard'), row = el('div', undefined, 'sectionhead');
    const check = el('label', undefined, 'check'), checkbox = el('input');
    checkbox.type = 'checkbox'; checkbox.checked = Boolean(link.primary);
    checkbox.addEventListener('change', () => { link.primary = checkbox.checked; changed(); });
    check.append(checkbox, 'Primary button');
    row.append(check, action('Remove link', () => { p.links.splice(i,1); changed(); render(); }));
    card.append(localized(link,'label','Button label',{max:100}), field('Destination URL',link.href, v => {link.href = v;},{max:2048}),row);
    links.append(card);
  });
  editor.append(head,copy,media,links);
}

function completeTranslations(value) {
  if (typeof value === 'string') return value.trim();
  const en = value?.en?.trim() ?? '';
  const overrides = {};
  for (const key of ['id','zh']) if (value?.[key]?.trim()) overrides[key] = value[key].trim();
  return Object.keys(overrides).length ? {en, ...overrides} : en;
}
function textFields(p) {
  const fields = [[p,'name'],[p,'kind'],[p,'body'],...p.links.map(link => [link,'label'])];
  if (p.image) fields.push([p,'imageAlt']);
  return fields;
}
async function translateProject(p) {
  const pending = [];
  let replace = false;
  for (const [target,key] of textFields(p)) {
    const value = target[key], text = translation(value,'en').trim();
    if (!text) continue;
    const stale = changedSources.get(target)?.has(key);
    const languages = ['id','zh'].filter(code => stale || typeof value === 'string' || !value?.[code]?.trim());
    if (languages.some(code => typeof value === 'object' && value?.[code]?.trim())) replace = true;
    if (languages.length) pending.push({target,key,text,languages});
  }
  if (!pending.length) { status('Nothing to translate. Add English text or clear a translation to regenerate it.'); return; }
  if (replace && !confirm('Replace translations for fields whose English text you edited? Other translations will be kept.')) return;
  busy = true; controls(); status('Generating Indonesian and Chinese drafts…');
  try {
    const drafts = await api({method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(pending.map(({text,languages}) => ({text,languages})))}, '/api/translate');
    pending.forEach(({target,key,text},i) => {
      target[key] = {...(typeof target[key] === 'object' ? target[key] : {}), en:text, ...drafts[i]};
      changedSources.get(target)?.delete(key);
    });
    lang = 'id'; changed(); render(); status('Translation drafts ready. Review Indonesia and 中文, then publish.');
  } catch (e) { status(e.message,true); }
  finally { busy = false; controls(); }
}
function prepare() {
  const copy = structuredClone(projects);
  for (const [index, p] of copy.entries()) {
    for (const [obj,key] of textFields(p)) {
      obj[key] = completeTranslations(obj[key]);
      if (!translation(obj[key],'en')) {
        selected = index; lang = 'en'; render();
        throw Error('Enter the English ' + ({name:'title', kind:'category', body:'description', label:'button label', imageAlt:'screenshot description'})[key] + ' for project ' + (index+1) + '.');
      }
    }
  }
  return copy;
}
async function api(options, path = '/api/projects') {
  const res = await fetch(path, {cache:'no-store', ...options});
  if (!res.headers.get('content-type')?.includes('application/json')) throw Error('Session unavailable. Open the editor in another tab to sign in, then retry.');
  const body = await res.json();
  if (!res.ok) throw Error(body.error || 'Request failed.');
  return body;
}
async function load() {
  if (dirty && !confirm('Discard unpublished changes and reload the saved portfolio?')) return;
  busy = true; controls();
  try {
    const data = await api();
    projects = data.projects; version = data.sha; selected = 0; dirty = false; changedSources = new WeakMap();
    status('All changes saved'); render();
  } catch (e) { status(e.message, true); }
  finally { busy = false; controls(); }
}
$('publish').addEventListener('click', async () => {
  try {
    const copy = prepare();
    if (!confirm('Publish this project list to albertkho.com in all three languages?')) return;
    busy = true; controls(); status('Saving to GitHub…');
    const data = await api({method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({sha:version,projects:copy})});
    projects = copy; version = data.sha; dirty = false;
    status('Saved in commit ' + data.commit.slice(0,7) + '. Check your hosting deployment for the live update.');
    render();
  } catch (e) { status(e.message,true); }
  finally { busy = false; controls(); }
});
$('add').addEventListener('click', () => {
  selected = projects.length; lang = 'en'; projects.push({name:'',kind:'',body:'',links:[]});
  changed(); render(); $('editor').querySelector('input')?.focus();
});
$('reload').addEventListener('click',load);
window.addEventListener('beforeunload', event => { if (dirty) {event.preventDefault(); event.returnValue = '';} });
load();
