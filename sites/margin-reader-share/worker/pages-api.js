import catalog from '../demo-public/content/catalog.json' with {type: 'json'};
import {articlePath} from '../src/article-path.js';
import {createLookupService, isReaderOrigin, respond} from './lookup.js';

const apiPaths = new Set(['/api/lookup', '/api/summary', '/api/ai/status']);
export function createPagesApi(fetcher = globalThis.fetch) {
  async function loadArticle(id, _request, env) {
    const path = articlePath(id);
    if (!path) return null;
    const demo = catalog.articles.find(article => article.id === id);
    if (demo) return demo;
    if (!env.READER_BASE_URL) return null;

    const response = await fetcher(env.READER_BASE_URL + path);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('Article store unavailable');
    const article = await response.json();
    if (article.id !== id || !Array.isArray(article.paragraphs)) throw new Error('Invalid article data');
    return article;
  }

  const lookup = createLookupService({loadArticle});

  return {
    async fetch(request, env) {
      const {pathname} = new URL(request.url);
      if (!apiPaths.has(pathname)) return respond({error: '接口不存在。'}, 404);

      const origin = request.headers.get('Origin');
      if (!isReaderOrigin(origin, env.READER_ORIGIN)) {
        return respond({error: '请在当前阅读器中发起查询。', code: 'origin_mismatch'}, 403);
      }
      const cors = {
        'Access-Control-Allow-Origin': origin,
        'Vary': 'Origin',
      };

      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            ...cors,
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
          },
        });
      }

      const response = await lookup(request, env);
      const headers = new Headers(response.headers);
      for (const [name, value] of Object.entries(cors)) headers.set(name, value);
      return new Response(response.body, {status: response.status, headers});
    },
  };
}

export default createPagesApi();
