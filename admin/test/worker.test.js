import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {generateKeyPair, SignJWT} from 'jose';
import {createHandler} from '../worker.js';
import {MAX_BYTES, validateCatalog} from '../catalog.js';

const origin = 'https://admin.albertkho.com';
const file = 'https://api.github.com/repos/albertkho528/albertkho-site/contents/src/data/projects.json';
const sha = 'b'.repeat(40);
const projects = JSON.parse(readFileSync(new URL('../../src/data/projects.json',import.meta.url)));
const env = {ACCESS_ISSUER:'https://example.cloudflareaccess.com', ACCESS_AUD:'app-audience',
  ADMIN_EMAIL:'owner@example.test', GITHUB_TOKEN:'local-test-fixture', ASSETS:{fetch:() => new Response('Editor')}};
const pair = await generateKeyPair('RS256');

async function sign(overrides = {}, key = pair.privateKey) {
  return new SignJWT({email:env.ADMIN_EMAIL, iss:env.ACCESS_ISSUER, aud:[env.ACCESS_AUD],
    sub:'test-user', exp:Math.floor(Date.now()/1000)+300, ...overrides})
    .setProtectedHeader({alg:'RS256'}).sign(key);
}
const token = await sign();

function fixture(send = () => { throw Error('Unexpected GitHub request'); }) {
  const calls = [];
  const handle = createHandler({keys:() => pair.publicKey, send:(...args) => { calls.push(args); return send(...args); }});
  const run = (path, opts = {}, config = env) => handle(new Request(new URL(path,origin), opts), config);
  return {run,calls};
}
function write(body = {sha,projects}, extraHeaders = {}) {
  return {method:'PUT',headers:{'Cf-Access-Jwt-Assertion':token,Origin:origin,'Content-Type':'application/json',...extraHeaders},
    body:JSON.stringify(body)};
}
const signed = {headers:{'Cf-Access-Jwt-Assertion':token}};

test('the catalog currently in the repository satisfies the editor schema', () => {
  validateCatalog(projects);
});
test('private HTML, assets, and API require a signed assertion', async () => {
  const {run,calls} = fixture();
  for (const path of ['/','/editor.js','/editor.css','/api/projects']) assert.equal((await run(path)).status,401);
  assert.equal((await run('/api/projects',write(undefined,{'Cf-Access-Jwt-Assertion':''}))).status,401);
  assert.equal((await run('https://other.example/',signed)).status,404);
  assert.equal((await run('/',signed,{...env,ACCESS_ISSUER:''})).status,503);
  assert.equal(calls.length,0);
});
test('issuer, audience, lifetime, signature, and owner identity are enforced', async () => {
  const {run,calls} = fixture();
  const other = await generateKeyPair('RS256');
  for (const t of [await sign({iss:'https://another.cloudflareaccess.com'}),await sign({aud:'other-app'}),
    await sign({exp:1}), await sign({nbf:Math.floor(Date.now()/1000)+300}), await sign({},other.privateKey)]) {
    assert.equal((await run('/',{headers:{'Cf-Access-Jwt-Assertion':t}})).status,401);
  }
  assert.equal((await run('/',{headers:{'Cf-Access-Jwt-Assertion':await sign({email:'other@example.test'})}})).status,403);
  const allowed = await run('/',signed);
  assert.equal(await allowed.text(),'Editor');
  assert.equal(allowed.headers.get('cache-control'),'no-store');
  assert.match(allowed.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  assert.equal(calls.length,0);
});
test('read returns the catalog and version without disclosing the repository credential', async () => {
  const {run,calls} = fixture(() => Response.json({sha,content:Buffer.from(JSON.stringify(projects)).toString('base64')}));
  const res = await run('/api/projects',signed);
  assert.deepEqual(await res.json(),{sha,projects});
  assert.equal(calls[0][0],file+'?ref=main');
});
test('publish writes UTF-8 to the fixed file and branch using the supplied version', async () => {
  const {run,calls} = fixture(() => Response.json({content:{sha:'new'},commit:{sha:'commit'}}));
  const res = await run('/api/projects',write());
  assert.deepEqual(await res.json(),{sha:'new',commit:'commit'});
  const [[url,options]] = calls;
  assert.equal(url,file); assert.equal(options.method,'PUT');
  const body = JSON.parse(options.body);
  assert.equal(body.sha,sha); assert.equal(body.branch,'main');
  assert.equal(Buffer.from(body.content,'base64').toString('utf8'),JSON.stringify(projects,null,2)+'\n');
});
test('rejects cross-origin, invalid, and oversized writes before calling GitHub', async () => {
  const {run,calls} = fixture();
  assert.equal((await run('/api/projects',write(undefined,{Origin:'https://albertkho.com'}))).status,403);
  assert.equal((await run('/api/projects',write(undefined,{'Content-Type':'text/plain'}))).status,415);
  assert.equal((await run('/api/projects',write({sha,projects,path:'other.json'}))).status,400);
  const invalid = [{name:'Example', kind:'Study', body:'Summary', links:[{label:'Open',href:'ftp://example.test'}]}];
  assert.equal((await run('/api/projects',write({sha,projects:invalid}))).status,400);
  assert.equal((await run('/api/projects',write('a'.repeat(MAX_BYTES)))).status,413);
  assert.equal(calls.length,0);
});
test('conflicting edits are reported without a retry or overwrite', async () => {
  const {run,calls} = fixture(() => new Response(null,{status:409}));
  assert.equal((await run('/api/projects',write())).status,409);
  assert.equal(calls.length,1);
});

test('translations produce selected drafts, with owner and origin checks before any inference', async () => {
  const {run,calls} = fixture();
  const inferences = [];
  const configured = {...env, AI:{async run(model,input) {
    assert.equal(model,'@cf/meta/m2m100-1.2b');
    inferences.push(input);
    return {translated_text:input.target_lang + ' draft'};
  }}};
  const post = {...write([{text:'Research',languages:['id','zh']},{text:'Open',languages:['zh']}]),method:'POST'};
  assert.equal((await run('/api/translate',{...post,headers:{...post.headers,Origin:'https://other.test'}},configured)).status,403);
  assert.equal((await run('/api/translate',{...post,headers:{}},configured)).status,401);
  assert.equal((await run('/api/translate',{...post,body:'[]'},configured)).status,400);
  assert.equal(inferences.length,0);
  const response = await run('/api/translate',post,configured);
  assert.deepEqual(await response.json(),[{id:'id draft',zh:'zh draft'},{zh:'zh draft'}]);
  assert.equal(inferences.length,3);
  assert.equal(calls.length,0);
  assert.equal((await run('/api/translate',post,env)).status,503);
});

test('English-only and partial translations can publish without generated copy', () => {
  validateCatalog([{name:'Market Lab',kind:{en:'Simulation',id:'Simulasi'},body:'English fallback',links:[]}]);
});
