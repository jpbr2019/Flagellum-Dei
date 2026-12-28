const test = require('node:test');
const assert = require('node:assert/strict');
const { addToStack, parseQuantity, takePotion } = require('../lib/inventory');
const { updateVersionedCharacter } = require('../lib/character-store');

test('parseQuantity accepts only positive integers within the limit', () => {
  assert.equal(parseQuantity('4'), 4);
  assert.equal(parseQuantity(0), null);
  assert.equal(parseQuantity(1.5), null);
  assert.equal(parseQuantity(251, 250), null);
});

test('takePotion consumes the selected potion and decrements stacks', () => {
  const inventory = [
    { id: 'weak', kind: 'potion_hp', healPct: 0.3, manaPct: 0, quantity: 3 },
    { id: 'strong', kind: 'potion_hp', healPct: 1, manaPct: 0, quantity: 1 }
  ];
  const result = takePotion(inventory, 'hp', 'strong');
  assert.equal(result.potion.id, 'strong');
  assert.deepEqual(result.inventory, [
    { id: 'weak', kind: 'potion_hp', healPct: 0.3, manaPct: 0, quantity: 3 }
  ]);
  const stacked = takePotion(inventory, 'hp', 'weak');
  assert.equal(stacked.inventory[0].quantity, 2);
  assert.equal(inventory[0].quantity, 3);
});

test('addToStack coalesces matching items without mutating inventory', () => {
  const inventory = [{ id: 'potion', kind: 'potion_hp', name: 'Vida', rarity: 'raro', imageId: 'hp', potionType: 'hp', quantity: 2 }];
  const next = addToStack(inventory, inventory[0], 5);
  assert.equal(next.length, 1);
  assert.equal(next[0].quantity, 7);
  assert.equal(inventory[0].quantity, 2);
});

test('versioned character writes reject a concurrent stale update', async () => {
  const row = { id: 'character', version: 0, gold: 100 };
  const client = {
    from() {
      let patch, id, expectedVersion;
      return {
        update(value) { patch = value; return this; },
        eq(column, value) { if (column === 'id') id = value; else expectedVersion = value; return this; },
        select() { return this; },
        async maybeSingle() {
          if (row.id !== id || row.version !== expectedVersion) return { data: null, error: null };
          Object.assign(row, patch, { version: row.version + 1 });
          return { data: { ...row }, error: null };
        }
      };
    }
  };
  const snapshot = { ...row };
  const results = await Promise.all([
    updateVersionedCharacter(client, snapshot, { gold: 80 }),
    updateVersionedCharacter(client, snapshot, { gold: 70 })
  ]);
  assert.equal(results.filter((result) => result.data).length, 1);
  assert.equal(results.filter((result) => result.error?.code === 'CHARACTER_CONFLICT').length, 1);
  assert.equal(row.version, 1);
  assert.ok(row.gold === 80 || row.gold === 70);
});

test('versioned writes report when the database migration has not been applied', async () => {
  const client = {
    from() {
      return {
        update() { return this; },
        eq() { return this; },
        select() { return this; },
        async maybeSingle() { return { data: null, error: { code: '42703', message: 'column characters.version does not exist' } }; }
      };
    }
  };
  const result = await updateVersionedCharacter(client, { id: 'character', version: 0 }, { gold: 10 });
  assert.equal(result.error.code, 'VERSION_MIGRATION_REQUIRED');
});
