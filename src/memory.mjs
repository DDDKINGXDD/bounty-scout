// Semantic memory for dedupe: Pinecone via the Sprites connector gateway when
// available (key never enters the Sprite), local hashing embeddings otherwise.
//
// On a Sprite, connectors are discovered from the gateway:
//   Sprites 2: http://sprite.internal/v1/gateway/list
//   Sprites 1: https://api.sprites.dev/v1/gateway/list
// and called at <gateway>/<provider>/<connection_id>/<path> with NO auth header
// from our side — the gateway attaches the stored credential.
// Pin manually with PINECONE_GATEWAY_URL=<gateway base for the pinecone connection>.

const GATEWAY_CANDIDATES = [
  process.env.SPRITES_GATEWAY_URL,
  'http://sprite.internal/v1/gateway',
  'https://api.sprites.dev/v1/gateway',
].filter(Boolean);

export function localEmbed(text, dim = 256) {
  const vec = new Float64Array(dim);
  const tokens = String(text).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  for (const t of tokens) {
    let h = 2166136261;
    for (const ch of t) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
    vec[Math.abs(h) % dim] += 1;
  }
  const norm = Math.hypot(...vec) || 1;
  return [...vec].map((v) => v / norm);
}

export function cosine(a, b) {
  let dot = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) dot += a[i] * b[i];
  return dot; // inputs are L2-normalized
}

async function discoverPinecone() {
  if (process.env.PINECONE_GATEWAY_URL) return process.env.PINECONE_GATEWAY_URL.replace(/\/$/, '');
  for (const base of GATEWAY_CANDIDATES) {
    try {
      const res = await fetch(`${base}/list`, { signal: AbortSignal.timeout(3000) });
      if (!res.ok) continue;
      const data = await res.json();
      const list = data.connectors ?? data.connections ?? data.items ?? data ?? [];
      const hit = (Array.isArray(list) ? list : []).find(
        (c) => String(c.provider ?? c.name ?? c.type ?? '').toLowerCase().includes('pinecone'),
      );
      if (hit) {
        const id = hit.connection_id ?? hit.id;
        return `${base}/pinecone/${id}`;
      }
    } catch { /* not on a Sprite, or gateway not reachable — fall through */ }
  }
  return null;
}

export class Memory {
  constructor() {
    this.mode = 'local';
    this.pineconeBase = null;
    this.seen = new Map(); // id -> {title, vector, firstSeen}
  }

  async init() {
    this.pineconeBase = await discoverPinecone();
    if (this.pineconeBase) this.mode = 'pinecone-connector';
    return this.mode;
  }

  /** Embed via Pinecone Inference through the connector; local fallback on any failure. */
  async embed(texts) {
    if (this.pineconeBase) {
      try {
        const res = await fetch(`${this.pineconeBase}/embed`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            model: 'multilingual-e5-large',
            inputs: texts.map((text) => ({ text })),
            parameters: { input_type: 'passage', truncate: 'END' },
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (res.ok) {
          const data = await res.json();
          const vecs = (data.data ?? []).map((d) => {
            const v = d.values ?? d.embedding;
            const norm = Math.hypot(...v) || 1;
            return v.map((x) => x / norm);
          });
          if (vecs.length === texts.length) return vecs;
        }
      } catch { /* fall back to local */ }
      this.mode = 'local (pinecone unreachable)';
    }
    return texts.map((t) => localEmbed(t));
  }

  /** Mark items as new / duplicate-of-seen using semantic similarity. */
  async annotate(items, threshold = 0.82) {
    const texts = items.map((i) => `${i.title} ${i.category} ${i.blurb}`);
    const vecs = await this.embed(texts);
    const fresh = [];
    items.forEach((item, idx) => {
      let dupOf = null;
      for (const [id, rec] of this.seen) {
        if (id !== item.id && rec.vector.length === vecs[idx].length && cosine(rec.vector, vecs[idx]) >= threshold) {
          dupOf = rec.title;
          break;
        }
      }
      item.isNew = !this.seen.has(item.id);
      item.duplicateOf = dupOf;
      if (!this.seen.has(item.id)) {
        this.seen.set(item.id, { title: item.title, vector: vecs[idx], firstSeen: new Date().toISOString() });
        fresh.push(item);
      }
    });
    return fresh;
  }
}
