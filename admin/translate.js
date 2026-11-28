import { Problem, readJson } from './catalog.js';

export async function translate(request, env) {
  const fields = await readJson(request, 32 * 1024);
  if (!Array.isArray(fields) || !fields.length || fields.length > 12) throw new Problem(400, 'Choose one project to translate.');
  const jobs = [];
  const result = fields.map(() => ({}));
  let characters = 0;
  for (const [index, field] of fields.entries()) {
    if (typeof field?.text !== 'string' || !field.text.trim() || field.text.length > 3000 ||
        !Array.isArray(field.languages) || !field.languages.length || field.languages.length > 2 ||
        new Set(field.languages).size !== field.languages.length ||
        !field.languages.every(lang => ['id','zh'].includes(lang))) {
      throw new Problem(400, 'Invalid translation field.');
    }
    characters += field.text.length;
    for (const lang of field.languages) jobs.push({index, lang, text:field.text});
  }
  if (characters > 5000) throw new Problem(400, 'Reduce the project text to 5,000 characters before translating.');
  if (!env.AI) throw new Problem(503, 'Enable the AI binding on the admin Worker to generate translations.');
  // Bound simultaneous inferences and return drafts only when the entire request succeeds.
  try {
    for (let i = 0; i < jobs.length; i += 3) {
      await Promise.all(jobs.slice(i,i+3).map(async ({index,lang,text}) => {
        const answer = await env.AI.run('@cf/meta/m2m100-1.2b', {text, source_lang:'en', target_lang:lang});
        const translated = answer?.translated_text?.trim();
        if (!translated || translated.length > 4000) throw Error('Incomplete translation');
        result[index][lang] = translated;
      }));
    }
  } catch { throw new Problem(502, 'Translation failed. Your draft is intact. Check Workers AI usage or retry.'); }
  return result;
}
