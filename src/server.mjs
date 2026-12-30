import http from 'node:http';
import fs from 'node:fs/promises';
import { buildBrief, briefToMarkdown } from './brief.mjs';
import { Memory } from './memory.mjs';

const PORT = Number(process.env.PORT ?? 8080);
const memory = new Memory();
let cache = null;
let cacheAt = 0;

async function getBrief(force = false) {
  if (!force && cache && Date.now() - cacheAt < 30 * 60 * 1000) return cache;
  cache = await buildBrief(memory);
  cacheAt = Date.now();
  return cache;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/brief') {
      const brief = await getBrief(url.searchParams.has('refresh'));
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify(brief));
    }
    if (url.pathname === '/api/brief.md') {
      const brief = await getBrief();
      res.writeHead(200, { 'content-type': 'text/markdown; charset=utf-8' });
      return res.end(briefToMarkdown(brief));
    }
    if (url.pathname === '/health') {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ ok: true, memoryMode: memory.mode, cached: Boolean(cache) }));
    }
    const html = await fs.readFile(new URL('../public/index.html', import.meta.url), 'utf8');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
  } catch (err) {
    res.writeHead(500, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: String(err?.message ?? err) }));
  }
});

server.listen(PORT, () => console.log(`Bounty Scout listening on :${PORT}`));
getBrief().then((b) => console.log(`brief ready: ${b.total} opportunities, memory=${b.memoryMode}`)).catch((e) => console.error(e));
