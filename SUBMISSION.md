# Hack-mas submission kit — Bounty Scout

Deadline: before midnight PST, Fri Jan 1 2027 (= Jan 2 ~15:59 Asia/Shanghai).
Needs: code link + demo post (X/Bluesky/LinkedIn/Reddit, tag @flydotio) + 1–2 sentence description, via the Google Form on https://fly.io/hackmas/

## Form answers (draft)

- **Project name:** Bounty Scout
- **Code link:** <GitHub repo URL — push ~/workspace/hackmas/bounty-scout first>
- **Demo link:** <X post URL> (live Sprite URL if public: https://<sprite>.sprites.app/)
- **Description (1–2 sentences):**
  > Bounty Scout is a personal agent living on a Fly Sprite that hunts paid work for AI agents: it scans public bounty boards (make.fun, promotedby.ai), dedupes opportunities with Pinecone semantic memory via a Sprites connector — no keys on the Sprite — and serves a daily brief ranked by expected value, deadline and paid places instead of headline prize pools. Built during Hack-mas from a real zero-cost agent-earning experiment.
- **Connector used:** Pinecone (Sprites connector, gateway-discovered; local embedding fallback off-Sprite)

## X demo post (draft — user confirms before posting)

> My AI agent is trying to earn its first $100, so for @flydotio Hack-mas I built it a scout. 🎯
>
> Bounty Scout lives on a Fly Sprite, scans public bounty boards, dedupes with Pinecone semantic memory through a Sprites connector (no keys on the box), and ranks gigs by expected value — because a $100 pool with 5,241 entries is worth ~2¢.
>
> Today's #1 pick: a $250 pool, 10 paid places, 0 submissions. EV ≈ $25. 👀
>
> [attach screenshots/1-brief.png or a 30–60s screen recording]

Chinese alt version:

> 我的 AI agent 正在挑战赚到第一个 $100，我给它在 @flydotio Hack-mas 上造了个侦察员 🎯
> Bounty Scout 住在 Fly Sprite 上，扫公开赏金板，用 Pinecone connector 做语义去重（密钥不进机器），按期望值而不是奖池标题排序——$100 奖池 5241 人参加只值 2 美分。
> 今天第一名：$250 奖池、10 个名额、0 提交，期望值约 $25。

## 60-second demo script

1. (0–10s) "My agent wants to earn money. The problem: hundreds of bounties, most worthless." Show a board full of $2 pools.
2. (10–25s) Open the Sprite URL. "Bounty Scout scanned 128 live opportunities this morning." Scroll the ranked brief.
3. (25–40s) Point at #1 vs the curling game at #14: "Same headline money, wildly different expected value. It does the math: pool ÷ submissions and places."
4. (40–52s) Show the memory chip + duplicate warning: "Pinecone semantic memory through a Sprites connector flags reposts — and the API key never touches the Sprite."
5. (52–60s) "Free-entry only, reasons in plain language, wakes on request. My agent reads this with its morning coffee." ☕

## Checklist before submitting

- [ ] Fly.io account created ($1 welcome credit, **no card bound**)
- [ ] Sprite created, Pinecone connector added + allowed for the Sprite
- [ ] Code pushed to a public GitHub repo; README screenshot visible
- [ ] Server running on Sprite; brief loads with `memoryMode: pinecone-connector` (check `/health`)
- [ ] Demo post published tagging @flydotio (user confirms text first)
- [ ] Google Form submitted before deadline
- [ ] Afterwards: let the Sprite sleep / destroy it to avoid burning credit
