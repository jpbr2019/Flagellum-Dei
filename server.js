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

const AREAS = [
  ...Array.from({ length: 4 }, (_, i) => ({
    id: `f${i + 1}`, name: `Catedral - Andar ${i + 1}`,
    minLevel: 1 + i * 2, goldMult: 1 + i * 0.15, xpMult: 1 + i * 0.15, essChance: 0.05
  })),
  ...Array.from({ length: 4 }, (_, i) => ({
    id: `f${i + 5}`, name: `Catacumbas - Andar ${i + 5}`,
    minLevel: 9 + i * 2, goldMult: 1.7 + i * 0.2, xpMult: 1.7 + i * 0.2, essChance: 0.07
  })),
  ...Array.from({ length: 4 }, (_, i) => ({
    id: `f${i + 9}`, name: `Cavernas - Andar ${i + 9}`,
    minLevel: 17 + i * 2, goldMult: 2.6 + i * 0.25, xpMult: 2.6 + i * 0.25, essChance: 0.09
  })),
  ...Array.from({ length: 4 }, (_, i) => ({
    id: `f${i + 13}`, name: `Inferno - Andar ${i + 13}`,
    minLevel: 25 + i * 3, goldMult: 3.8 + i * 0.35, xpMult: 3.8 + i * 0.35, essChance: 0.12
  })),
  { id: 'a1_c', name: 'Acampamento das Ladinas', minLevel: 36, goldMult: 5.5, xpMult: 5.2, essChance: 0.14 },
  { id: 'a2_c', name: 'Lut Gholein',             minLevel: 42, goldMult: 6.5, xpMult: 6.0, essChance: 0.16 },
  { id: 'a3_c', name: 'Kurast',                  minLevel: 48, goldMult: 7.8, xpMult: 7.0, essChance: 0.18 },
  { id: 'a4_c', name: 'Fortaleza do Pandemônio', minLevel: 54, goldMult: 9.2, xpMult: 8.2, essChance: 0.20 },
  { id: 'a5_c', name: 'Harrogath',               minLevel: 60, goldMult: 11.0, xpMult: 9.5, essChance: 0.22 },
  { id: 'a1_n', name: 'Nova Tristram',           minLevel: 66, goldMult: 13.0, xpMult: 11.0, essChance: 0.24 },
  { id: 'a2_n', name: 'Caldeum',                 minLevel: 72, goldMult: 15.5, xpMult: 13.0, essChance: 0.26 },
  { id: 'a3_n', name: 'Fortaleza do Bastião',    minLevel: 78, goldMult: 18.0, xpMult: 15.0, essChance: 0.28 },
  { id: 'a4_n', name: 'Paraíso Celestial',       minLevel: 84, goldMult: 21.0, xpMult: 17.5, essChance: 0.30 },
  { id: 'a5_n', name: 'Hespéria',                minLevel: 90, goldMult: 25.0, xpMult: 20.0, essChance: 0.33 },
  { id: 'r1', name: 'Cumes Fraturados',          minLevel: 96,  goldMult: 30, xpMult: 24, essChance: 0.36 },
  { id: 'r2', name: 'Scosglen',                  minLevel: 102, goldMult: 36, xpMult: 28, essChance: 0.39 },
  { id: 'r3', name: 'Estepes Secas',             minLevel: 108, goldMult: 43, xpMult: 33, essChance: 0.42 },
  { id: 'r4', name: 'Kehjistan',                 minLevel: 115, goldMult: 52, xpMult: 39, essChance: 0.45 },
  { id: 'r5', name: 'Hawezar',                   minLevel: 122, goldMult: 62, xpMult: 46, essChance: 0.48 },
  { id: 'r6', name: 'Nahantu',                   minLevel: 130, goldMult: 75, xpMult: 55, essChance: 0.52 },
  { id: 'r7', name: 'Santuário Profundo',        minLevel: 140, goldMult: 90, xpMult: 66, essChance: 0.56 }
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
    areas: AREAS.map(a => ({ id: a.id, name: a.name, minLevel: a.minLevel })),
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
  const essencesEarned = seconds >= 10 && Math.random() < Math.min(0.9, area.essChance * diff.rewardMult) ? 1 : 0;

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
