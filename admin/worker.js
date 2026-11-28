import { createRemoteJWKSet, jwtVerify } from 'jose';
import { Problem, readEdit, validateCatalog } from './catalog.js';
import { translate } from './translate.js';

const ADMIN = 'https://admin.albertkho.com';
const FILE = 'https://api.github.com/repos/albertkho528/albertkho-site/contents/src/data/projects.json';
const BRANCH = 'main';
const headers = {
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Robots-Tag': 'noindex, nofollow',
};

function json(data, status = 200) {
  return Response.json(data, {status, headers});
}

let keySource;
let lastIssuer;
function signingKeys(issuer) {
  if (issuer !== lastIssuer) {
    keySource = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer));
    lastIssuer = issuer;
  }
  return keySource;
}

async function authorize(request, env, keys) {
  const { ACCESS_ISSUER: issuer, ACCESS_AUD: audience, ADMIN_EMAIL: email } = env;
  if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer ?? '') ||
      !audience || !email?.trim()) throw new Problem(503, 'Access settings are incomplete.');
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) throw new Problem(401, 'Sign in with Cloudflare Access.');
  let claims;
  try {
    ({ payload: claims } = await jwtVerify(token, keys(issuer), {
      algorithms: ['RS256'], issuer, audience, requiredClaims: ['exp', 'sub', 'email'],
    }));
  } catch { throw new Problem(401, 'Your session could not be verified. Sign in again.'); }
  if (typeof claims.email !== 'string' || claims.email.toLowerCase() !== email.trim().toLowerCase()) {
    throw new Problem(403, 'This account cannot edit the portfolio.');
  }
}

function base64(text) {
  const bytes = new TextEncoder().encode(text);
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
}

async function github(env, edit, send) {
  if (!env.GITHUB_TOKEN) throw new Problem(503, 'GitHub access is not configured.');
  const options = {
    method: edit ? 'PUT' : 'GET',
    redirect: 'manual',
    headers: {
      Authorization: 'Bearer ' + env.GITHUB_TOKEN,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'albertkho-portfolio-admin',
      'X-GitHub-Api-Version': '2022-11-28',
      'Cache-Control': 'no-cache',
    },
  };
  if (edit) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify({
      branch: BRANCH, sha: edit.sha, message: 'Update portfolio projects',
      content: base64(JSON.stringify(edit.projects, null, 2) + '\n'),
    });
  }
  const result = await send(edit ? FILE : FILE + '?ref=' + BRANCH, options);
  if (!result.ok) {
    if (edit && result.status === 409) throw new Problem(409, 'The portfolio changed. Copy your edits, then reload the latest version.');
    if (edit && result.status === 422) throw new Problem(422, 'GitHub declined the edit. Check the latest version and the publishing branch rules.');
    throw new Problem(502, 'GitHub could not access the project file. Check the token, branch rules, and repository.');
  }
  const data = await result.json();
  if (edit) return {sha: data.content.sha, commit: data.commit.sha};
  const bytes = Uint8Array.from(atob(data.content), ch => ch.charCodeAt(0));
  const projects = JSON.parse(new TextDecoder().decode(bytes));
  try { validateCatalog(projects); } catch { throw new Problem(502, 'The project file needs attention in GitHub.'); }
  return {sha: data.sha, projects};
}

export function createHandler({keys = signingKeys, send = (...args) => fetch(...args)} = {}) {
  return async function handle(request, env) {
    try {
      const url = new URL(request.url);
      if (url.origin !== ADMIN) throw new Problem(404, 'Unknown hostname.');
      await authorize(request, env, keys);
      if (url.pathname === '/api/projects' || url.pathname === '/api/translate') {
        const translating = url.pathname === '/api/translate';
        if (!translating && request.method === 'GET') return json(await github(env, null, send));
        if (request.method !== (translating ? 'POST' : 'PUT')) throw new Problem(405, 'Unsupported request method.');
        if (request.headers.get('origin') !== ADMIN) throw new Problem(403, 'Open the editor on the admin domain.');
        if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
          throw new Problem(415, 'Send JSON content.');
        }
        return json(translating ? await translate(request, env) : await github(env, await readEdit(request), send));
      }
      if (!['GET','HEAD'].includes(request.method)) throw new Problem(405, 'Use GET or HEAD.');
      if (!['/', '/editor.js', '/editor.css'].includes(url.pathname)) throw new Problem(404, 'Page not found.');
      const asset = await env.ASSETS.fetch(request);
      const response = new Response(asset.body, asset);
      for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      return response;
    } catch (error) {
      if (!(error instanceof Problem)) {
        console.error('Portfolio backend error:', error.name, error.message);
      }
      return json({error: error instanceof Problem ? error.message : 'Request interrupted. Reload to check the saved version.'},
        error instanceof Problem ? error.status : 502);
    }
  };
}

export default { fetch: createHandler() };