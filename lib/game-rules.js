const FORGE_MATERIAL_POOL = [
  { name: 'Rubi Bruto (Força/CR)', imageId: 'm_gem_ruby', rarity: 'magico', value: 60, weight: 40 },
  { name: 'Esmeralda Lapidada (Destreza)', imageId: 'm_gem_emerald', rarity: 'raro', value: 160, weight: 30 },
  { name: 'Topázio Solar (Magic Find)', imageId: 'm_gem_topaz', rarity: 'epico', value: 325, weight: 20 },
  { name: 'Selo Dourado (Gold Find)', imageId: 'm_relic_gold', rarity: 'lendario', value: 600, weight: 10 }
];

const BONUS_STAT_KEYS = ['strength', 'dexterity', 'intelligence', 'vitality', 'goldFind', 'magicFind'];

function pickForgeMaterialDrop(rand = Math.random) {
  const totalWeight = FORGE_MATERIAL_POOL.reduce((sum, entry) => sum + entry.weight, 0);
  let pick = rand() * totalWeight;
  for (const entry of FORGE_MATERIAL_POOL) {
    pick -= entry.weight;
    if (pick <= 0) return entry;
  }
  return FORGE_MATERIAL_POOL[FORGE_MATERIAL_POOL.length - 1];
}

function getEquipmentBonusStats(equippedGear) {
  const out = { strength: 0, dexterity: 0, intelligence: 0, vitality: 0, goldFind: 0, magicFind: 0 };
  if (!equippedGear || typeof equippedGear !== 'object') return out;
  for (const item of Object.values(equippedGear)) {
    if (!item || typeof item !== 'object') continue;
    if (item.stats && typeof item.stats === 'object') {
      for (const key of BONUS_STAT_KEYS) out[key] += Number(item.stats[key]) || 0;
    }
    for (const rune of Array.isArray(item.runes) ? item.runes : []) {
      const bonus = rune?.bonus;
      if (!bonus || typeof bonus !== 'object') continue;
      for (const key of BONUS_STAT_KEYS) out[key] += Number(bonus[key]) || 0;
    }
  }
  for (const key of BONUS_STAT_KEYS) out[key] = Math.max(0, out[key]);
  return out;
}

function mergeBonusStats(baseStats, gearStats) {
  const out = { strength: 0, dexterity: 0, intelligence: 0, vitality: 0, goldFind: 0, magicFind: 0 };
  for (const key of BONUS_STAT_KEYS) {
    out[key] = Math.max(0, (Number(baseStats?.[key]) || 0) + (Number(gearStats?.[key]) || 0));
  }
  return out;
}

function appendInventoryWithLimit(inventory, items, addFn, limit = 250) {
  let next = Array.isArray(inventory) ? inventory.map((entry) => ({ ...entry })) : [];
  const added = [];
  let dropped = 0;
  for (const item of items || []) {
    const candidate = addFn(next, item);
    if (candidate.length > limit) {
      dropped += 1;
      continue;
    }
    next = candidate;
    added.push(item);
  }
  return { inventory: next, added, dropped };
}

function resolveUpgradeAttempt(curLv, rule, rollSuccess, rollDowngradeFn) {
  const nextLv = curLv + 1;
  const success = rollSuccess <= rule.success;
  if (success) {
    return { updatedLevel: nextLv, success: true, downgraded: false, downgradeRoll: null, outcome: 'success' };
  }
  if (curLv <= 7 || !rule.downgrade) {
    return { updatedLevel: curLv, success: false, downgraded: false, downgradeRoll: null, outcome: 'fail_safe' };
  }
  const downgradeRoll = rollDowngradeFn();
  if (downgradeRoll <= rule.downgrade) {
    const updatedLevel = Math.max(7, curLv - 1);
    const downgraded = updatedLevel < curLv;
    return { updatedLevel, success: false, downgraded, downgradeRoll, outcome: downgraded ? 'downgrade' : 'fail_floor' };
  }
  return { updatedLevel: curLv, success: false, downgraded: false, downgradeRoll, outcome: 'fail_safe' };
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

const PRESTIGE_MIN_LEVEL = 15;

function canPrestige(level, minLevel = PRESTIGE_MIN_LEVEL) {
  return (Number(level) || 1) >= minLevel;
}

function getPrestigeGainedParagon(level) {
  return Math.max(2, Math.floor((Number(level) || 1) / 2));
}

function getHeroMaxVitals(normChar) {
  const b = normChar?.effective_bonus_stats || normChar?.bonus_stats || {};
  const level = Number(normChar?.level) || 1;
  const resonance = Number(normChar?.resonance) || 0;
  const maxHp = Math.round((100 + level * 24 + (Number(b.vitality) || 0) * 22) * (1 + resonance * 0.03));
  const maxMp = Math.round((50 + level * 10 + (Number(b.intelligence) || 0) * 12) * (1 + resonance * 0.02));
  return { maxHp, maxMp };
}

function resolveInnRest(prevState, tier, maxHp, maxMp, now = Date.now()) {
  const safeMaxHp = Math.max(1, Number(maxHp) || 1);
  const safeMaxMp = Math.max(1, Number(maxMp) || 1);
  const rawPrevHp = prevState?.heroHp;
  const rawPrevMp = prevState?.heroMp;
  const rawPrevBarrier = prevState?.barrier;
  const prevHp = rawPrevHp !== undefined && rawPrevHp !== null && Number.isFinite(Number(rawPrevHp))
    ? Math.max(0, Math.min(safeMaxHp, Number(rawPrevHp)))
    : safeMaxHp;
  const prevMp = rawPrevMp !== undefined && rawPrevMp !== null && Number.isFinite(Number(rawPrevMp))
    ? Math.max(0, Math.min(safeMaxMp, Number(rawPrevMp)))
    : safeMaxMp;
  const prevBarrier = rawPrevBarrier !== undefined && rawPrevBarrier !== null && Number.isFinite(Number(rawPrevBarrier))
    ? Math.max(0, Math.min(safeMaxHp, Number(rawPrevBarrier)))
    : 0;
  const prevKnockout = Boolean(prevState?.knockoutLocked);

  const targetHp = Math.round(safeMaxHp * (Number(tier?.hpPct) || 0));
  const targetMp = Math.round(safeMaxMp * (Number(tier?.mpPct) || 0));
  const targetBarrier = tier?.barrierPct ? Math.round(safeMaxHp * Number(tier.barrierPct)) : 0;

  const nextHp = Math.min(safeMaxHp, Math.max(prevHp, targetHp));
  const nextMp = Math.min(safeMaxMp, Math.max(prevMp, targetMp));
  const nextBarrier = Math.min(safeMaxHp, Math.max(prevBarrier, targetBarrier));
  const nextKnockout = tier?.clearsKnockout ? false : prevKnockout;

  const hpGain = Math.max(0, nextHp - prevHp);
  const mpGain = Math.max(0, nextMp - prevMp);
  const barrierGain = Math.max(0, nextBarrier - prevBarrier);
  const clearedKnockout = prevKnockout && !nextKnockout;
  const hasBenefit = hpGain > 0 || mpGain > 0 || barrierGain > 0 || clearedKnockout;

  return {
    hasBenefit,
    hpGain,
    mpGain,
    barrierGain,
    clearedKnockout,
    combatState: {
      heroHp: nextHp,
      heroMp: nextMp,
      barrier: nextBarrier,
      knockoutLocked: nextKnockout,
      updatedAt: now
    }
  };
}

function resolveCombatStateUpdate(prevState, incoming, maxHp, maxMp, now = Date.now()) {
  const safeMaxHp = Math.max(1, Number(maxHp) || 1);
  const safeMaxMp = Math.max(1, Number(maxMp) || 1);
  const rawPrevHp = prevState?.heroHp;
  const rawPrevMp = prevState?.heroMp;
  const rawPrevBarrier = prevState?.barrier;
  const prevHp = rawPrevHp !== undefined && rawPrevHp !== null && Number.isFinite(Number(rawPrevHp))
    ? Math.max(0, Math.min(safeMaxHp, Number(rawPrevHp)))
    : safeMaxHp;
  const prevMp = rawPrevMp !== undefined && rawPrevMp !== null && Number.isFinite(Number(rawPrevMp))
    ? Math.max(0, Math.min(safeMaxMp, Number(rawPrevMp)))
    : safeMaxMp;
  const prevBarrier = rawPrevBarrier !== undefined && rawPrevBarrier !== null && Number.isFinite(Number(rawPrevBarrier))
    ? Math.max(0, Math.min(safeMaxHp, Number(rawPrevBarrier)))
    : 0;
  const prevKnockout = Boolean(prevState?.knockoutLocked);

  const inHp = incoming?.heroHp;
  const inMp = incoming?.heroMp;
  const inBarrier = incoming?.barrier;

  const heroHp = inHp !== undefined && inHp !== null && Number.isFinite(Number(inHp))
    ? Math.max(0, Math.min(safeMaxHp, Number(inHp)))
    : prevHp;
  const heroMp = inMp !== undefined && inMp !== null && Number.isFinite(Number(inMp))
    ? Math.max(0, Math.min(safeMaxMp, Number(inMp)))
    : prevMp;
  const barrier = inBarrier !== undefined && inBarrier !== null && Number.isFinite(Number(inBarrier))
    ? Math.max(0, Math.min(prevBarrier, Number(inBarrier)))
    : prevBarrier;
  const knockoutLocked = incoming?.knockoutLocked === undefined ? prevKnockout : Boolean(incoming.knockoutLocked);

  return { heroHp, heroMp, barrier, knockoutLocked, updatedAt: now };
}

module.exports = {
  FORGE_MATERIAL_POOL,
  PRESTIGE_MIN_LEVEL,
  pickForgeMaterialDrop,
  getEquipmentBonusStats,
  mergeBonusStats,
  appendInventoryWithLimit,
  resolveUpgradeAttempt,
  canPrestige,
  getPrestigeGainedParagon,
  getHeroMaxVitals,
  resolveInnRest,
  resolveCombatStateUpdate,
  asyncHandler
};
