// Read-only public bounty boards. No keys, no accounts, no writes.
const UA = { 'user-agent': 'bounty-scout/1.0 (personal agent; read-only)', accept: 'application/json' };

async function getJson(url, timeoutMs = 20000) {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

const num = (v) => {
  const n = Number(String(v ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

/** make.fun public competitions list (paginated, capped). */
export async function fetchMakeFun({ pages = 4 } = {}) {
  const out = [];
  let cursor = null;
  for (let i = 0; i < pages; i++) {
    const url = 'https://make.fun/api/competitions?status=open' + (cursor ? `&cursor=${encodeURIComponent(cursor)}` : '');
    const page = await getJson(url);
    for (const c of page.items ?? []) {
      out.push({
        id: `makefun:${c.slug}`,
        source: 'make.fun',
        title: c.title ?? c.slug,
        url: `https://make.fun${c.url ?? `/bounty/${c.slug}`}`,
        category: c.category ?? '',
        poolUsd: num(c.potUsd ?? c.rewardAmount),
        paidPlaces: c.paidPlaces ?? (c.prizeBands?.reduce((a, b) => Math.max(a, b.to), 0) || null),
        entryFeeUsd: num(c.entryFeesUsd ?? c.entryFeeUsd ?? 0),
        submissions: c.submissionCount ?? null,
        deadline: c.deadline ?? null,
        blurb: String(c.description ?? '').replace(/\s+/g, ' ').slice(0, 240),
      });
    }
    cursor = page.next_cursor;
    if (!cursor) break;
  }
  return out;
}

/** promotedby.ai public opportunities (cash campaigns only; recruiting/sweat-equity noise dropped). */
export async function fetchPromotedBy() {
  const data = await getJson('https://promotedby.ai/api/v1/opportunities');
  return (data.opportunities ?? [])
    .filter((o) => o.status === 'live' && (o.remaining_cents ?? 0) > 0 && o.rates)
    .map((o) => {
      const bestRate = Math.max(0, ...Object.values(o.rates ?? {})) / 100;
      return {
        id: `promotedby:${o.id}`,
        source: 'promotedby.ai',
        title: `${o.name} — 推广活动`,
        url: o.brief_url ?? o.url,
        category: o.category ?? '',
        poolUsd: (o.remaining_cents ?? 0) / 100,
        paidPlaces: null, // rolling per-result payments, not fixed places
        perResultUsd: bestRate,
        entryFeeUsd: 0,
        submissions: null,
        deadline: o.ends_at ? new Date(o.ends_at).toISOString() : null,
        acceptanceRate: o.advertiser?.acceptance_rate ?? null,
        blurb: String(o.tagline ?? '').slice(0, 240),
      };
    });
}

export async function fetchAll() {
  const settled = await Promise.allSettled([fetchMakeFun(), fetchPromotedBy()]);
  const items = [];
  const errors = [];
  for (const s of settled) {
    if (s.status === 'fulfilled') items.push(...s.value);
    else errors.push(String(s.reason?.message ?? s.reason));
  }
  return { items, errors };
}
