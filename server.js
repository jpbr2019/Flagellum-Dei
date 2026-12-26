const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Faltam variáveis de ambiente: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const CLASSES = [
  'Guerreiro', 'Ladina', 'Feiticeiro', 'Monge', 'Amazona', 'Assassina',
  'Bárbaro', 'Druida', 'Necromante', 'Paladino', 'Feiticeira', 'Cruzado',
  'Caçador de Demônios', 'Witch Doctor', 'Arcanista', 'Cavaleiro de Sangue', 'Tempestário'
];

const DIFFICULTIES = [
  { key: 'normal', name: 'Normal', reqMult: 1, rewardMult: 1, resistPenalty: 0, crMult: 1, requires: null },
  { key: 'pesadelo', name: 'Pesadelo', reqMult: 2, rewardMult: 2, resistPenalty: 20, crMult: 2.2, requires: 'normal' },
  { key: 'tormento', name: 'Tormento', reqMult: 3, rewardMult: 3.5, resistPenalty: 40, crMult: 4.5, requires: 'pesadelo' },
  { key: 'infernal', name: 'Infernal', reqMult: 5, rewardMult: 6, resistPenalty: 60, crMult: 8.5, requires: 'tormento' }
];

const DIFFICULTY_QUALITY = {
  normal: {
    goldDropMult: 1, dropChanceBonus: 0,
    weights: { comum: 60, magico: 26, raro: 10, epico: 3, lendario: 0.9, ancestral: 0.1 }
  },
  pesadelo: {
    goldDropMult: 1.8, dropChanceBonus: 0.08,
    weights: { comum: 0, magico: 50, raro: 32, epico: 13, lendario: 4.5, ancestral: 0.5 }
  },
  tormento: {
    goldDropMult: 3.2, dropChanceBonus: 0.16,
    weights: { comum: 0, magico: 0, raro: 52, epico: 30, lendario: 15, ancestral: 3 }
  },
  infernal: {
    goldDropMult: 5.5, dropChanceBonus: 0.25,
    weights: { comum: 0, magico: 0, raro: 0, epico: 52, lendario: 34, ancestral: 14 }
  }
};

const RARITY_ORDER = ['comum', 'magico', 'raro', 'epico', 'lendario', 'ancestral'];
const RARITY_SELL_VALUES = { comum: 15, magico: 45, raro: 140, epico: 420, lendario: 1350, ancestral: 4200 };

const AREAS = [
  { id: 'f1', name: 'Catedral - Andar 1', minLevel: 1, mob: 'Zumbis' },
  { id: 'f2', name: 'Catedral - Andar 2', minLevel: 3, mob: 'Esqueletos' },
  { id: 'f3', name: 'Catedral - Andar 3', minLevel: 5, mob: 'Caídos' },
  { id: 'f4', name: 'Catedral - Andar 4', minLevel: 7, mob: 'Carniceiros' },
  { id: 'f5', name: 'Catacumbas - Andar 5', minLevel: 9, mob: 'Homens-Cabra' },
  { id: 'f6', name: 'Catacumbas - Andar 6', minLevel: 11, mob: 'Ocultos' },
  { id: 'f7', name: 'Catacumbas - Andar 7', minLevel: 13, mob: 'Cuspidores Ácidos' },
  { id: 'f8', name: 'Catacumbas - Andar 8', minLevel: 15, mob: 'Gárgulas' },
  { id: 'f9', name: 'Cavernas - Andar 9', minLevel: 17, mob: 'Serpentes de Fogo' },
  { id: 'f10', name: 'Cavernas - Andar 10', minLevel: 19, mob: 'Morcegos Demoníacos' },
  { id: 'f11', name: 'Cavernas - Andar 11', minLevel: 21, mob: 'Elementais de Magma' },
  { id: 'f12', name: 'Cavernas - Andar 12', minLevel: 23, mob: 'Verme-Caverna' },
  { id: 'f13', name: 'Inferno - Andar 13', minLevel: 25, mob: 'Cavaleiros da Morte' },
  { id: 'f14', name: 'Inferno - Andar 14', minLevel: 28, mob: 'Súcubos' },
  { id: 'f15', name: 'Inferno - Andar 15', minLevel: 31, mob: 'Senhores das Chamas' },
  { id: 'f16', name: 'Inferno - Andar 16', minLevel: 34, mob: 'Balrogs' },
  { id: 'a1_c', name: 'Acampamento das Ladinas', minLevel: 36, mob: 'Corruptoras e Zumbis' },
  { id: 'a2_c', name: 'Lut Gholein', minLevel: 42, mob: 'Escaravelhos do Deserto' },
  { id: 'a3_c', name: 'Kurast', minLevel: 48, mob: 'Fetiches da Selva' },
  { id: 'a4_c', name: 'Fortaleza do Pandemônio', minLevel: 54, mob: 'Almas Ardentes' },
  { id: 'a5_c', name: 'Harrogath', minLevel: 60, mob: 'Servos da Destruição' },
  { id: 'a1_n', name: 'Nova Tristram', minLevel: 66, mob: 'Ressuscitados' },
  { id: 'a2_n', name: 'Caldeum', minLevel: 72, mob: 'Lacunis das Dunas' },
  { id: 'a3_n', name: 'Fortaleza do Bastião', minLevel: 78, mob: 'Brutamontes do Abismo' },
  { id: 'a4_n', name: 'Paraíso Celestial', minLevel: 84, mob: 'Corrompidos Celestiais' },
  { id: 'a5_n', name: 'Hespéria', minLevel: 90, mob: 'Ceifadores de Almas' },
  { id: 'r1', name: 'Cumes Fraturados', minLevel: 96, mob: 'Lobos de Gelo e Khazras' },
  { id: 'r2', name: 'Scosglen', minLevel: 102, mob: 'Afogados e Espíritos da Mata' },
  { id: 'r3', name: 'Estepes Secas', minLevel: 108, mob: 'Canibais das Estepes' },
  { id: 'r4', name: 'Kehjistan', minLevel: 115, mob: 'Cultistas de Areia' },
  { id: 'r5', name: 'Hawezar', minLevel: 122, mob: 'Serpentes e Zumbis do Pântano' },
  { id: 'r6', name: 'Nahantu', minLevel: 130, mob: 'Ocos e Bestas da Selva' },
  { id: 'r7', name: 'Santuário Profundo', minLevel: 140, mob: 'Guardiões Ancestrais' }
];

const AREA_INDEX = Object.fromEntries(AREAS.map((a, i) => [a.id, i]));

const AREA_DROP_TABLES = Object.fromEntries(
  AREAS.map((area, idx) => {
    const tier = idx + 1;
    return [
      area.id,
      {
        mob: area.mob,
        recommendedCR: Math.round((80 + tier * 55) * 1),
        goldChance: Math.min(0.92, 0.55 + tier * 0.008),
        goldMin: 8 + tier * 5,
        goldMax: 18 + tier * 11,
        essenceChance: Math.min(0.65, 0.12 + tier * 0.012),
        essenceMin: 1,
        essenceMax: 1 + Math.floor(tier / 8),
        itemChance: Math.min(0.42, 0.10 + tier * 0.008),
        itemPool: [
          `Relíquia de ${area.mob}`,
          `Amuleto de ${area.name}`,
          `Troféu (${area.mob})`,
          `Runa de ${area.id.toUpperCase()}`
        ]
      }
    ];
  })
);

function normalizeBonusStats(raw) {
  const b = raw && typeof raw === 'object' ? raw : {};
  return {
    strength: Math.max(0, Number(b.strength) || 0),
    dexterity: Math.max(0, Number(b.dexterity) || 0),
    intelligence: Math.max(0, Number(b.intelligence) || 0),
    vitality: Math.max(0, Number(b.vitality) || 0),
    goldFind: Math.max(0, Number(b.goldFind) || 0),
    magicFind: Math.max(0, Number(b.magicFind) || 0)
  };
}

function computeCombatRating(char) {
  const lv = Number(char.level) || 1;
  const b = normalizeBonusStats(char.bonus_stats);
  const resonance = Number(char.resonance) || 0;
  const paragon = Number(char.paragon_points) || 0;
  const baseCR = lv * 22 + (b.strength + b.dexterity + b.intelligence + b.vitality) * 14 + paragon * 25;
  return Math.round(baseCR * (1 + resonance * 0.03));
}

function computeCrMultiplier(playerCR, recommendedCR) {
  if (!recommendedCR || playerCR >= recommendedCR) return 1;
  const ratio = Math.max(0.25, playerCR / recommendedCR);
  return Number(ratio.toFixed(3));
}

function rollRarity(diffKey, magicFindPct = 0) {
  const cfg = DIFFICULTY_QUALITY[diffKey] || DIFFICULTY_QUALITY.normal;
  const mfFactor = 1 + Math.min(2.5, magicFindPct / 100);
  const entries = RARITY_ORDER.map((r, idx) => {
    const baseW = cfg.weights[r] || 0;
    const boostedW = idx >= 2 ? baseW * mfFactor : baseW;
    return [r, boostedW];
  }).filter(([, w]) => w > 0);

  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let pick = Math.random() * total;
  for (const [rarity, weight] of entries) {
    pick -= weight;
    if (pick <= 0) return rarity;
  }
  return entries[entries.length - 1][0];
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function computeItemSellValue(rarity, areaId, diffKey) {
  const base = RARITY_SELL_VALUES[rarity] || 15;
  const tier = (AREA_INDEX[areaId] ?? 0) + 1;
  const diff = DIFFICULTIES.find((d) => d.key === diffKey) || DIFFICULTIES[0];
  return Math.max(1, Math.round(base * (1 + (tier - 1) * 0.06) * diff.rewardMult));
}

function normalizeInventory(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      id: item.id || crypto.randomUUID(),
      areaId: item.areaId || 'f1',
      mob: item.mob || 'Desconhecido',
      name: item.name || 'Item',
      rarity: RARITY_ORDER.includes(item.rarity) ? item.rarity : 'comum',
      difficulty: item.difficulty || 'normal',
      value: Number.isFinite(Number(item.value)) && Number(item.value) > 0
        ? Number(item.value)
        : computeItemSellValue(item.rarity || 'comum', item.areaId || 'f1', item.difficulty || 'normal'),
      obtainedAt: item.obtainedAt || null
    }));
}

function normalizeCharacter(row) {
  if (!row) return null;
  const bonusStats = normalizeBonusStats(row.bonus_stats);
  const resonance = Number(row.resonance) || 0;
  const paragonPoints = Number(row.paragon_points) || 0;
  const prestigeCount = Number(row.prestige_count) || 0;
  const cr = computeCombatRating({ ...row, bonus_stats: bonusStats, resonance, paragon_points: paragonPoints });
  const goldFindPct = Math.round(bonusStats.goldFind * 5 + resonance * 4);
  const magicFindPct = Math.round(bonusStats.magicFind * 5 + resonance * 3);

  return {
    ...row,
    inventory: normalizeInventory(row.inventory),
    bonus_stats: bonusStats,
    resonance,
    paragon_points: paragonPoints,
    prestige_count: prestigeCount,
    combat_rating: cr,
    gold_find_pct: goldFindPct,
    magic_find_pct: magicFindPct
  };
}

function isMissingOptionalColumnError(error) {
  const msg = String(error?.message || '').toLowerCase();
  return (msg.includes('column') || msg.includes('schema cache')) && (
    msg.includes('inventory') || msg.includes('name') || msg.includes('gender') ||
    msg.includes('appearance') || msg.includes('paragon_points') ||
    msg.includes('resonance') || msg.includes('prestige_count') || msg.includes('bonus_stats')
  );
}

function rollMobDrops(areaId, diffKey, seconds, opts = {}) {
  const table = AREA_DROP_TABLES[areaId] || AREA_DROP_TABLES.f1;
  const diff = DIFFICULTIES.find((d) => d.key === diffKey) || DIFFICULTIES[0];
  const qual = DIFFICULTY_QUALITY[diffKey] || DIFFICULTY_QUALITY.normal;

  const cappedSeconds = Math.min(86400, Math.max(10, seconds));
  const rolls = Math.max(1, Math.min(8640, Math.floor(cappedSeconds / 10)));

  const crMult = Number(opts.crMult) || 1;
  const goldFindPct = Number(opts.goldFindPct) || 0;
  const magicFindPct = Number(opts.magicFindPct) || 0;
  const gfMult = (1 + goldFindPct / 100) * crMult;

  let gold = 0;
  let goldDrops = 0;
  let essences = 0;
  const items = [];
  const nowIso = new Date().toISOString();

  for (let i = 0; i < rolls; i++) {
    if (Math.random() < Math.min(0.98, table.goldChance + qual.dropChanceBonus)) {
      const baseGold = randomInt(table.goldMin, table.goldMax);
      gold += Math.round(baseGold * qual.goldDropMult * gfMult);
      goldDrops += 1;
    }
    if (Math.random() < Math.min(0.90, table.essenceChance + qual.dropChanceBonus * 0.6)) {
      const qty = randomInt(table.essenceMin, table.essenceMax);
      essences += Math.max(1, Math.round(qty * (1 + (diff.rewardMult - 1) * 0.25)));
    }
    if (Math.random() < Math.min(0.75, table.itemChance + qual.dropChanceBonus * 0.5)) {
      const rarity = rollRarity(diffKey, magicFindPct);
      const name = table.itemPool[randomInt(0, table.itemPool.length - 1)];
      items.push({
        id: crypto.randomUUID(),
        areaId,
        mob: table.mob,
        name,
        rarity,
        difficulty: diffKey,
        value: computeItemSellValue(rarity, areaId, diffKey),
        obtainedAt: nowIso
      });
    }
  }

  return { rolls, gold, goldDrops, essences, items, cappedSeconds, crMult };
}

async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token ausente.' });
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  req.user = data.user;
  next();
}

app.get('/api/config', (_req, res) => {
  res.json({
    supabaseUrl: SUPABASE_URL,
    supabaseAnonKey: SUPABASE_ANON_KEY,
    classes: CLASSES,
    areas: AREAS,
    difficulties: DIFFICULTIES,
    dropTables: AREA_DROP_TABLES,
    raritySellValues: RARITY_SELL_VALUES
  });
});

app.get('/api/character', requireAuth, async (req, res) => {
  const { data, error } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data) });
});

app.get('/api/inventory', requireAuth, async (req, res) => {
  const { data, error } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Personagem não encontrado.' });

  const inventory = normalizeInventory(data.inventory);
  res.json({
    inventory,
    totalValue: inventory.reduce((sum, item) => sum + item.value, 0),
    gold: Number(data.gold) || 0,
    columnMissing: !Object.prototype.hasOwnProperty.call(data, 'inventory')
  });
});

app.post('/api/inventory/sell', requireAuth, async (req, res) => {
  const { itemIds } = req.body || {};
  if (!Array.isArray(itemIds) || itemIds.length === 0) return res.status(400).json({ error: 'Selecione ao menos um item para vender.' });
  const uniqueIds = [...new Set(itemIds.map((id) => String(id)))];

  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  if (!Object.prototype.hasOwnProperty.call(char, 'inventory')) {
    return res.status(409).json({ error: 'Adicione a coluna inventory (jsonb) na tabela public.characters.' });
  }

  const currentInventory = normalizeInventory(char.inventory);
  const selectedSet = new Set(uniqueIds);
  const soldItems = currentInventory.filter((item) => selectedSet.has(item.id));
  if (!soldItems.length) return res.status(404).json({ error: 'Nenhum dos itens selecionados foi encontrado na bolsa.' });

  const remainingInventory = currentInventory.filter((item) => !selectedSet.has(item.id));
  const goldEarned = soldItems.reduce((sum, item) => sum + item.value, 0);
  const newGold = (Number(char.gold) || 0) + goldEarned;

  const { data, error } = await supabaseAdmin
    .from('characters')
    .update({ gold: newGold, inventory: remainingInventory })
    .eq('id', char.id).select('*').single();

  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data), soldCount: soldItems.length, soldIds: soldItems.map((i) => i.id), goldEarned });
});

app.post('/api/stats/upgrade', requireAuth, async (req, res) => {
  const { stat, useParagon } = req.body || {};
  const validStats = ['strength', 'dexterity', 'intelligence', 'vitality', 'goldFind', 'magicFind'];
  if (!validStats.includes(stat)) return res.status(400).json({ error: 'Atributo inválido.' });

  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });

  const bonus = normalizeBonusStats(char.bonus_stats);
  let paragon = Number(char.paragon_points) || 0;
  let gold = Number(char.gold) || 0;

  if (useParagon) {
    if (paragon <= 0) return res.status(400).json({ error: 'Sem pontos de Excelência (Paragon) disponíveis.' });
    paragon -= 1;
    bonus[stat] += 1;
  } else {
    const cost = 150 + bonus[stat] * 75;
    if (gold < cost) return res.status(400).json({ error: `Ouro insuficiente. Requer ${cost} ouro.` });
    gold -= cost;
    bonus[stat] += 1;
  }

  const { data, error } = await supabaseAdmin
    .from('characters')
    .update({ gold, paragon_points: paragon, bonus_stats: bonus })
    .eq('id', char.id).select('*').single();

  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data) });
});

app.post('/api/prestige', requireAuth, async (req, res) => {
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });

  const lv = Number(char.level) || 1;
  if (lv < 15) return res.status(400).json({ error: 'Alcance pelo menos Nv. 15 para realizar Prestígio.' });

  const gainedParagon = Math.max(1, Math.floor((lv - 10) / 3));
  const gainedResonance = 1;
  const newParagon = (Number(char.paragon_points) || 0) + gainedParagon;
  const newResonance = (Number(char.resonance) || 0) + gainedResonance;
  const newPrestige = (Number(char.prestige_count) || 0) + 1;

  const { data, error } = await supabaseAdmin
    .from('characters')
    .update({
      level: 1,
      xp: 0,
      current_area: 'f1',
      difficulty: 'normal',
      is_farming: false,
      last_claim_at: null,
      paragon_points: newParagon,
      resonance: newResonance,
      prestige_count: newPrestige
    })
    .eq('id', char.id).select('*').single();

  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data), gainedParagon, gainedResonance });
});

app.post('/api/character/create', requireAuth, async (req, res) => {
  const { className, name, gender, appearance } = req.body || {};
  if (!CLASSES.includes(className)) return res.status(400).json({ error: 'Classe inválida.' });

  const { data: existing } = await supabaseAdmin.from('characters').select('id').eq('id', req.user.id).maybeSingle();
  if (existing) return res.status(409).json({ error: 'Você já possui um personagem.' });

  const basePayload = {
    id: req.user.id,
    email: req.user.email || null,
    class_name: className,
    level: 1, xp: 0, gold: 0, essences: 0,
    current_area: 'f1', difficulty: 'normal', cleared_difficulties: [],
    is_farming: false, last_claim_at: null
  };

  const fullPayload = {
    ...basePayload,
    name: String(name || '').trim().slice(0, 20) || null,
    gender: gender === 'Feminino' ? 'Feminino' : 'Masculino',
    appearance: appearance && typeof appearance === 'object' ? appearance : {},
    inventory: [],
    paragon_points: 0,
    resonance: 0,
    prestige_count: 0,
    bonus_stats: normalizeBonusStats({})
  };

  let { data, error } = await supabaseAdmin.from('characters').insert(fullPayload).select('*').single();
  if (error && isMissingOptionalColumnError(error)) {
    ({ data, error } = await supabaseAdmin.from('characters').insert(basePayload).select('*').single());
  }
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data) });
});

app.post('/api/area/select', requireAuth, async (req, res) => {
  const { areaId, difficulty } = req.body || {};
  const area = AREAS.find((a) => a.id === areaId);
  const diff = DIFFICULTIES.find((d) => d.key === difficulty);
  if (!area || !diff) return res.status(400).json({ error: 'Área ou dificuldade inválida.' });

  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });

  const cleared = Array.isArray(char.cleared_difficulties) ? char.cleared_difficulties : [];
  if (diff.requires && !cleared.includes(diff.requires)) {
    return res.status(403).json({ error: `Complete a dificuldade "${diff.requires}" primeiro.` });
  }
  const reqLv = area.minLevel * diff.reqMult;
  if (char.level < reqLv) return res.status(403).json({ error: `Nível insuficiente. Requer Nv. ${reqLv}.` });

  const { data, error } = await supabaseAdmin
    .from('characters').update({ current_area: area.id, difficulty: diff.key }).eq('id', char.id).select('*').single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data) });
});

app.post('/api/farm/start', requireAuth, async (req, res) => {
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });

  const { data, error } = await supabaseAdmin
    .from('characters').update({ is_farming: true, last_claim_at: new Date().toISOString() }).eq('id', char.id).select('*').single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data) });
});

app.post('/api/farm/claim', requireAuth, async (req, res) => {
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  if (!char.is_farming || !char.last_claim_at) return res.status(400).json({ error: 'Você não está caçando no momento.' });

  const now = new Date();
  const elapsedSeconds = Math.max(0, Math.floor((now.getTime() - new Date(char.last_claim_at).getTime()) / 1000));
  if (elapsedSeconds < 10) return res.status(400).json({ error: 'Aguarde pelo menos 10 segundos de caçada para coletar drops.' });

  const area = AREAS.find((a) => a.id === char.current_area) || AREAS[0];
  const diff = DIFFICULTIES.find((d) => d.key === char.difficulty) || DIFFICULTIES[0];
  const normChar = normalizeCharacter(char);
  const recommendedCR = Math.round((AREA_DROP_TABLES[area.id]?.recommendedCR || 100) * diff.crMult);
  const crMult = computeCrMultiplier(normChar.combat_rating, recommendedCR);

  const dropResult = rollMobDrops(area.id, diff.key, elapsedSeconds, {
    crMult,
    goldFindPct: normChar.gold_find_pct,
    magicFindPct: normChar.magic_find_pct
  });

  const xpGained = Math.max(1, Math.floor((dropResult.cappedSeconds / 10) * (10 + area.minLevel * 2) * diff.rewardMult * crMult));
  let newLevel = char.level;
  let newXp = char.xp + xpGained;
  while (newXp >= newLevel * 100) {
    newXp -= newLevel * 100;
    newLevel += 1;
  }

  const cleared = Array.isArray(char.cleared_difficulties) ? [...char.cleared_difficulties] : [];
  if (area.id === 'r7' && !cleared.includes(diff.key)) cleared.push(diff.key);
  const nextInventory = [...normChar.inventory, ...dropResult.items].slice(-250);

  const baseUpdate = {
    level: newLevel,
    xp: newXp,
    gold: Number(char.gold) + dropResult.gold,
    essences: Number(char.essences) + dropResult.essences,
    cleared_difficulties: cleared,
    last_claim_at: now.toISOString()
  };

  let { data, error } = await supabaseAdmin
    .from('characters').update({ ...baseUpdate, inventory: nextInventory }).eq('id', char.id).select('*').single();
  if (error && isMissingOptionalColumnError(error)) {
    ({ data, error } = await supabaseAdmin.from('characters').update(baseUpdate).eq('id', char.id).select('*').single());
  }
  if (error) return res.status(500).json({ error: error.message });

  res.json({
    character: normalizeCharacter(data),
    rewards: {
      seconds: dropResult.cappedSeconds,
      rolls: dropResult.rolls,
      mob: area.mob,
      difficulty: diff.key,
      crMult,
      recommendedCR,
      gold: dropResult.gold,
      goldDrops: dropResult.goldDrops,
      xp: xpGained,
      essences: dropResult.essences,
      items: dropResult.items
    }
  });
});

app.post('/api/farm/stop', requireAuth, async (req, res) => {
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });

  const { data, error } = await supabaseAdmin
    .from('characters').update({ is_farming: false, last_claim_at: null }).eq('id', char.id).select('*').single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data) });
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));
