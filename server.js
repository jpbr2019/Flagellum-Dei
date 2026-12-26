const express = require('express');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 10000;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Faltam variáveis de ambiente do Supabase no Render.');
}

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
const supabaseAuth = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const CLASSES = ['Bárbaro', 'Necromante', 'Feiticeira', 'Druida', 'Ladina'];

const DIFFICULTIES = {
  normal:   { name: 'Normal',   reqMult: 1, rewardMult: 1.0, requires: null },
  pesadelo: { name: 'Pesadelo', reqMult: 2, rewardMult: 2.0, requires: 'normal' },
  tormento: { name: 'Tormento', reqMult: 3, rewardMult: 3.5, requires: 'pesadelo' },
  infernal: { name: 'Infernal', reqMult: 5, rewardMult: 6.0, requires: 'tormento' }
};

function makeArea(id, name, minLevel, tierMult = 1.0, mob = 'Monstros') {
  return {
    id,
    name,
    minLevel,
    mob,
    goldMult: Number((Math.pow(minLevel, 1.32) * 0.65 * tierMult).toFixed(2)),
    xpMult: Number((Math.pow(minLevel, 1.24) * 0.7 * tierMult).toFixed(2)),
    essChance: Number(Math.min(0.95, 0.05 + minLevel * 0.0065).toFixed(3)),
    essBonus: Math.max(0, Math.floor(minLevel / 28))
  };
}

const AREAS = [
  // 16 andares (Catedral -> Inferno)
  makeArea('f1',  'Catedral - Andar 1',      1,   1.0,  'Zumbis'),
  makeArea('f2',  'Catedral - Andar 2',      3,   1.0,  'Esqueletos'),
  makeArea('f3',  'Catedral - Andar 3',      5,   1.0,  'Caídos'),
  makeArea('f4',  'Catedral - Andar 4',      7,   1.0,  'Carniceiros'),
  makeArea('f5',  'Catacumbas - Andar 5',    9,   1.08, 'Homens-Cabra'),
  makeArea('f6',  'Catacumbas - Andar 6',    11,  1.08, 'Ocultos'),
  makeArea('f7',  'Catacumbas - Andar 7',    13,  1.08, 'Cuspidores Ácidos'),
  makeArea('f8',  'Catacumbas - Andar 8',    15,  1.08, 'Gárgulas'),
  makeArea('f9',  'Cavernas - Andar 9',      17,  1.15, 'Serpentes de Fogo'),
  makeArea('f10', 'Cavernas - Andar 10',     19,  1.15, 'Morcegos Demoníacos'),
  makeArea('f11', 'Cavernas - Andar 11',     21,  1.15, 'Elementais de Magma'),
  makeArea('f12', 'Cavernas - Andar 12',     23,  1.15, 'Verme-Caverna'),
  makeArea('f13', 'Inferno - Andar 13',      25,  1.25, 'Cavaleiros da Morte'),
  makeArea('f14', 'Inferno - Andar 14',      28,  1.25, 'Súcubos'),
  makeArea('f15', 'Inferno - Andar 15',      31,  1.25, 'Senhores das Chamas'),
  makeArea('f16', 'Inferno - Andar 16',      34,  1.25, 'Balrogs'),

  // 5 atos clássicos
  makeArea('a1_c', 'Acampamento das Ladinas', 36, 1.32, 'Corruptoras e Zumbis'),
  makeArea('a2_c', 'Lut Gholein',             42, 1.38, 'Escaravelhos do Deserto'),
  makeArea('a3_c', 'Kurast',                  48, 1.44, 'Fetiches da Selva'),
  makeArea('a4_c', 'Fortaleza do Pandemônio', 54, 1.50, 'Almas Ardentes'),
  makeArea('a5_c', 'Harrogath',               60, 1.56, 'Servos da Destruição'),

  // 5 atos seguintes
  makeArea('a1_n', 'Nova Tristram',           66, 1.64, 'Ressuscitados'),
  makeArea('a2_n', 'Caldeum',                 72, 1.72, 'Lacunis das Dunas'),
  makeArea('a3_n', 'Fortaleza do Bastião',    78, 1.80, 'Brutamontes do Abismo'),
  makeArea('a4_n', 'Paraíso Celestial',       84, 1.88, 'Corrompidos Celestiais'),
  makeArea('a5_n', 'Hespéria',                90, 1.96, 'Ceifadores de Almas'),

  // 7 regiões
  makeArea('r1', 'Cumes Fraturados',          96,  2.05, 'Lobos de Gelo e Khazras'),
  makeArea('r2', 'Scosglen',                  102, 2.15, 'Afogados e Espíritos da Mata'),
  makeArea('r3', 'Estepes Secas',             108, 2.25, 'Canibais das Estepes'),
  makeArea('r4', 'Kehjistan',                 115, 2.38, 'Cultistas de Areia'),
  makeArea('r5', 'Hawezar',                   122, 2.50, 'Serpentes e Zumbis do Pântano'),
  makeArea('r6', 'Nahantu',                   130, 2.65, 'Ocos e Bestas da Selva'),
  makeArea('r7', 'Santuário Profundo',        140, 2.85, 'Guardiões Ancestrais')
];

function getRequiredLevel(area, diff) {
  return area.minLevel * diff.reqMult;
}

function canAccessDifficulty(char, difficultyKey) {
  const diff = DIFFICULTIES[difficultyKey];
  if (!diff) return { ok: false, error: 'Dificuldade inválida.' };
  const cleared = Array.isArray(char.cleared_difficulties) ? char.cleared_difficulties : [];
  if (diff.requires && !cleared.includes(diff.requires)) {
    const reqName = DIFFICULTIES[diff.requires].name;
    return { ok: false, error: `Complete o modo ${reqName} antes de entrar em ${diff.name}.` };
  }
  return { ok: true };
}

async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token ausente.' });

  const { data, error } = await supabaseAuth.auth.getUser(token);
  if (error || !data?.user) return res.status(401).json({ error: 'Sessão inválida.' });
  req.user = data.user;
  next();
}

app.get('/api/config', (req, res) => {
  res.json({
    supabaseUrl: SUPABASE_URL,
    supabaseAnonKey: SUPABASE_ANON_KEY,
    classes: CLASSES,
    areas: AREAS.map(a => ({ id: a.id, name: a.name, minLevel: a.minLevel, mob: a.mob })),
    difficulties: Object.entries(DIFFICULTIES).map(([key, d]) => ({
      key,
      name: d.name,
      reqMult: d.reqMult,
      rewardMult: d.rewardMult,
      requires: d.requires
    }))
  });
});

app.get('/api/character', authMiddleware, async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('characters')
    .select('*')
    .eq('id', req.user.id)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: data || null });
});

app.post('/api/character/create', authMiddleware, async (req, res) => {
  const { className } = req.body;
  if (!CLASSES.includes(className)) {
    return res.status(400).json({ error: 'Classe inválida.' });
  }

  const payload = {
    id: req.user.id,
    email: req.user.email,
    class_name: className,
    level: 1,
    xp: 0,
    gold: 0,
    essences: 0,
    is_farming: false,
    current_area: 'f1',
    difficulty: 'normal',
    cleared_difficulties: [],
    last_claim_at: new Date().toISOString()
  };

  const { data, error } = await supabaseAdmin
    .from('characters')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: data });
});

app.post('/api/area/select', authMiddleware, async (req, res) => {
  const { areaId, difficulty } = req.body;
  const area = AREAS.find(a => a.id === areaId);
  const diff = DIFFICULTIES[difficulty];
  if (!area || !diff) return res.status(400).json({ error: 'Área ou dificuldade inválida.' });

  const { data: char, error } = await supabaseAdmin
    .from('characters')
    .select('*')
    .eq('id', req.user.id)
    .single();
  if (error || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });

  const access = canAccessDifficulty(char, difficulty);
  if (!access.ok) return res.status(400).json({ error: access.error });

  const requiredLevel = getRequiredLevel(area, diff);
  if (char.level < requiredLevel) {
    return res.status(400).json({
      error: `Nível mínimo para ${area.name} (${diff.name}): ${requiredLevel}`
    });
  }

  const { data: updated, error: upErr } = await supabaseAdmin
    .from('characters')
    .update({ current_area: area.id, difficulty })
    .eq('id', req.user.id)
    .select()
    .single();
  if (upErr) return res.status(500).json({ error: upErr.message });

  res.json({ character: updated });
});

app.post('/api/farm/start', authMiddleware, async (req, res) => {
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin
    .from('characters')
    .update({ is_farming: true, farm_started_at: now, last_claim_at: now })
    .eq('id', req.user.id)
    .select()
    .single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: data });
});

app.post('/api/farm/claim', authMiddleware, async (req, res) => {
  const { data: char, error } = await supabaseAdmin
    .from('characters')
    .select('*')
    .eq('id', req.user.id)
    .single();
  if (error || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });

  const nowDate = new Date();
  const lastClaim = char.last_claim_at ? new Date(char.last_claim_at) : nowDate;
  const seconds = Math.max(0, Math.min(86400, Math.floor((nowDate - lastClaim) / 1000)));

  const area = AREAS.find(a => a.id === char.current_area) || AREAS[0];
  const diffKey = DIFFICULTIES[char.difficulty] ? char.difficulty : 'normal';
  const diff = DIFFICULTIES[diffKey];

  const goldEarned = Math.floor(seconds * 1.5 * area.goldMult * diff.rewardMult);
  const xpEarned = Math.floor(seconds * 3 * area.xpMult * diff.rewardMult);

  const cycles = Math.floor(seconds / 20);
  let essencesEarned = 0;
  for (let i = 0; i < cycles; i++) {
    if (Math.random() < Math.min(0.95, area.essChance * diff.rewardMult)) {
      essencesEarned += 1 + Math.floor(area.essBonus * (diff.reqMult * 0.5));
    }
  }
  if (seconds >= 10 && cycles === 0 && Math.random() < Math.min(0.95, area.essChance * diff.rewardMult)) {
    essencesEarned = 1;
  }

  let level = char.level;
  let xp = char.xp + xpEarned;
  while (xp >= level * 100) {
    xp -= level * 100;
    level += 1;
  }

  const clearedSet = new Set(Array.isArray(char.cleared_difficulties) ? char.cleared_difficulties : []);
  if (area.id === 'r7') {
    clearedSet.add(diffKey);
  }

  const { data: updated, error: upErr } = await supabaseAdmin
    .from('characters')
    .update({
      level,
      xp,
      gold: Number(char.gold) + goldEarned,
      essences: Number(char.essences) + essencesEarned,
      cleared_difficulties: Array.from(clearedSet),
      last_claim_at: nowDate.toISOString()
    })
    .eq('id', req.user.id)
    .select()
    .single();

  if (upErr) return res.status(500).json({ error: upErr.message });

  res.json({
    character: updated,
    rewards: { gold: goldEarned, xp: xpEarned, essences: essencesEarned, seconds }
  });
});

app.post('/api/farm/stop', authMiddleware, async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('characters')
    .update({ is_farming: false })
    .eq('id', req.user.id)
    .select()
    .single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: data });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
