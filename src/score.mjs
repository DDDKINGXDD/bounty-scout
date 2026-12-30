// Expected-value scoring. Honest, explainable, free-entry only.
// EV model (make.fun): if every entrant were equally likely to land in the paid
// places, EV = pool / (submissions + paidPlaces). Skill shifts this, but as a
// ranking signal across boards it beats staring at headline pool sizes.
// EV model (promotedby): per-result rate x advertiser acceptance rate (0.5 prior).

export function expectedValueUsd(item) {
  if (item.perResultUsd != null) {
    const acc = item.acceptanceRate != null ? Math.min(1, Math.max(0, item.acceptanceRate)) : 0.5;
    return item.perResultUsd * acc;
  }
  const subs = item.submissions ?? 0;
  const places = item.paidPlaces ?? 1;
  return item.poolUsd / (subs + places);
}

export function scoreItem(item, now = Date.now()) {
  const reasons = [];
  const ev = expectedValueUsd(item);
  let score = Math.log10(1 + ev * 100) * 40; // EV dominates, log-scaled
  reasons.push(`期望值约 $${ev.toFixed(2)}`);

  if (item.entryFeeUsd > 0) {
    return { ...item, evUsd: ev, score: -1, verdict: '跳过', reasons: [`报名费 $${item.entryFeeUsd}，只做免费的`] };
  }
  reasons.push('免费参加');

  const deadlineMs = item.deadline ? Date.parse(item.deadline) : null;
  const hoursLeft = deadlineMs ? (deadlineMs - now) / 3.6e6 : null;
  if (hoursLeft != null && hoursLeft < 0) {
    return { ...item, evUsd: ev, score: -1, verdict: '已截止', reasons: ['已截止'] };
  }
  if (hoursLeft != null) {
    if (hoursLeft < 12) { score -= 12; reasons.push(`只剩 ${hoursLeft.toFixed(0)} 小时，太赶`); }
    else if (hoursLeft < 72) { score += 8; reasons.push(`${(hoursLeft / 24).toFixed(1)} 天内截止，时机刚好`); }
    else reasons.push(`${(hoursLeft / 24).toFixed(0)} 天后截止`);
  }

  if (item.paidPlaces) {
    if (item.paidPlaces >= 25) { score += 10; reasons.push(`${item.paidPlaces} 个获奖名额`); }
    else if (item.paidPlaces >= 10) { score += 5; reasons.push(`${item.paidPlaces} 个获奖名额`); }
    else if (item.paidPlaces === 1) { score -= 8; reasons.push('只有 1 个名额，赢家通吃'); }
  }
  if (item.submissions != null && item.paidPlaces) {
    const odds = item.paidPlaces / (item.submissions + item.paidPlaces);
    reasons.push(`已 ${item.submissions} 个提交，粗估进付奖区概率 ${(odds * 100).toFixed(1)}%`);
  }
  if (item.poolUsd >= 100) { score += 6; reasons.push(`奖池 $${item.poolUsd}`); }

  const verdict = score >= 55 ? '值得做' : score >= 35 ? '可以试' : '观望';
  return { ...item, evUsd: ev, score: Math.round(score * 10) / 10, verdict, reasons, hoursLeft };
}

export function rank(items, now = Date.now()) {
  return items.map((i) => scoreItem(i, now)).sort((a, b) => b.score - a.score);
}
