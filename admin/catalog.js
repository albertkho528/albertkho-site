export class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const MAX_BYTES = 256 * 1024;

function requireValue(condition, message) {
  if (!condition) throw new Problem(400, message);
}

function record(value, keys, field) {
  requireValue(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every(key => keys.includes(key)), `Invalid fields in ${field}.`);
}

function string(value, max, field) {
  requireValue(typeof value === 'string' && value.trim().length > 0 && value.length <= max &&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value), `Check ${field} (1–${max} characters).`);
}

function translated(value, max, field) {
  if (typeof value === 'string') return string(value, max, field);
  record(value, ['en', 'id', 'zh'], field);
  string(value.en, max, field + ' (en)');
  for (const lang of ['id', 'zh']) {
    if (value[lang] !== undefined) string(value[lang], max, field + ' (' + lang + ')');
  }
}

export function validateCatalog(projects) {
  requireValue(Array.isArray(projects) && projects.length <= 80, 'Use up to 80 projects.');
  projects.forEach((p, i) => {
    const field = 'project ' + (i + 1);
    record(p, ['name','kind','body','stack','image','imageAlt','links'], field);
    translated(p.name, 160, field + ' title');
    translated(p.kind, 100, field + ' category');
    translated(p.body, 3000, field + ' description');
    if (p.image !== undefined) {
      requireValue(['btc','intikepri','waterstop'].includes(p.image), 'Choose an available screenshot.');
      translated(p.imageAlt, 300, field + ' image description');
    } else {
      requireValue(p.imageAlt === undefined, 'Choose a screenshot for the image description.');
    }
    if (p.stack !== undefined) {
      requireValue(Array.isArray(p.stack) && p.stack.length <= 16, 'Use up to 16 tags per project.');
      p.stack.forEach(tag => string(tag, 80, field + ' tag'));
    }
    requireValue(Array.isArray(p.links) && p.links.length <= 8, 'Use up to eight links per project.');
    for (const link of p.links) {
      record(link, ['href','label','primary'], field + ' link');
      translated(link.label, 100, field + ' link label');
      string(link.href, 2048, field + ' URL');
      let url;
      try { url = new URL(link.href); } catch { /* invalid URL */ }
      requireValue(url?.protocol === 'https:' && !url.username && !url.password &&
        /^https:\/\//i.test(link.href) && !/[\s\\]/u.test(link.href), 'Enter a full HTTPS link without credentials.');
      requireValue(link.primary === undefined || typeof link.primary === 'boolean', 'Invalid button style.');
    }
  });
  requireValue(new TextEncoder().encode(JSON.stringify(projects, null, 2) + '\n').length <= MAX_BYTES,
    'The formatted catalog exceeds 256 KiB.');
}

export async function readJson(request, limit = MAX_BYTES) {
  if (Number(request.headers.get('content-length')) > limit) throw new Problem(413, 'Request is too large.');
  const reader = request.body?.getReader();
  if (!reader) throw new Problem(400, 'Missing edit.');
  const buffer = new Uint8Array(limit);
  let size = 0;
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    if (size + value.length > limit) {
      await reader.cancel();
      throw new Problem(413, 'Request is too large.');
    }
    buffer.set(value, size);
    size += value.length;
  }
  try { return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(buffer.subarray(0, size))); }
  catch { throw new Problem(400, 'Invalid JSON edit.'); }
}

export async function readEdit(request) {
  const edit = await readJson(request);
  record(edit, ['sha', 'projects'], 'edit');
  requireValue(typeof edit.sha === 'string' && /^[a-f0-9]{40}$/.test(edit.sha), 'Reload the portfolio version.');
  validateCatalog(edit.projects);
  return edit;
}
