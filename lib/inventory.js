function parseQuantity(value, max = 250) {
  const quantity = Number(value);
  return Number.isSafeInteger(quantity) && quantity > 0 && quantity <= max ? quantity : null;
}

function addToStack(inventory, item, quantity = 1) {
  const next = inventory.map((entry) => ({ ...entry }));
  const existing = next.find((entry) =>
    entry.kind === item.kind &&
    entry.name === item.name &&
    entry.rarity === item.rarity &&
    entry.imageId === item.imageId &&
    entry.potionType === (item.potionType || null) &&
    entry.value === item.value &&
    entry.areaId === item.areaId &&
    entry.difficulty === item.difficulty
  );
  if (existing) {
    existing.quantity = (Number(existing.quantity) || 1) + quantity;
  } else {
    next.push({ ...item, quantity });
  }
  return next;
}

function takePotion(inventory, type, itemId) {
  if (type !== 'hp' && type !== 'mp') return null;
  const kind = type === 'hp' ? 'potion_hp' : 'potion_mp';
  const index = itemId
    ? inventory.findIndex((item) => item.id === itemId && item.kind === kind)
    : inventory
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => item.kind === kind)
      .sort((a, b) => (a.item.healPct + a.item.manaPct) - (b.item.healPct + b.item.manaPct))[0]?.idx ?? -1;
  if (index < 0) return null;

  const next = inventory.map((item) => ({ ...item }));
  const potion = { ...next[index] };
  if (Number(potion.quantity) > 1) {
    next[index].quantity -= 1;
  } else {
    next.splice(index, 1);
  }
  return { inventory: next, potion };
}

module.exports = { addToStack, parseQuantity, takePotion };
