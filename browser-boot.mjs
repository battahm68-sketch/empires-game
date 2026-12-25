// Offline runtime: route /api/* to the bundled game logic (no server).
import { handleRequest } from './browser-api.mjs';
const realFetch = window.fetch.bind(window);
window.fetch = async function (input, init) {
  const raw = typeof input === 'string' ? input : (input && input.url) || '';
  let path = raw;
  if (/^https?:/i.test(raw)) { const u = new URL(raw); path = u.pathname + u.search; }
  if (!path.startsWith('/api')) return realFetch(input, init);
  const method = ((init && init.method) || 'GET').toUpperCase();
  const bodyText = init && init.body != null ? String(init.body) : '';
  const req = { method: method, url: path, async *[Symbol.asyncIterator]() { if (bodyText) yield bodyText; } };
  let status = 200; let payload = ''; let headers = {};
  const res = {
    writeHead(s, h) { status = s; headers = h || {}; },
    setHeader(k, v) { headers[k] = v; },
    end(b) { if (b !== undefined && b !== null) payload = typeof b === 'string' ? b : new TextDecoder().decode(b); }
  };
  try { await handleRequest(req, res); }
  catch (e) { status = 500; payload = JSON.stringify({ error: String((e && e.message) || e) }); }
  return { ok: status >= 200 && status < 300, status: status, headers: headers, json: async () => JSON.parse(payload || 'null'), text: async () => payload };
};
window.EMPIRES_OFFLINE = true;
