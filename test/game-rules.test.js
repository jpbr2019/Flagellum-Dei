const test = require('node:test');
const assert = require('node:assert/strict');
const { addToStack } = require('../lib/inventory');
const {
  FORGE_MATERIAL_POOL,
  pickForgeMaterialDrop,
  getEquipmentBonusStats,
  mergeBonusStats,
  appendInventoryWithLimit,
  resolveUpgradeAttempt,
  PRESTIGE_MIN_LEVEL,
  canPrestige,
  getPrestigeGainedParagon,
  getHeroMaxVitals,
  resolveInnRest,
  resolveCombatStateUpdate,
  asyncHandler
} = require('../lib/game-rules');

test('pickForgeMaterialDrop covers all four forge materials', () => {
  const names = new Set([0.05, 0.45, 0.75, 0.95].map((r) => pickForgeMaterialDrop(() => r).name));
  for (const entry of FORGE_MATERIAL_POOL) {
    assert.ok(names.has(entry.name), `missing ${entry.name}`);
  }
});

test('getEquipmentBonusStats and mergeBonusStats sum gear and socketed runes', () => {
  const equipped = {
    mainHand: {
      stats: { strength: 8, dexterity: 6, crBonus: 95 },
      runes: [{ bonus: { strength: 2, crBonus: 50 } }]
    },
    ring1: {
      stats: { goldFind: 4, magicFind: 3 },
      runes: []
    },
    empty: null
  };
  const gear = getEquipmentBonusStats(equipped);
  assert.deepEqual(gear, {
    strength: 10,
    dexterity: 6,
    intelligence: 0,
    vitality: 0,
    goldFind: 4,
    magicFind: 3
  });
  const merged = mergeBonusStats({ strength: 5, dexterity: 0, intelligence: 1, vitality: 2, goldFind: 1, magicFind: 0 }, gear);
  assert.deepEqual(merged, {
    strength: 15,
    dexterity: 6,
    intelligence: 1,
    vitality: 2,
    goldFind: 5,
    magicFind: 3
  });
});

test('appendInventoryWithLimit never deletes existing items at capacity', () => {
  const existing = Array.from({ length: 249 }, (_, i) => ({
    id: `item-${i}`, kind: 'equipment', name: `Gear ${i}`, rarity: 'comum', quantity: 1
  }));
  const incoming = [
    { id: 'new-1', kind: 'equipment', name: 'New 1', rarity: 'raro', quantity: 1 },
    { id: 'new-2', kind: 'equipment', name: 'New 2', rarity: 'raro', quantity: 1 },
    { id: 'pot-1', kind: 'potion_hp', potionType: 'hp', name: 'HP', rarity: 'comum', imageId: 'hp', quantity: 1 }
  ];
  const result = appendInventoryWithLimit(existing, incoming, addToStack, 250);
  assert.equal(result.inventory.length, 250);
  assert.equal(result.inventory[0].id, 'item-0');
  assert.equal(result.added.length, 1);
  assert.equal(result.dropped, 2);
});

test('resolveUpgradeAttempt keeps +7 -> +8 downgrade-free and enforces floor +7', () => {
  const rule8 = { level: 8, success: 48, downgrade: 0 };
  const fail8 = resolveUpgradeAttempt(7, rule8, 90, () => 1);
  assert.equal(fail8.updatedLevel, 7);
  assert.equal(fail8.downgraded, false);
  assert.equal(fail8.outcome, 'fail_safe');

  const rule9 = { level: 9, success: 38, downgrade: 45 };
  const down9 = resolveUpgradeAttempt(8, rule9, 90, () => 20);
  assert.equal(down9.updatedLevel, 7);
  assert.equal(down9.downgraded, true);
  assert.equal(down9.outcome, 'downgrade');

  const ok9 = resolveUpgradeAttempt(8, rule9, 10, () => 1);
  assert.equal(ok9.updatedLevel, 9);
  assert.equal(ok9.success, true);
  assert.equal(ok9.downgradeRoll, null);
});

test('asyncHandler forwards rejected promises to Express next()', async () => {
  const err = new Error('boom');
  let caught = null;
  const wrapped = asyncHandler(async () => { throw err; });
  await wrapped({}, {}, (e) => { caught = e; });
  assert.equal(caught, err);
});

test('prestige requires minimum level 15 and rewards scaled Paragon points', () => {
  assert.equal(PRESTIGE_MIN_LEVEL, 15);
  assert.equal(canPrestige(1), false);
  assert.equal(canPrestige(9), false);
  assert.equal(canPrestige(14), false);
  assert.equal(canPrestige(15), true);
  assert.equal(canPrestige(40), true);
  assert.equal(getPrestigeGainedParagon(1), 2);
  assert.equal(getPrestigeGainedParagon(15), 7);
  assert.equal(getPrestigeGainedParagon(30), 15);
});

const BENCH = { id: 'inn_bench', hpPct: 0.4, mpPct: 0.4, barrierPct: 0, clearsKnockout: false };
const ROOM = { id: 'inn_room', hpPct: 0.8, mpPct: 0.8, barrierPct: 0.05, clearsKnockout: true };
const SUITE = { id: 'hotel_suite', hpPct: 1.0, mpPct: 1.0, barrierPct: 0.15, clearsKnockout: true };

test('getHeroMaxVitals uses effective_bonus_stats and resonance', () => {
  const vitals = getHeroMaxVitals({
    level: 10,
    resonance: 2,
    bonus_stats: { vitality: 0, intelligence: 0 },
    effective_bonus_stats: { vitality: 5, intelligence: 3 }
  });
  assert.equal(vitals.maxHp, Math.round((100 + 240 + 110) * 1.06));
  assert.equal(vitals.maxMp, Math.round((50 + 100 + 36) * 1.04));
});

test('resolveInnRest blocks charging when there is no real gain', () => {
  const fullNoBenefit = resolveInnRest({ heroHp: 200, heroMp: 100, barrier: 0, knockoutLocked: false }, BENCH, 200, 100, 123);
  assert.equal(fullNoBenefit.hasBenefit, false);
  assert.equal(fullNoBenefit.hpGain, 0);
  assert.equal(fullNoBenefit.mpGain, 0);
  assert.equal(fullNoBenefit.barrierGain, 0);
  assert.equal(fullNoBenefit.clearedKnockout, false);

  const aboveFloor = resolveInnRest({ heroHp: 120, heroMp: 60, barrier: 30, knockoutLocked: false }, SUITE, 200, 100, 123);
  assert.equal(aboveFloor.hasBenefit, true);
  assert.equal(aboveFloor.hpGain, 80);
  assert.equal(aboveFloor.mpGain, 40);
  assert.equal(aboveFloor.barrierGain, 0);

  const alreadyMaxedWithBarrier = resolveInnRest({ heroHp: 200, heroMp: 100, barrier: 30, knockoutLocked: false }, SUITE, 200, 100, 123);
  assert.equal(alreadyMaxedWithBarrier.hasBenefit, false);

  const lowerTierBarrierBlocked = resolveInnRest({ heroHp: 200, heroMp: 100, barrier: 30, knockoutLocked: false }, ROOM, 200, 100, 123);
  assert.equal(lowerTierBarrierBlocked.hasBenefit, false);
});

test('resolveInnRest applies partial healing, knockout clear, and preserves higher barrier', () => {
  const benchPartial = resolveInnRest({ heroHp: 10, heroMp: 60, barrier: 12, knockoutLocked: true }, BENCH, 200, 100, 500);
  assert.equal(benchPartial.hasBenefit, true);
  assert.equal(benchPartial.hpGain, 70);
  assert.equal(benchPartial.mpGain, 0);
  assert.equal(benchPartial.barrierGain, 0);
  assert.equal(benchPartial.clearedKnockout, false);
  assert.deepEqual(benchPartial.combatState, { heroHp: 80, heroMp: 60, barrier: 12, knockoutLocked: true, updatedAt: 500 });

  const roomClearKoOnly = resolveInnRest({ heroHp: 200, heroMp: 100, barrier: 30, knockoutLocked: true }, ROOM, 200, 100, 600);
  assert.equal(roomClearKoOnly.hasBenefit, true);
  assert.equal(roomClearKoOnly.clearedKnockout, true);
  assert.equal(roomClearKoOnly.combatState.barrier, 30);
  assert.equal(roomClearKoOnly.combatState.knockoutLocked, false);

  const suiteGrantBarrier = resolveInnRest({ heroHp: 200, heroMp: 100, barrier: 10, knockoutLocked: false }, SUITE, 200, 100, 700);
  assert.equal(suiteGrantBarrier.hasBenefit, true);
  assert.equal(suiteGrantBarrier.barrierGain, 20);
  assert.equal(suiteGrantBarrier.combatState.barrier, 30);
});

test('resolveCombatStateUpdate clamps barrier so client cannot increase it', () => {
  const raised = resolveCombatStateUpdate({ heroHp: 100, heroMp: 50, barrier: 20, knockoutLocked: false }, { heroHp: 90, heroMp: 45, barrier: 999 }, 200, 100, 900);
  assert.deepEqual(raised, { heroHp: 90, heroMp: 45, barrier: 20, knockoutLocked: false, updatedAt: 900 });

  const reduced = resolveCombatStateUpdate({ heroHp: 100, heroMp: 50, barrier: 20, knockoutLocked: false }, { heroHp: 90, heroMp: 45, barrier: 8 }, 200, 100, 901);
  assert.equal(reduced.barrier, 8);

  const omitted = resolveCombatStateUpdate({ heroHp: 100, heroMp: 50, barrier: 20, knockoutLocked: true }, {}, 200, 100, 902);
  assert.deepEqual(omitted, { heroHp: 100, heroMp: 50, barrier: 20, knockoutLocked: true, updatedAt: 902 });

  const fromZero = resolveCombatStateUpdate({}, { heroHp: 50, heroMp: 25, barrier: 50 }, 200, 100, 903);
  assert.equal(fromZero.barrier, 0);
});
