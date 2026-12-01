import catalog from '../demo-public/content/catalog.json' with {type: 'json'};
import {createLookupService, respond} from './lookup.js';

const apiPaths = new Set(['/api/lookup', '/api/summary', '/api/ai/status']);
const lookup = createLookupService({loadCatalog: async () => catalog});

export default {
  async fetch(request, env) {
    const {pathname} = new URL(request.url);
    if (!apiPaths.has(pathname)) return respond({error: '接口不存在。'}, 404);

    const origin = request.headers.get('Origin');
    if (!env.READER_ORIGIN || origin !== env.READER_ORIGIN) {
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
