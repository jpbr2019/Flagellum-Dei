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
