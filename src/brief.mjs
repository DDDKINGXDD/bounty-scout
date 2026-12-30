import { fetchAll } from './fetchers.mjs';
import { rank } from './score.mjs';
import { Memory } from './memory.mjs';

export async function buildBrief(memory = new Memory()) {
  if (!memory.mode || memory.mode === 'local') await memory.init();
  const { items, errors } = await fetchAll();
  const ranked = rank(items);
  await memory.annotate(ranked);
  const actionable = ranked.filter((i) => i.score >= 0);
  return {
    generatedAt: new Date().toISOString(),
    memoryMode: memory.mode,
    sources: [...new Set(items.map((i) => i.source))],
    errors,
    total: items.length,
    newCount: ranked.filter((i) => i.isNew).length,
    top: actionable.slice(0, 15),
    skipped: ranked.filter((i) => i.score < 0).length,
  };
}

const fmtDeadline = (iso) => {
  if (!iso) return '无截止';
  const d = new Date(iso);
  return d.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export function briefToMarkdown(brief) {
  const lines = [
    `# 🎯 Bounty Scout 每日简报`,
    ``,
    `生成于 ${new Date(brief.generatedAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}（北京时间）· 扫描 ${brief.total} 个机会（${brief.sources.join(' + ')}）· 语义记忆：${brief.memoryMode} · 跳过付费/已截止 ${brief.skipped} 个`,
    ``,
    `| # | 机会 | 来源 | 奖池 | 名额 | 期望值 | 截止 | 结论 |`,
    `|---|------|------|------|------|--------|------|------|`,
  ];
  brief.top.forEach((i, n) => {
    lines.push(
      `| ${n + 1} | [${i.title.replace(/\|/g, '/')}](${i.url})${i.isNew ? ' 🆕' : ''} | ${i.source} | $${i.poolUsd} | ${i.paidPlaces ?? '滚动'} | $${i.evUsd.toFixed(2)} | ${fmtDeadline(i.deadline)} | ${i.verdict} |`,
    );
  });
  lines.push('', '## 为什么这样排', '');
  for (const i of brief.top.slice(0, 8)) {
    lines.push(`- **${i.title}**（${i.score} 分）：${i.reasons.join('；')}${i.duplicateOf ? `；与已见机会「${i.duplicateOf}」语义重复` : ''}`);
  }
  lines.push('', '_期望值 = 奖池 ÷（已提交数 + 获奖名额），粗估排序信号，不是收益承诺。只推荐免费参加的机会。_');
  return lines.join('\n');
}
