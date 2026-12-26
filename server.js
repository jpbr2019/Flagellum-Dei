const express = require('express');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

const supabaseAuth = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const DIABLO_CLASSES = [
  'Bárbaro',
  'Mago / Feiticeira',
  'Necromante',
  'Paladino',
  'Cruzado',
  'Amazona',
  'Druida',
  'Assassina',
  'Caçador de Demônios',
  'Monge',
  'Feiticeiro (Witch Doctor)',
  'Ladino (Rogue)',
  'Espiritonata (Spiritborn)'
];

async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace('Bearer ', '').trim();
  if (!token) return res.status(401).json({ error: 'Token ausente.' });

  const { data, error } = await supabaseAuth.auth.getUser(token);
  if (error || !data.user) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }
  req.user = data.user;
  next();
}

app.get('/api/config', (req, res) => {
  res.json({
    supabaseUrl: SUPABASE_URL,
    supabaseAnonKey: SUPABASE_ANON_KEY,
    classes: DIABLO_CLASSES
  });
});

app.get('/api/character', authMiddleware, async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('characters')
    .select('*')
    .eq('id', req.user.id)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: data, serverTime: new Date().toISOString() });
});

app.post('/api/character/create', authMiddleware, async (req, res) => {
  const { className } = req.body;
  if (!DIABLO_CLASSES.includes(className)) {
    return res.status(400).json({ error: 'Classe inválida.' });
  }

  const { data: existing } = await supabaseAdmin
    .from('characters')
    .select('id')
    .eq('id', req.user.id)
    .maybeSingle();

  if (existing) {
    return res.status(400).json({ error: 'Personagem já criado.' });
  }

  const { data, error } = await supabaseAdmin
    .from('characters')
    .insert({
      id: req.user.id,
      email: req.user.email,
      class_name: className,
      level: 1,
      xp: 0,
      gold: 0,
      essences: 0,
      is_farming: false
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: data });
});

app.post('/api/farm/start', authMiddleware, async (req, res) => {
  const nowIso = new Date().toISOString();

  const { data: char } = await supabaseAdmin
    .from('characters')
    .select('*')
    .eq('id', req.user.id)
    .single();

  if (!char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  if (char.is_farming) {
    return res.json({ character: char, message: 'Já está caçando demônios!' });
  }

  const { data, error } = await supabaseAdmin
    .from('characters')
    .update({
      is_farming: true,
      farm_started_at: nowIso,
      last_claim_at: nowIso
    })
    .eq('id', req.user.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: data, serverTime: nowIso });
});

app.post('/api/farm/claim', authMiddleware, async (req, res) => {
  const now = new Date();
  const nowMs = now.getTime();

  const { data: char, error: fetchErr } = await supabaseAdmin
    .from('characters')
    .select('*')
    .eq('id', req.user.id)
    .single();

  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  if (!char.is_farming || !char.last_claim_at) {
    return res.status(400).json({ error: 'Você não está em modo de farm.' });
  }

  const lastClaimMs = new Date(char.last_claim_at).getTime();
  const rawSeconds = Math.floor((nowMs - lastClaimMs) / 1000);
  const elapsedSeconds = Math.min(Math.max(rawSeconds, 0), 43200);

  if (elapsedSeconds < 5) {
    return res.status(400).json({ error: 'Aguarde pelo menos 5 segundos para coletar.' });
  }

  const goldPerSec = 1 + (char.level - 1) * 0.5;
  const xpPerSec = 2 + (char.level - 1) * 1;

  const gainedGold = Math.floor(elapsedSeconds * goldPerSec);
  const gainedXp = Math.floor(elapsedSeconds * xpPerSec);
  const gainedEssences = Math.floor(elapsedSeconds / 60);

  let newLevel = char.level;
  let newXp = Number(char.xp) + gainedXp;
  let xpToNextLevel = newLevel * 100;

  while (newXp >= xpToNextLevel) {
    newXp -= xpToNextLevel;
    newLevel += 1;
    xpToNextLevel = newLevel * 100;
  }

  const { data: updated, error: updateErr } = await supabaseAdmin
    .from('characters')
    .update({
      level: newLevel,
      xp: newXp,
      gold: Number(char.gold) + gainedGold,
      essences: Number(char.essences) + gainedEssences,
      last_claim_at: now.toISOString()
    })
    .eq('id', req.user.id)
    .select()
    .single();

  if (updateErr) return res.status(500).json({ error: updateErr.message });

  res.json({
    character: updated,
    rewards: {
      seconds: elapsedSeconds,
      gold: gainedGold,
      xp: gainedXp,
      essences: gainedEssences
    },
    serverTime: now.toISOString()
  });
});

app.post('/api/farm/stop', authMiddleware, async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('characters')
    .update({ is_farming: false, farm_started_at: null })
    .eq('id', req.user.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: data });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));
