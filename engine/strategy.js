// No store, opposing hand, shuffled pile, seed or DOM access.
export function strategy({ cards, strong, energy, resolve, potential, rate, TURNS, chooseAction }) {
  function tendencies(plays, opposing) {
    let counters = 0,
      guards = 0
    for (let i = 0; i < plays.length; i++) {
      const move = cards[plays[i]],
        versus = cards[opposing[i]]
      if (strong[move.element].includes(versus.element)) counters++
      if (move.shield >= 3) guards++
    }
    // 两个先验样本平滑开局判断。只从已公开打出的牌统计克制与架盾习惯。
    return { counter: 0.5 + (1.8 * (counters + 1)) / (plays.length + 2), guard: (guards + 1) / (plays.length + 2) }
  }
  // 玩家在首领亮牌后选择回应。只从 n 张公开未出牌里估计 h 张手牌中最强的回应。
  // 由强到弱的第 i 张是手中最强牌的概率为 C(n-i-1,h-1) / C(n,h)，递推避免阶乘。
  function response(values, h) {
    values.sort((a, b) => a - b)
    const n = values.length
    let weight = h / n,
      score = 0
    for (let i = 0; i <= n - h; i++) {
      score += weight * values[i]
      if (i < n - h) weight *= (n - i - h) / (n - i - 1)
    }
    return score
  }
  function masterDecision({ stage, player, enemy, turn, hand, possible, habits, canSwap, legacy = false }) {
    // 对手越常主动克制，越要为对手能想到的强招留有余地。
    const pressure = 0.5 + habits.counter * 0.2
    function rank(p, e, beat, ours, unseen, track) {
      return ours.map((move, index) => {
        const ongoing = []
        const scores = unseen.map((reply) => {
          const evaluate = (boost) => {
            const result = resolve(p, e, reply, move, beat, stage.id, false, boost, !!stage.master, stage.light)
            const score = rate(result, e, p, move, ours, beat, stage.style, false, !!stage.light, legacy)
            return { reply, result, score }
          }
          const plain = evaluate(false)
          const paid = p.energy === energy.max ? evaluate(true) : plain
          const answer = paid.score < plain.score ? paid : plain
          if (track && !answer.result.winner) ongoing.push(answer)
          return answer.score
        })
        const mean = scores.reduce((a, b) => a + b, 0) / scores.length
        const likely = response(scores, p.handSize)
        return { index, score: mean + pressure * (likely - mean), best: scores.at(-1), likely, ongoing }
      })
    }
    const rated = rank(player, enemy, turn, hand, possible, turn < TURNS)
    rated.sort((a, b) => b.score - a.score)
    // 两个候选接近时，各取一条接近预计回应的未完分支再推一拍。
    // 不假设能抽到某张牌，也不模拟未来换牌。每项最多校正 4 分，差距达 8 分可直接跳过。
    // 推演两种不同的出招。旧巡夜的输入记录依赖当时的亮牌顺序，沿用原候选。
    const second = legacy ? 1 : rated.findIndex(({ index }) => hand[index] !== hand[rated[0].index])
    if (turn < TURNS && rated[second] && rated[0].score - rated[second].score < 8) {
      for (const candidate of [rated[0], rated[second]]) {
        const { ongoing, likely, index } = candidate
        if (!ongoing.length) continue
        const sample = ongoing.reduce((a, b) => Math.abs(a.score - likely) < Math.abs(b.score - likely) ? a : b)
        const p = { ...player, ...sample.result.player, last: sample.reply.element, handSize: player.handSize - 1 }
        const e = { ...enemy, ...sample.result.enemy, last: hand[index].element, handSize: enemy.handSize - 1 }
        const ours = hand.filter((_, i) => i !== index)
        const left = possible.filter((c) => c !== sample.reply)
        const best = Math.max(...rank(p, e, turn + 1, ours, left, false).map((c) => c.score))
        candidate.score += Math.min(4, Math.max(-4, (best - sample.score) * 0.4)) * ongoing.length / possible.length
      }
      if (rated[second].score > rated[0].score) [rated[0], rated[second]] = [rated[second], rated[0]]
    }
    const choice=chooseAction?.(true,stage,player,enemy,turn,hand,canSwap,rated)
    if(choice)return choice
    const top = rated[0],
      low = rated[rated.length - 1]
    // 传奇决胜局只余一张，每种可能的玩家手牌都能赢它。允许盲换，不查看牌堆。
    if (canSwap && stage.master && turn === TURNS && hand.length === 1 && top.best < -35)
      return { type: 'swap', index: 0 }
    if (canSwap && hand.length > 1 && (top.score < -5 ||
        (top.score - low.score >= 5 && potential(hand[low.index]) < 10))) {
      return { type: 'swap', index: low.index }
    }
    if (!stage.light && !player.wins && turn >= 3 && enemy.hp < player.hp &&
        (rated.every((c) => c.best < -35) || top.score < -32)) return { type: 'pass' }
    return { type: 'play', index: top.index }
  }
  return { tendencies, masterDecision }
}
