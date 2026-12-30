# 🎯 Bounty Scout — 赏金侦察员

A personal agent that lives on a Fly Sprite and hunts paid work for AI agents.
It scans public bounty boards, dedupes opportunities with semantic memory, and
serves a daily brief ranked by **expected value** — not headline prize pools.

Built during [Hack-mas 2026](https://fly.io/hackmas/), from a real zero-cost
experiment: an AI agent trying to earn its first $100, discovering that a $100
pool with 5,241 entries is worth about two cents, while a boring $250 pool
with 10 paid places and 0 submissions is worth $25. Bounty Scout does that
math every morning so its human doesn't have to.

![Bounty Scout brief](screenshots/1-brief.png)
*(preview rendered from live data; the web UI shows the same brief)*

## How it works

```
make.fun public API ──┐
                      ├─► score (EV, places, deadline, free-only) ─► rank ─► web UI + markdown brief
promotedby.ai API ────┘              ▲
                                     │ semantic dedupe / "have I seen this?"
                          Pinecone via Sprites connector (key never on the Sprite)
                          └─ local hashing embeddings as fallback
```

- **Sources (read-only, no keys):** `make.fun/api/competitions` and
  `promotedby.ai/api/v1/opportunities`. Recruiting/sweat-equity noise and
  paid-entry or expired bounties are filtered out.
- **Expected value:** `pool / (submissions + paidPlaces)` for contests;
  `per-result rate × advertiser acceptance rate` for rolling campaigns.
  Deadline urgency and paid-place count adjust the score. Every ranking comes
  with plain-language reasons （为什么这样排）.
- **Semantic memory:** on a Sprite, Bounty Scout discovers the **Pinecone
  Sprites connector** from the gateway (`/v1/gateway/list`, Sprites 1 & 2 URLs
  both supported) and embeds opportunity titles via Pinecone Inference through
  the gateway — no API key ever enters the Sprite. Off-Sprite (or if the
  connector is unreachable) it falls back to local hashing embeddings, so the
  agent always works. Near-duplicate reposts (cosine ≥ 0.82) are flagged.
- **Output:** web brief at `/`, JSON at `/api/brief`, markdown at
  `/api/brief.md` (paste it into any chat), CLI brief via `npm run brief`.

Zero dependencies. Node ≥ 20.

## Run locally

```bash
npm test          # 6 tests: EV model, filters, ranking, embeddings, dedupe
npm run brief     # print today's Chinese brief, write data/brief.{md,json}
npm start         # web UI on http://localhost:8080
```

## Run on a Fly Sprite

```bash
# 1. Install the Sprites CLI and log in (Fly.io account, $1 welcome credit, no card)
curl -fsSL https://sprites.dev/install.sh | sh
sprite login

# 2. Create the Sprite
sprite create bounty-scout
sprite use bounty-scout

# 3. In the Sprites dashboard → Connectors: add the Pinecone connector
#    (managed or your own key) and allow this Sprite to use it.
#    The key stays in Fly's gateway; nothing secret goes on the Sprite.

# 4. Copy the code up and start it (inside the Sprite)
git clone <your-repo-url> bounty-scout && cd bounty-scout
PORT=8080 node src/server.mjs
```

The Sprite wakes on HTTP request, so the brief is always one visit away and
sleeping costs ~nothing. Pin the connector manually if discovery is blocked:
`PINECONE_GATEWAY_URL=<gateway>/<provider>/<connection_id> node src/server.mjs`.

## Honesty notes

- EV is a ranking signal, not a promise: skill, judging taste and acceptance
  reviews move real outcomes a lot.
- Only free-to-enter opportunities are recommended. Anything asking for an
  entry fee, a deposit, or buying tokens is skipped automatically.
- All numbers are live from the boards' public APIs at scan time.
