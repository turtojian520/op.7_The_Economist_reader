import assert from 'node:assert/strict';
import test from 'node:test';
import worker, {createPagesApi} from '../worker/pages-api.js';

const origin = 'https://reader.github.io';
const env = {READER_ORIGIN: origin};
const url = 'https://reader-api.example.workers.dev/api/summary';
const preflight = site => new Request(url, {
  method: 'OPTIONS',
  headers: {
    Origin: site,
    'Access-Control-Request-Method': 'POST',
    'Access-Control-Request-Headers': 'content-type',
  },
});

test('Pages can preflight and receive API errors across origins', async () => {
  const allowed = await worker.fetch(preflight(origin), env);
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get('access-control-allow-origin'), origin);

  const denied = await worker.fetch(preflight('https://another.example'), env);
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get('access-control-allow-origin'), null);

  const post = articleId => worker.fetch(new Request(url, {
    method: 'POST',
    headers: {Origin: origin, 'Content-Type': 'application/json'},
    body: JSON.stringify({articleId}),
  }), env);

  const demo = await post('margin-demo-reading');
  assert.equal(demo.status, 503);
  assert.equal(demo.headers.get('access-control-allow-origin'), origin);
  assert.equal((await demo.json()).code, 'not_configured');

  const unknown = await post('unknown');
  assert.equal(unknown.status, 404);
  assert.equal((await unknown.json()).code, 'article_not_found');
});

test('the Worker loads one article from the configured Pages project', async () => {
  const articleId = '2026-11-28-001';
  const base = origin + '/project';
  const paths = [];
  const reader = createPagesApi(async path => {
    paths.push(path);
    return Response.json({id: articleId, title:'Article', paragraphs:[{id:'p1',text:'Example text.'}]});
  });
  const post = articleId => reader.fetch(new Request(url, {
    method:'POST',
    headers:{Origin:origin,'Content-Type':'application/json'},
    body:JSON.stringify({articleId}),
  }), {...env, READER_BASE_URL:base});
  assert.equal((await post(articleId)).status, 503);
  assert.equal((await post('../elsewhere')).status, 404);
  assert.deepEqual(paths, [base+'/content/articles/'+articleId+'.json']);
});
