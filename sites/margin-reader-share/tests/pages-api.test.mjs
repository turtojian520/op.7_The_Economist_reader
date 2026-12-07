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

test('the Worker loads an article from the publication site for each configured reader origin', async () => {
  const articleId = '2026-11-28-001';
  const base = 'https://reader-site.example.workers.dev';
  const site = 'https://margin.fashion';
  const deployment = {READER_ORIGIN: `${site}, ${origin}`, READER_BASE_URL: base};
  const paths = [];
  const reader = createPagesApi(async path => {
    paths.push(path);
    return Response.json({id: articleId, title:'Article', paragraphs:[{id:'p1',text:'Example text.'}]});
  });
  const post = (articleId, readerOrigin) => reader.fetch(new Request(url, {
    method:'POST',
    headers:{Origin:readerOrigin,'Content-Type':'application/json'},
    body:JSON.stringify({articleId}),
  }), deployment);
  for (const readerOrigin of [site, origin]) {
    const response = await post(articleId, readerOrigin);
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('access-control-allow-origin'), readerOrigin);
  }
  assert.equal((await post('../elsewhere', site)).status, 404);
  const articlePath = `${base}/content/articles/${articleId}.json`;
  assert.deepEqual(paths, [articlePath, articlePath]);
});
