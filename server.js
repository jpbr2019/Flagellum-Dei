const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');
const { addToStack, parseQuantity, takePotion } = require('./lib/inventory');
const { updateVersionedCharacter } = require('./lib/character-store');
const {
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
} = require('./lib/game-rules');

const app = express();
app.use(express.json({ limit: '256kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Faltam variáveis de ambiente: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const GAME_TITLE = 'FLAGELLUM DEI';
const CITY_NAME = 'Vespera Sanctum';

const CLASS_CATALOG = [
  {
    id: 'valkyrie', base: 'Valquíria', m: 'Valquírio', f: 'Valquíria',
    mainWeapons: ['Arcos', 'Lanças', 'Azagaias'], offhand: ['Aljavas', 'Escudos'],
    skills: ['Seta dos Ventos Alísios', 'Investida de Borrasca', 'Evasão Alada', 'Dilúvio de Hastes'],
    desc: 'Guerreiros de elite treinados para alternar entre ataques precisos à distância e estocadas velozes com lança.',
    lore: 'Vindos das ilhas tempestuosas do sul, juraram proteger as fronteiras antigas contra invasores marítimos e bestas abissais.'
  },
  {
    id: 'rune_architect', base: 'Arquiteto de Runas', m: 'Arquiteto de runas', f: 'Arquiteta de runas',
    mainWeapons: ['Varinhas', 'Cajados', 'Espadas', 'Adagas'], offhand: ['Orbes', 'Chapéus'],
    skills: ['Selo de Implosão', 'Vetor Arcano', 'Diagrama de Contenção', 'Dobra de Coordenadas'],
    desc: 'Estudiosos que moldam a energia pura através de símbolos geométricos e runas gravadas no ar.',
    lore: 'Expulsos das antigas academias por ousarem reescrever as leis da magia, viajam em busca de fragmentos de conhecimento proibido.'
  },
  {
    id: 'hidden_blade', base: 'Lâmina Oculta', m: 'Shinobi', f: 'Kunoichi',
    mainWeapons: ['Katars'], offhand: ['Escudos', 'Garra secundária'],
    skills: ['Incisão do Ocaso', 'Armadilha de Pólvora Negra', 'Salto entre Sombras', 'Peçonha Silenciosa'],
    desc: 'Infiltradores silenciosos especialistas em eliminar alvos de alto valor antes mesmo de serem notados.',
    lore: 'Criados em monastérios ocultos nas montanhas, servem como a lâmina invisível que mantém o equilíbrio entre reinos corruptos.'
  },
  {
    id: 'blood_raider', base: 'Saqueador de Sangue', m: 'Saqueador de sangue', f: 'Saqueadora de sangue',
    mainWeapons: ['Espadas', 'Machados', 'Maças', 'Armas de haste'], offhand: ['Empunhadura dupla', 'Elmos', 'Cintos'],
    skills: ['Êxtase Rubro', 'Fratura de Rocha', 'Turbilhão Sangrento', 'Urro das Estepes'],
    desc: 'Combatentes implacáveis que transformam a própria dor e a fúria do combate em força física descomunal.',
    lore: 'Sobreviventes das estepes devastadas pela guerra, carregam cicatrizes rituais que despertam o frenesi ancestral em batalha.'
  },
  {
    id: 'tracker', base: 'Rastreador', m: 'Rastreador', f: 'Rastreadora',
    mainWeapons: ['Bestas de mão', 'Arcos', 'Bestas'], offhand: ['Aljavas', 'Capas'],
    skills: ['Disparo de Engrenagem', 'Mandíbula de Ferro', 'Cortina de Cinzas', 'Salva de Agulhas'],
    desc: 'Caçadores implacáveis que usam dispositivos mecânicos, armadilhas e disparos velozes para abater monstros.',
    lore: 'Após terem suas vilas reduzidas a cinzas por criaturas sombrias, dedicaram a vida a caçar cada abominação até a extinção.'
  },
  {
    id: 'noctivago', base: 'Noctívago', m: 'Noctívago', f: 'Noctívaga',
    mainWeapons: ['Lanças', 'Alabardas', 'Glaives'], offhand: ['Relíquias de sangue', 'Auxiliares'],
    skills: ['Perfuração Carmim', 'Sudário de Névoa', 'Colheita de Pulso', 'Voo de Morcegos'],
    desc: 'Guerreiros amaldiçoados que dominam a magia hemática para perfurar inimigos e regenerar a própria vitalidade.',
    lore: 'Antigos nobres infectados por uma praga vampírica que usam sua própria maldição como arma contra as trevas.'
  },
  {
    id: 'inquisitor', base: 'Inquisidor', m: 'Inquisidor', f: 'Inquisitora',
    mainWeapons: ['Manguais', 'Espadas', 'Machados', 'Maças'], offhand: ['Escudos'],
    skills: ['Martelo do Dogma', 'Cegueira da Catedral', 'Carga da Ordem', 'Decreto de Ferro'],
    desc: 'Fanáticos blindados que marcham na linha de frente punindo hereges com aço pesado e luz implacável.',
    lore: 'Enviados pelos tribunais da Catedral de Ferro, percorrem terras sem lei executando sentenças em nome da ordem absoluta.'
  },
  {
    id: 'grove_warden', base: 'Guardião da Mata', m: 'Guardião da mata', f: 'Guardiã da mata',
    mainWeapons: ['Cajados', 'Maças', 'Machados', 'Armas de haste'], offhand: ['Totens', 'Peles'],
    skills: ['Possessão do Lobo Cinzento', 'Encarnação do Urso Pardo', 'Garras da Raiz Antiga', 'Chamado da Alcateia'],
    desc: 'Xamãs que invocam espíritos animais para possuírem seus próprios corpos, assumindo a forma e a ferocidade das bestas.',
    lore: 'Protetores das florestas primordiais que selaram pactos de sangue com os espíritos selvagens, emprestando a própria carne para defender a natureza.'
  },
  {
    id: 'aether_mage', base: 'Mago do Éter', m: 'Mago do éter', f: 'Maga do éter',
    mainWeapons: ['Cajados', 'Varinhas', 'Orbes'], offhand: ['Focos', 'Escudos'],
    skills: ['Núcleo Incandescente', 'Geada Abissal', 'Descarga Etérea', 'Prisma Protetor'],
    desc: 'Conjuradores natos que canalizam as forças brutas do fogo, gelo e relâmpago diretamente do plano etéreo.',
    lore: 'Nascidos com o dom instável da magia elemental, aprenderam a domar tempestades internas para não serem consumidos por elas.'
  },
  {
    id: 'ash_knight', base: 'Cavaleiro de Cinzas', m: 'Cavaleiro de cinzas', f: 'Cavaleira de cinzas',
    mainWeapons: ['Espadas', 'Machados', 'Maças', 'Arcos'], offhand: ['Escudos', 'Armaduras pesadas'],
    skills: ['Talho de Brasa Viva', 'Escudo de Fuligem', 'Avanço Vulcânico', 'Chuva de Fagulhas'],
    desc: 'Veteranos versáteis treinados no domínio de qualquer arma e na resistência sob armaduras forjadas no fogo.',
    lore: 'Únicos sobreviventes de uma legião dizimada em um cerco vulcânico, carregam armas temperadas nas cinzas de seus irmãos.'
  },
  {
    id: 'shadow_hunter', base: 'Caçadora das Sombras', m: 'Caçador das sombras', f: 'Caçadora das sombras',
    mainWeapons: ['Adagas', 'Espadas', 'Arcos', 'Bestas'], offhand: ['Aljavas', 'Armaduras médias'],
    skills: ['Estocada nas Costas', 'Flecha da Penumbra', 'Finta Veloz', 'Emboscada de Beco'],
    desc: 'Mercenários ágeis que combinam esgrima rápida com tiros precisos, explorando cada brecha na guarda inimiga.',
    lore: 'Criados nas vielas escuras das grandes metrópoles, vendem suas lâminas e flechas para quem pagar o preço justo.'
  },
  {
    id: 'basalt_pilgrim', base: 'Peregrino de Basalto', m: 'Peregrino de basalto', f: 'Peregrina de basalto',
    mainWeapons: ['Armas de punho', 'Bastões pesados', 'Maças', 'Espadas'], offhand: ['Pedras espirituais'],
    skills: ['Impacto de Magma', 'Palma de Obsidiana', 'Tremor de Pedra', 'Serenidade de Basalto'],
    desc: 'Mestres das artes marciais que canalizam energia espiritual através de golpes rápidos e corpo inabalável.',
    lore: 'Monges nômades que meditam nos picos vulcânicos de basalto para forjar o corpo tão duro quanto a rocha e leve como o vento.'
  },
  {
    id: 'totem_warden', base: 'Guardião do Totem', m: 'Guardião totêmico', f: 'Guardiã totêmica',
    mainWeapons: ['Glaives', 'Bastões', 'Armas de haste'], offhand: ['Armas de duas mãos'],
    skills: ['Guardião Jaguar (Assistente)', 'Casco da Tartaruga (Buff)', 'Grito da Águia (Debuff)', 'Elo dos Espíritos'],
    desc: 'Guerreiros místicos que invocam espíritos animais ao seu lado como assistentes espirituais para fortalecer aliados e enfraquecer inimigos.',
    lore: 'Herdeiros de uma civilização perdida nas selvas profundas, mantêm vivo o pacto ancestral onde espíritos guias lutam ao lado dos mortais sem jamais possuí-los.'
  },
  {
    id: 'ossuary', base: 'Ossário', m: 'Ossário', f: 'Ossária',
    mainWeapons: ['Foices de uma ou duas mãos', 'Varinhas', 'Adagas', 'Espadas rituais'], offhand: ['Filactérios', 'Focos', 'Escudos'],
    skills: ['Convocar Falange Óssea', 'Lança de Marfim', 'Detonação de Restos', 'Cárcere de Costelas'],
    desc: 'Guardião das catacumbas que ergue falanges de ossos e empunha foices, lâminas e focos profanos.',
    lore: 'Zeladores das catacumbas antigas que estudam a linha entre a vida e a morte para impedir que os mortos sejam profanados.'
  },
  {
    id: 'sacred_warden', base: 'Guardião Sagrado', m: 'Guardião sagrado', f: 'Guardiã sagrada',
    mainWeapons: ['Cetros', 'Espadas', 'Maças', 'Machados'], offhand: ['Escudos'],
    skills: ['Aura do Sol Nascente', 'Golpe da Alvorada', 'Bastião Luminoso', 'Prece Vital'],
    desc: 'Campeões virtuosos que protegem aliados com auras sagradas e esmagam o mal com fé inabalável.',
    lore: 'Cavaleiros ungidos nos templos solares que juraram ser o escudo dos inocentes nas horas mais sombrias.'
  },
  {
    id: 'lightning_reaper', base: 'Ceifador de Raios', m: 'Ceifador de raios', f: 'Ceifadora de raios',
    mainWeapons: ['Lâminas curvas', 'Adagas gêmeas'], offhand: ['Lâmina secundária'],
    skills: ['Corte de Alta Tensão', 'Bailado das Lâminas', 'Ciclone Elétrico', 'Centelha Veloz'],
    desc: 'Duelistas velozes que fundem acrobacias marciais com cortes eletrificados em alta velocidade.',
    lore: 'Navegadores das tempestades eternas que aprenderam a capturar o relâmpago em suas lâminas gêmeas para cortar os céus.'
  },
  {
    id: 'vodouist', base: 'Voduísta', m: 'Houngan', f: 'Mambo',
    mainWeapons: ['Facas cerimoniais', 'Zarabatanas', 'Cajados'], offhand: ['Mojos', 'Máscaras vodu'],
    skills: ['Zaragatoa Peçonhenta', 'Despertar do Pântano', 'Nuvem de Insetos', 'Fetiche de Maldição'],
    desc: 'Xamãs místicos que invocam enxames, espíritos e maldições debilitantes através de rituais tribais.',
    lore: 'Sacerdotes dos pântanos profundos que ouvem os sussurros dos ancestrais e usam venenos e espíritos para punir intrusos.'
  }
];

const CLASSES = CLASS_CATALOG.map((c) => c.base);

const DIFFICULTIES = [
  { key: 'normal', name: 'Normal', reqMult: 1, rewardMult: 1, resistPenalty: 0, crMult: 1, requires: null },
  { key: 'pesadelo', name: 'Pesadelo', reqMult: 2, rewardMult: 2, resistPenalty: 20, crMult: 2.2, requires: null },
  { key: 'tormento', name: 'Tormento', reqMult: 3, rewardMult: 3.5, resistPenalty: 40, crMult: 4.5, requires: null },
  { key: 'infernal', name: 'Infernal', reqMult: 5, rewardMult: 6, resistPenalty: 60, crMult: 8.5, requires: null }
];

const DIFFICULTY_QUALITY = {
  normal: { goldDropMult: 1, dropChanceBonus: 0, weights: { comum: 60, magico: 26, raro: 10, epico: 3, lendario: 0.9, ancestral: 0.1 } },
  pesadelo: { goldDropMult: 1.8, dropChanceBonus: 0.08, weights: { comum: 0, magico: 50, raro: 32, epico: 13, lendario: 4.5, ancestral: 0.5 } },
  tormento: { goldDropMult: 3.2, dropChanceBonus: 0.16, weights: { comum: 0, magico: 0, raro: 52, epico: 30, lendario: 15, ancestral: 3 } },
  infernal: { goldDropMult: 5.5, dropChanceBonus: 0.25, weights: { comum: 0, magico: 0, raro: 0, epico: 52, lendario: 34, ancestral: 14 } }
};

const RARITY_ORDER = ['comum', 'magico', 'raro', 'epico', 'lendario', 'ancestral'];
const RARITY_SELL_VALUES = { comum: 15, magico: 45, raro: 140, epico: 420, lendario: 1350, ancestral: 4200 };
const RUNE_SOCKET_CHANCE = { comum: 90, magico: 80, raro: 68, epico: 55, lendario: 40, ancestral: 28 };

const UPGRADE_RULES = [
  { level: 1, success: 98, downgrade: 0, gold: 80, essences: 1 },
  { level: 2, success: 94, downgrade: 0, gold: 120, essences: 2 },
  { level: 3, success: 89, downgrade: 0, gold: 180, essences: 3 },
  { level: 4, success: 83, downgrade: 0, gold: 260, essences: 4 },
  { level: 5, success: 76, downgrade: 0, gold: 360, essences: 6 },
  { level: 6, success: 68, downgrade: 0, gold: 500, essences: 8 },
  { level: 7, success: 60, downgrade: 0, gold: 700, essences: 11 },
  { level: 8, success: 48, downgrade: 0, gold: 1000, essences: 15 },
  { level: 9, success: 38, downgrade: 45, gold: 1400, essences: 20 },
  { level: 10, success: 28, downgrade: 55, gold: 1900, essences: 26 },
  { level: 11, success: 18, downgrade: 65, gold: 2600, essences: 34 },
  { level: 12, success: 10, downgrade: 75, gold: 3500, essences: 45 }
];

const CITY_HUB = {
  id: 'hesperia_city',
  name: CITY_NAME,
  minLevel: 1,
  mob: `Guarda de ${CITY_NAME}`,
  isHub: true,
  facilities: [
    { id: 'blacksmith_market', name: 'Mercado do Ferreiro', freeAccess: true, requirement: null, description: 'Compra e venda livre de poções de HP/MP, sucatas, gemas e materiais.' },
    { id: 'inn', name: `Estalagem / Hotel de ${CITY_NAME}`, freeAccess: true, requirement: null, description: 'Descanso pago para recuperar HP/MP, remover nocaute e ganhar barreira.' },
    { id: 'blacksmith', name: 'Forja do Ferreiro', freeAccess: true, requirement: null, description: 'Fabricação por classe e upgrade (+1 a +12) com rolagem de dados.' },
    { id: 'reliquary', name: 'Relicário Profano', freeAccess: true, requirement: null, description: 'Inspeção de CR, ressonância e encaixe de runas com chance de falha.' },
    { id: 'altar', name: 'Altar de Prestígio', freeAccess: false, requirement: `Nível ${PRESTIGE_MIN_LEVEL}+`, description: `Ressonância e Excelência (Paragon) a partir do nível ${PRESTIGE_MIN_LEVEL} (ao alcançar o Tomo 2).` }
  ]
};

const MARKET_CATALOG = [
  { id: 'm_hp_30', name: 'Poção de Vida (30% HP)', kind: 'potion_hp', potionType: 'hp', rarity: 'comum', price: 25, healPct: 0.30, manaPct: 0, imageId: 'm_hp_30' },
  { id: 'm_hp_50', name: 'Poção de Vida (50% HP)', kind: 'potion_hp', potionType: 'hp', rarity: 'magico', price: 50, healPct: 0.50, manaPct: 0, imageId: 'm_hp_50' },
  { id: 'm_hp_100', name: 'Poção de Vida Suprema (100% HP)', kind: 'potion_hp', potionType: 'hp', rarity: 'raro', price: 110, healPct: 1.00, manaPct: 0, imageId: 'm_hp_100' },
  { id: 'm_mp_30', name: 'Poção de Mana (30% MP)', kind: 'potion_mp', potionType: 'mp', rarity: 'comum', price: 25, healPct: 0, manaPct: 0.30, imageId: 'm_mp_30' },
  { id: 'm_mp_50', name: 'Poção de Mana (50% MP)', kind: 'potion_mp', potionType: 'mp', rarity: 'magico', price: 50, healPct: 0, manaPct: 0.50, imageId: 'm_mp_50' },
  { id: 'm_mp_100', name: 'Poção de Mana Suprema (100% MP)', kind: 'potion_mp', potionType: 'mp', rarity: 'raro', price: 110, healPct: 0, manaPct: 1.00, imageId: 'm_mp_100' },
  { id: 'm_gem_ruby', name: 'Rubi Bruto (Força/CR)', kind: 'item', rarity: 'magico', price: 120, stat: 'strength', amount: 1, imageId: 'm_gem_ruby' },
  { id: 'm_gem_emerald', name: 'Esmeralda Lapidada (Destreza)', kind: 'item', rarity: 'raro', price: 320, stat: 'dexterity', amount: 1, imageId: 'm_gem_emerald' },
  { id: 'm_gem_topaz', name: 'Topázio Solar (Magic Find)', kind: 'item', rarity: 'epico', price: 650, stat: 'magicFind', amount: 1, imageId: 'm_gem_topaz' },
  { id: 'm_relic_gold', name: 'Selo Dourado (Gold Find)', kind: 'item', rarity: 'lendario', price: 1200, stat: 'goldFind', amount: 1, imageId: 'm_relic_gold' },
  { id: 'm_essence_pack', name: 'Frasco de Essências (+15)', kind: 'item', rarity: 'ancestral', price: 900, essences: 15, imageId: 'm_essence_pack' }
];

const INN_TIERS = [
  { id: 'inn_bench', name: 'Banco da Vigília', costGold: 20, hpPct: 0.40, mpPct: 0.40, barrierPct: 0, clearsKnockout: false, desc: 'Descanso rápido na estalagem. Recupera 40% HP e MP.' },
  { id: 'inn_room', name: 'Quarto da Estalagem', costGold: 65, hpPct: 0.80, mpPct: 0.80, barrierPct: 0.05, clearsKnockout: true, desc: 'Cama limpa e banho quente. Remove nocaute e recupera 80% HP/MP.' },
  { id: 'hotel_suite', name: 'Suíte do Hotel Sanctum', costGold: 150, hpPct: 1.00, mpPct: 1.00, barrierPct: 0.15, clearsKnockout: true, desc: 'Recuperação total (100% HP/MP), remove nocaute e concede +15% de Barreira.' }
];

const ITEM_ART_META = {
  m_hp_30: { shape: 'potion', color: '#d9383a', accent: '#ffd6d6' },
  m_hp_50: { shape: 'potion', color: '#e0245e', accent: '#ffe4ec' },
  m_hp_100: { shape: 'potion', color: '#ff3b30', accent: '#fff066' },
  m_mp_30: { shape: 'potion', color: '#2f7de1', accent: '#d8ecff' },
  m_mp_50: { shape: 'potion', color: '#1d4ed8', accent: '#bae6fd' },
  m_mp_100: { shape: 'potion', color: '#38bdf8', accent: '#fef08a' },
  m_gem_ruby: { shape: 'gem', color: '#e11d48', accent: '#fda4af' },
  m_gem_emerald: { shape: 'gem', color: '#10b981', accent: '#a7f3d0' },
  m_gem_topaz: { shape: 'gem', color: '#f59e0b', accent: '#fef3c7' },
  m_relic_gold: { shape: 'ring', color: '#eab308', accent: '#fef9c3' },
  m_essence_pack: { shape: 'flask', color: '#a855f7', accent: '#f3e8ff' }
};

const FORGE_RECIPES = [
  { id: 'wp_valkyrie', classAffinity: 'Valquíria', slot: 'mainHand', name: 'Lança dos Ventos Alísios', rarity: 'raro', imageId: 'wp_valkyrie', stats: { strength: 8, dexterity: 6, crBonus: 95 }, materials: [{ name: 'Rubi Bruto (Força/CR)', qty: 1 }, { essences: 6, gold: 180 }], desc: 'Arma única da Valquíria. Estocadas velozes e arremessos precisos.' },
  { id: 'wp_rune', classAffinity: 'Arquiteto de Runas', slot: 'mainHand', name: 'Cajado do Vetor Arcano', rarity: 'raro', imageId: 'wp_rune', stats: { intelligence: 10, vitality: 4, crBonus: 95 }, materials: [{ name: 'Esmeralda Lapidada (Destreza)', qty: 1 }, { essences: 6, gold: 180 }], desc: 'Arma única do Arquiteto de Runas. Amplifica selos e mana.' },
  { id: 'wp_shinobi', classAffinity: 'Lâmina Oculta', slot: 'mainHand', name: 'Katar da Penumbra', rarity: 'raro', imageId: 'wp_shinobi', stats: { dexterity: 10, strength: 5, crBonus: 100 }, materials: [{ name: 'Esmeralda Lapidada (Destreza)', qty: 1 }, { essences: 6, gold: 180 }], desc: 'Arma única da Lâmina Oculta. Golpes críticos e furtivos.' },
  { id: 'wp_blood', classAffinity: 'Saqueador de Sangue', slot: 'mainHand', name: 'Machado do Êxtase Rubro', rarity: 'epico', imageId: 'wp_blood', stats: { strength: 14, vitality: 6, crBonus: 140 }, materials: [{ name: 'Rubi Bruto (Força/CR)', qty: 2 }, { essences: 10, gold: 320 }], desc: 'Arma única do Saqueador de Sangue. Gume pesado de alto impacto.' },
  { id: 'wp_tracker', classAffinity: 'Rastreador', slot: 'mainHand', name: 'Besta de Engrenagens', rarity: 'raro', imageId: 'wp_tracker', stats: { dexterity: 9, intelligence: 4, crBonus: 95 }, materials: [{ name: 'Topázio Solar (Magic Find)', qty: 1 }, { essences: 6, gold: 180 }], desc: 'Arma única do Rastreador. Disparo mecânico de alta precisão.' },
  { id: 'wp_noctivago', classAffinity: 'Noctívago', slot: 'mainHand', name: 'Alabarda Carmim', rarity: 'epico', imageId: 'wp_noctivago', stats: { strength: 10, vitality: 8, crBonus: 140 }, materials: [{ name: 'Rubi Bruto (Força/CR)', qty: 1 }, { essences: 10, gold: 320 }], desc: 'Arma única do Noctívago. Haste hemática com vitalidade.' },
  { id: 'wp_inquisitor', classAffinity: 'Inquisidor', slot: 'mainHand', name: 'Mangual do Dogma', rarity: 'epico', imageId: 'wp_inquisitor', stats: { strength: 11, vitality: 9, crBonus: 140 }, materials: [{ name: 'Rubi Bruto (Força/CR)', qty: 1 }, { essences: 10, gold: 320 }], desc: 'Arma única do Inquisidor. Esmaece defesas pesadas.' },
  { id: 'wp_grove', classAffinity: 'Guardião da Mata', slot: 'mainHand', name: 'Cajado da Raiz Antiga', rarity: 'raro', imageId: 'wp_grove', stats: { vitality: 8, intelligence: 7, crBonus: 95 }, materials: [{ name: 'Esmeralda Lapidada (Destreza)', qty: 1 }, { essences: 6, gold: 180 }], desc: 'Arma única do Guardião da Mata. Ressonância selvagem.' },
  { id: 'wp_aether', classAffinity: 'Mago do Éter', slot: 'mainHand', name: 'Orbe da Tempestade Etérea', rarity: 'epico', imageId: 'wp_aether', stats: { intelligence: 15, magicFind: 2, crBonus: 145 }, materials: [{ name: 'Topázio Solar (Magic Find)', qty: 1 }, { essences: 10, gold: 320 }], desc: 'Arma única do Mago do Éter. Núcleo elemental instável.' },
  { id: 'wp_ash', classAffinity: 'Cavaleiro de Cinzas', slot: 'mainHand', name: 'Espada de Brasa Viva', rarity: 'raro', imageId: 'wp_ash', stats: { strength: 9, vitality: 6, crBonus: 95 }, materials: [{ name: 'Rubi Bruto (Força/CR)', qty: 1 }, { essences: 6, gold: 180 }], desc: 'Arma única do Cavaleiro de Cinzas. Aço temperado em brasa.' },
  { id: 'wp_shadow', classAffinity: 'Caçadora das Sombras', slot: 'mainHand', name: 'Adagas da Penumbra', rarity: 'raro', imageId: 'wp_shadow', stats: { dexterity: 10, goldFind: 2, crBonus: 95 }, materials: [{ name: 'Esmeralda Lapidada (Destreza)', qty: 1 }, { essences: 6, gold: 180 }], desc: 'Arma única da Caçadora das Sombras. Velocidade e saque.' },
  { id: 'wp_basalt', classAffinity: 'Peregrino de Basalto', slot: 'mainHand', name: 'Manoplas de Obsidiana', rarity: 'raro', imageId: 'wp_basalt', stats: { strength: 8, dexterity: 7, crBonus: 95 }, materials: [{ name: 'Rubi Bruto (Força/CR)', qty: 1 }, { essences: 6, gold: 180 }], desc: 'Arma única do Peregrino de Basalto. Impacto sísmico.' },
  { id: 'wp_totem', classAffinity: 'Guardião do Totem', slot: 'mainHand', name: 'Glaive do Jaguar Ancestral', rarity: 'epico', imageId: 'wp_totem', stats: { strength: 10, intelligence: 8, crBonus: 140 }, materials: [{ name: 'Topázio Solar (Magic Find)', qty: 1 }, { essences: 10, gold: 320 }], desc: 'Arma única do Guardião do Totem. Haste espiritual de 2 mãos.' },
  { id: 'wp_ossuary', classAffinity: 'Ossário', slot: 'mainHand', name: 'Foice de Marfim', rarity: 'epico', imageId: 'wp_ossuary', stats: { intelligence: 13, vitality: 6, crBonus: 140 }, materials: [{ name: 'Esmeralda Lapidada (Destreza)', qty: 1 }, { essences: 10, gold: 320 }], desc: 'Arma única do Ossário. Ceifa restos e fortalece falanges.' },
  { id: 'wp_sacred', classAffinity: 'Guardião Sagrado', slot: 'mainHand', name: 'Cetro da Alvorada', rarity: 'raro', imageId: 'wp_sacred', stats: { vitality: 9, intelligence: 6, crBonus: 95 }, materials: [{ name: 'Rubi Bruto (Força/CR)', qty: 1 }, { essences: 6, gold: 180 }], desc: 'Arma única do Guardião Sagrado. Luz protetora.' },
  { id: 'wp_lightning', classAffinity: 'Ceifador de Raios', slot: 'mainHand', name: 'Lâminas Gêmeas do Trovão', rarity: 'epico', imageId: 'wp_lightning', stats: { dexterity: 14, strength: 5, crBonus: 145 }, materials: [{ name: 'Esmeralda Lapidada (Destreza)', qty: 2 }, { essences: 10, gold: 320 }], desc: 'Arma única do Ceifador de Raios. Cortes elétricos.' },
  { id: 'wp_vodou', classAffinity: 'Voduísta', slot: 'mainHand', name: 'Adaga Ritual do Pântano', rarity: 'raro', imageId: 'wp_vodou', stats: { intelligence: 9, magicFind: 3, crBonus: 95 }, materials: [{ name: 'Topázio Solar (Magic Find)', qty: 1 }, { essences: 6, gold: 180 }], desc: 'Arma única do Voduísta. Glifos de peçonha e maldição.' },
  { id: 'eq_chest_aegis', classAffinity: 'Todas', slot: 'chest', name: 'Peitoral do Sanctum', rarity: 'raro', imageId: 'eq_chest', stats: { vitality: 10, strength: 4, crBonus: 80 }, materials: [{ name: 'Rubi Bruto (Força/CR)', qty: 1 }, { essences: 5, gold: 160 }], desc: 'Equipamento de torso com encaixes para runas.' },
  { id: 'eq_helm_crown', classAffinity: 'Todas', slot: 'head', name: 'Elmo da Vigília', rarity: 'magico', imageId: 'eq_helm', stats: { vitality: 6, intelligence: 4, crBonus: 55 }, materials: [{ essences: 3, gold: 100 }], desc: 'Equipamento de cabeça com encaixes para runas.' },
  { id: 'jw_ring_sol', classAffinity: 'Todas', slot: 'ring1', name: 'Anel do Sol Nascente', rarity: 'epico', imageId: 'jw_ring', stats: { goldFind: 4, magicFind: 4, crBonus: 110 }, materials: [{ name: 'Selo Dourado (Gold Find)', qty: 1 }, { essences: 8, gold: 260 }], desc: 'Joia que amplia fortuna, raridade e aceita runas.' },
  { id: 'jw_amulet_abyss', classAffinity: 'Todas', slot: 'neck', name: 'Amuleto da Relíquia Antiga', rarity: 'lendario', imageId: 'jw_amulet', stats: { strength: 8, dexterity: 8, intelligence: 8, vitality: 8, crBonus: 190 }, materials: [{ name: 'Topázio Solar (Magic Find)', qty: 1 }, { name: 'Selo Dourado (Gold Find)', qty: 1 }, { essences: 14, gold: 500 }], desc: 'Joia lendária de alta ressonância e encaixes para runas.' }
];

const TOMOS = [
  { id: 'tomo_1', index: 1, title: 'O Despertar da Cinza', biome: 'Terras de Bruma', miniBoss: { id: 'mb_1', name: 'O Coveiro da Vigília' }, boss: { id: 'boss_1', name: 'O Carnífice da Bruma' }, areas: [{ id: 'f1', name: 'Bruma - Estrada 01', minLevel: 1, mob: 'Supurante Profanado' }, { id: 'f2', name: 'Bruma - Vala 02', minLevel: 3, mob: 'Exumados' }, { id: 'f3', name: 'Bruma - Patíbulo 03', minLevel: 5, mob: 'Profanados' }, { id: 'f4', name: 'Bruma - Ossário 04', minLevel: 7, mob: 'Amálgama de Ossos' }, { id: 'f5', name: 'Bruma - Muralha 05', minLevel: 9, mob: 'Arqueiro Cadavérico' }, { id: 'f6', name: 'Bruma - Matadouro 06', minLevel: 11, mob: 'Arauto do Terror' }, { id: 'f7', name: 'Bruma - Capela 07', minLevel: 13, mob: 'Fanático Profano' }] },
  { id: 'tomo_2', index: 2, title: 'O Sol que Sangra', biome: 'Dunas do Sol Morto', miniBoss: { id: 'mb_2', name: 'Sumo-Sacerdote das Dunas' }, boss: { id: 'boss_2', name: 'Faraó da Cinza Ardente' }, areas: [{ id: 'f8', name: 'Dunas - Cripta 08', minLevel: 15, mob: 'Enfaixado de Cinza' }, { id: 'f9', name: 'Dunas - Escaravelho 09', minLevel: 17, mob: 'Escaravelho de Brasa' }, { id: 'f10', name: 'Dunas - Colmeia 10', minLevel: 19, mob: 'Enxame de Ferrão Rubro' }, { id: 'f11', name: 'Dunas - Toca 11', minLevel: 21, mob: 'Víbora das Dunas' }, { id: 'f12', name: 'Dunas - Rota 12', minLevel: 23, mob: 'Flagelante Ressequido' }, { id: 'f13', name: 'Dunas - Oásis 13', minLevel: 25, mob: 'Fera de Areia e Osso' }, { id: 'f14', name: 'Dunas - Altar 14', minLevel: 28, mob: 'Oficiante Carmesim' }] },
  { id: 'tomo_3', index: 3, title: 'A Peste das Águas', biome: 'Brejo dos Corvos', miniBoss: { id: 'mb_3', name: 'Draga do Brejo' }, boss: { id: 'boss_3', name: 'Rei do Lodo Negro' }, areas: [{ id: 'f15', name: 'Brejo - Mangue 15', minLevel: 31, mob: 'Açoitado do Mangue' }, { id: 'f16', name: 'Brejo - Caldeirão 16', minLevel: 34, mob: 'Feiticeiro da Ferrugem' }, { id: 'f17', name: 'Brejo - Galhos 17', minLevel: 36, mob: 'Saltador da Peste' }, { id: 'f18', name: 'Brejo - Nuvem 18', minLevel: 42, mob: 'Nuvem de Podridão' }, { id: 'f19', name: 'Brejo - Canal 19', minLevel: 48, mob: 'Ventre de Lodo' }, { id: 'f20', name: 'Brejo - Poço 20', minLevel: 54, mob: 'Inchado do Brejo' }, { id: 'a1_c', name: 'Brejo - Santuário 21', minLevel: 60, mob: 'Prelado da Água Negra' }] },
  { id: 'tomo_4', index: 4, title: 'O Frio da Heresia', biome: 'Picos de Basalto', miniBoss: { id: 'mb_4', name: 'Sentinela do Zero Absoluto' }, boss: { id: 'boss_4', name: 'Arconte do Inverno' }, areas: [{ id: 'a2_c', name: 'Basalto - Marcha 22', minLevel: 66, mob: 'Penitente de Ferro' }, { id: 'a3_c', name: 'Basalto - Cume 23', minLevel: 72, mob: 'Caçador da Geada' }, { id: 'a4_c', name: 'Basalto - Geleira 24', minLevel: 78, mob: 'Colosso de Geada' }, { id: 'a5_c', name: 'Basalto - Pórtico 25', minLevel: 84, mob: 'Vigia de Pedra Morta' }, { id: 'a1_n', name: 'Basalto - Claustro 26', minLevel: 90, mob: 'Lamento Congelado' }, { id: 'a2_n', name: 'Basalto - Abadia 27', minLevel: 96, mob: 'Excomungado de Aço' }] },
  { id: 'tomo_5', index: 5, title: 'A Última Blasfêmia', biome: 'O Trono das Cinzas', miniBoss: { id: 'mb_5', name: 'Confessor da Chama Negra' }, boss: { id: 'boss_5', name: 'O Flagelo Supremo' }, areas: [{ id: 'a3_n', name: 'Cinzas - Pátio 28', minLevel: 102, mob: 'Sabujo Infernal' }, { id: 'a4_n', name: 'Cinzas - Falange 29', minLevel: 108, mob: 'Sentinela da Blasfêmia' }, { id: 'a5_n', name: 'Cinzas - Fenda 30', minLevel: 115, mob: 'Arcano da Fissura' }, { id: 'r1', name: 'Cinzas - Cepo 31', minLevel: 122, mob: 'Verdugo da Coroa' }, { id: 'r2', name: 'Cinzas - Coro 32', minLevel: 130, mob: 'Sacerdotisa do Suplício' }, { id: 'r7', name: 'Cinzas - Trono 33', minLevel: 140, mob: 'Arauto do Trono de Cinza' }] }
];

const AREAS = TOMOS.flatMap((t) => t.areas.map((a) => ({ ...a, tomoId: t.id, tomoIndex: t.index, tomoTitle: t.title, biome: t.biome, miniBoss: t.miniBoss, boss: t.boss })));
const AREA_INDEX = Object.fromEntries(AREAS.map((a, i) => [a.id, i]));
const AREA_DROP_TABLES = Object.fromEntries(AREAS.map((area, idx) => {
  const tier = idx + 1;
  return [area.id, { mob: area.mob, recommendedCR: Math.round(80 + tier * 55), goldChance: Math.min(0.92, 0.55 + tier * 0.008), goldMin: 8 + tier * 5, goldMax: 18 + tier * 11, essenceChance: Math.min(0.65, 0.12 + tier * 0.012), essenceMin: 1, essenceMax: 1 + Math.floor(tier / 8), itemChance: Math.min(0.42, 0.10 + tier * 0.008), itemPool: [`Relíquia de ${area.mob}`, `Amuleto de ${area.biome}`, `Troféu (${area.mob})`, `Runa de ${area.id.toUpperCase()}`] }];
}));
AREA_DROP_TABLES.hesperia_city = { mob: CITY_HUB.mob, recommendedCR: 0, goldChance: 0, goldMin: 0, goldMax: 0, essenceChance: 0, essenceMin: 0, essenceMax: 0, itemChance: 0, itemPool: [] };

function rollDice(sides = 100) { return crypto.randomInt(1, sides + 1); }
function getTomeBossRequirement(tomeIndex) { return Math.max(1, Number(tomeIndex || 1)) * 5; }
function normalizeBossKills(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const t of TOMOS) out[String(t.index)] = Math.max(0, Number(src[String(t.index)] ?? src[t.index] ?? 0));
  return out;
}
function isTomeUnlockedForPlayer(tomeIndex, bossKillsByTome) {
  const idx = Number(tomeIndex || 1);
  if (idx <= 1) return true;
  return Number(bossKillsByTome[String(idx - 1)] || 0) >= getTomeBossRequirement(idx - 1);
}
function normalizeBonusStats(raw) {
  const b = raw && typeof raw === 'object' ? raw : {};
  return { strength: Math.max(0, Number(b.strength) || 0), dexterity: Math.max(0, Number(b.dexterity) || 0), intelligence: Math.max(0, Number(b.intelligence) || 0), vitality: Math.max(0, Number(b.vitality) || 0), goldFind: Math.max(0, Number(b.goldFind) || 0), magicFind: Math.max(0, Number(b.magicFind) || 0) };
}
function computeCombatRating(char) {
  const lv = Number(char.level) || 1;
  const baseBonus = normalizeBonusStats(char.bonus_stats);
  const gearBonus = getEquipmentBonusStats(char.appearance?.equipped_gear);
  const b = mergeBonusStats(baseBonus, gearBonus);
  const resonance = Number(char.resonance) || 0;
  const paragon = Number(char.paragon_points) || 0;
  const gear = Object.values(char.appearance?.equipped_gear || {}).filter(Boolean);
  const gearCr = gear.reduce((s, it) => {
    const upg = Number(it.upgradeLevel) || 0;
    const runeCr = (it.runes || []).reduce((rs, r) => rs + (Number(r.bonus?.crBonus) || 0), 0);
    return s + (Number(it.stats?.crBonus) || 0) + upg * 22 + runeCr;
  }, 0);
  return Math.round((lv * 22 + (b.strength + b.dexterity + b.intelligence + b.vitality) * 14 + paragon * 25 + gearCr) * (1 + resonance * 0.03));
}
function computeCrMultiplier(playerCR, recommendedCR) { return !recommendedCR || playerCR >= recommendedCR ? 1 : Math.max(0.25, Number((playerCR / recommendedCR).toFixed(3))); }
function rollRarity(diffKey, magicFindPct = 0) {
  const cfg = DIFFICULTY_QUALITY[diffKey] || DIFFICULTY_QUALITY.normal;
  const mfFactor = 1 + Math.min(2.5, magicFindPct / 100);
  const entries = RARITY_ORDER.map((r, idx) => [r, idx >= 2 ? (cfg.weights[r] || 0) * mfFactor : (cfg.weights[r] || 0)]).filter(([, w]) => w > 0);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let pick = Math.random() * total;
  for (const [rarity, weight] of entries) { pick -= weight; if (pick <= 0) return rarity; }
  return entries[entries.length - 1][0];
}
function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function computeItemSellValue(rarity, areaId, diffKey) {
  const base = RARITY_SELL_VALUES[rarity] || 15;
  const tier = (AREA_INDEX[areaId] ?? 0) + 1;
  const diff = DIFFICULTIES.find((d) => d.key === diffKey) || DIFFICULTIES[0];
  return Math.max(1, Math.round(base * (1 + (tier - 1) * 0.06) * diff.rewardMult));
}
function normalizeInventory(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item) => item && typeof item === 'object').map((item) => {
    const isHpPotion = item.kind === 'potion_hp' || item.potionType === 'hp';
    const isMpPotion = item.kind === 'potion_mp' || item.potionType === 'mp';
    const isRune = item.kind === 'rune' || /runa/i.test(String(item.name || ''));
    const kind = isHpPotion ? 'potion_hp' : isMpPotion ? 'potion_mp' : isRune ? 'rune' : (item.kind === 'equipment' ? 'equipment' : 'item');
    const rarity = RARITY_ORDER.includes(item.rarity) ? item.rarity : 'comum';
    const rIdx = RARITY_ORDER.indexOf(rarity);
    return {
      id: item.id || crypto.randomUUID(), kind, slot: item.slot || null, classAffinity: item.classAffinity || null,
      imageId: item.imageId || (isRune ? 'rune_drop' : 'item_drop'), potionType: isHpPotion ? 'hp' : isMpPotion ? 'mp' : null,
      healPct: Number(item.healPct) || 0, manaPct: Number(item.manaPct) || 0,
      stats: item.stats && typeof item.stats === 'object' ? item.stats : null,
      upgradeLevel: kind === 'equipment' ? Math.max(0, Math.min(12, Number(item.upgradeLevel) || 0)) : 0,
      runeBonus: isRune ? (item.runeBonus || { crBonus: (rIdx + 1) * 25, strength: rIdx >= 2 ? 2 : 1 }) : null,
      maxSockets: kind === 'equipment' ? (Number(item.maxSockets) || 2) : 0,
      runes: Array.isArray(item.runes) ? item.runes.slice(0, 3) : [],
      desc: item.desc || null, areaId: item.areaId || 'f1', mob: item.mob || 'Desconhecido', name: item.name || 'Item',
      rarity, difficulty: item.difficulty || 'normal',
      quantity: Number.isSafeInteger(Number(item.quantity)) && Number(item.quantity) > 0 ? Number(item.quantity) : 1,
      value: Number.isFinite(Number(item.value)) && Number(item.value) > 0 ? Number(item.value) : computeItemSellValue(rarity, item.areaId || 'f1', item.difficulty || 'normal'),
      obtainedAt: item.obtainedAt || null
    };
  });
}
function normalizeCharacter(row) {
  if (!row) return null;
  const bonusStats = normalizeBonusStats(row.bonus_stats);
  const resonance = Number(row.resonance) || 0;
  const paragonPoints = Number(row.paragon_points) || 0;
  const prestigeCount = Number(row.prestige_count) || 0;
  const inventory = normalizeInventory(row.inventory);
  const bossKillsByTome = normalizeBossKills(row.appearance?.boss_kills_by_tome);
  const equippedGear = row.appearance?.equipped_gear && typeof row.appearance.equipped_gear === 'object' ? row.appearance.equipped_gear : {};
  const gearStats = getEquipmentBonusStats(equippedGear);
  const effectiveBonusStats = mergeBonusStats(bonusStats, gearStats);
  return {
    ...row, inventory, equipped_gear: equippedGear,
    hp_potion_count: inventory.filter((i) => i.kind === 'potion_hp').reduce((n, i) => n + i.quantity, 0),
    mp_potion_count: inventory.filter((i) => i.kind === 'potion_mp').reduce((n, i) => n + i.quantity, 0),
    rune_count: inventory.filter((i) => i.kind === 'rune').reduce((n, i) => n + i.quantity, 0),
    boss_kills_by_tome: bossKillsByTome, bonus_stats: bonusStats, gear_stats: gearStats, effective_bonus_stats: effectiveBonusStats, resonance, paragon_points: paragonPoints, prestige_count: prestigeCount,
    combat_rating: computeCombatRating({ ...row, bonus_stats: bonusStats, resonance, paragon_points: paragonPoints }),
    gold_find_pct: Math.round(effectiveBonusStats.goldFind * 5 + resonance * 4),
    magic_find_pct: Math.round(effectiveBonusStats.magicFind * 5 + resonance * 3)
  };
}
function rollMobDrops(areaId, diffKey, seconds, opts = {}) {
  const table = AREA_DROP_TABLES[areaId] || AREA_DROP_TABLES.f1;
  const diff = DIFFICULTIES.find((d) => d.key === diffKey) || DIFFICULTIES[0];
  const qual = DIFFICULTY_QUALITY[diffKey] || DIFFICULTY_QUALITY.normal;
  const cappedSeconds = Math.min(86400, Math.max(10, seconds));
  const rolls = Math.max(1, Math.min(8640, Math.floor(cappedSeconds / 10)));
  const crMult = Number(opts.crMult) || 1;
  const gfMult = (1 + (Number(opts.goldFindPct) || 0) / 100) * crMult;
  let gold = 0, goldDrops = 0, essences = 0;
  const items = [];
  const nowIso = new Date().toISOString();
  for (let i = 0; i < rolls; i++) {
    if (Math.random() < Math.min(0.98, table.goldChance + qual.dropChanceBonus)) { gold += Math.round(randomInt(table.goldMin, table.goldMax) * qual.goldDropMult * gfMult); goldDrops += 1; }
    if (Math.random() < Math.min(0.90, table.essenceChance + qual.dropChanceBonus * 0.6)) { essences += Math.max(1, Math.round(randomInt(table.essenceMin, table.essenceMax) * (1 + (diff.rewardMult - 1) * 0.25))); }
    if (Math.random() < Math.min(0.75, table.itemChance + qual.dropChanceBonus * 0.5)) {
      const rarity = rollRarity(diffKey, opts.magicFindPct || 0);
      const name = table.itemPool[randomInt(0, table.itemPool.length - 1)];
      const isRune = /runa/i.test(name);
      const rIdx = RARITY_ORDER.indexOf(rarity);
      items.push({ id: crypto.randomUUID(), kind: isRune ? 'rune' : 'item', imageId: isRune ? 'rune_drop' : 'item_drop', runeBonus: isRune ? { crBonus: (rIdx + 1) * 25, strength: rIdx >= 2 ? 2 : 1 } : null, areaId, mob: table.mob, name, rarity, difficulty: diffKey, value: computeItemSellValue(rarity, areaId, diffKey), obtainedAt: nowIso });
    }
    if (table.itemPool.length && Math.random() < Math.min(0.35, 0.10 + qual.dropChanceBonus * 0.4)) {
      const mat = pickForgeMaterialDrop();
      items.push({ id: crypto.randomUUID(), kind: 'item', imageId: mat.imageId, areaId: 'hesperia_city', mob: table.mob, name: mat.name, rarity: mat.rarity, difficulty: 'normal', value: mat.value, obtainedAt: nowIso });
    }
  }
  return { rolls, gold, goldDrops, essences, items, cappedSeconds, crMult };
}
function buildItemSvg(imageId) {
  const safe = String(imageId || 'default').toLowerCase();
  const preset = ITEM_ART_META[safe];
  let shapeSvg = `<polygon points="32,8 54,24 46,56 18,56 10,24" fill="#94a3b8" stroke="#f8fafc" stroke-width="2"/>`;
  let fg = '#f0b429';
  let bg = '#1b2030';
  if (preset) {
    fg = preset.color;
    if (preset.shape === 'potion') shapeSvg = `<rect x="26" y="10" width="12" height="10" rx="2" fill="#cbd5e1"/><circle cx="32" cy="39" r="17" fill="${fg}" stroke="${preset.accent}" stroke-width="3"/><path d="M23,35 Q32,45 41,35" fill="none" stroke="${preset.accent}" stroke-width="2.5"/>`;
    else if (preset.shape === 'gem') shapeSvg = `<polygon points="32,10 52,26 32,56 12,26" fill="${fg}" stroke="${preset.accent}" stroke-width="2.5"/>`;
    else if (preset.shape === 'ring') shapeSvg = `<circle cx="32" cy="36" r="16" fill="none" stroke="${fg}" stroke-width="6"/><polygon points="32,10 39,20 25,20" fill="${preset.accent}"/>`;
    else if (preset.shape === 'flask') shapeSvg = `<path d="M25,12 H39 V22 L50,48 Q52,56 42,56 H22 Q12,56 14,48 L25,22 Z" fill="${fg}" stroke="${preset.accent}" stroke-width="2.5"/>`;
  } else if (safe.startsWith('rune_')) { fg = '#38bdf8'; shapeSvg = `<polygon points="32,8 52,32 32,56 12,32" fill="#0f172a" stroke="${fg}" stroke-width="3"/><path d="M26,22 H38 L28,42 H38" fill="none" stroke="#fef08a" stroke-width="3"/>`; }
  else if (safe.startsWith('wp_')) { fg = '#f97316'; shapeSvg = `<path d="M14,50 L48,14 L52,18 L18,54 Z" fill="#e2e8f0" stroke="${fg}" stroke-width="2.5"/><path d="M22,36 L34,48" stroke="#f0b429" stroke-width="4"/>`; }
  else if (safe.startsWith('eq_chest')) { fg = '#60a5fa'; shapeSvg = `<path d="M18,16 L26,16 L32,22 L38,16 L46,16 L54,26 L46,32 L46,54 L18,54 L18,32 L10,26 Z" fill="${fg}" stroke="#dbeafe" stroke-width="2"/>`; }
  else if (safe.startsWith('eq_helm')) { fg = '#94a3b8'; shapeSvg = `<path d="M16,42 V28 A16,16 0 0,1 48,28 V42 L38,42 L35,32 H29 L26,42 Z" fill="#cbd5e1" stroke="${fg}" stroke-width="2"/>`; }
  else if (safe.startsWith('jw_ring')) { fg = '#f0b429'; shapeSvg = `<circle cx="32" cy="36" r="15" fill="none" stroke="${fg}" stroke-width="6"/><polygon points="32,12 38,21 26,21" fill="#38bdf8"/>`; }
  else if (safe.startsWith('jw_amulet')) { fg = '#c084fc'; shapeSvg = `<path d="M20,14 Q32,24 44,14" fill="none" stroke="#f0b429" stroke-width="3"/><polygon points="32,24 46,38 32,56 18,38" fill="${fg}" stroke="#fae8ff" stroke-width="2"/>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="12" fill="${bg}" stroke="#334155" stroke-width="2"/>${shapeSvg}</svg>`;
}
function getRecipeMaterialPlan(recipe, inventory) {
  const pool = inventory.map((item) => ({ ...item })); const consumed = new Map(); const breakdown = []; let canCraft = true;
  for (const mat of recipe.materials || []) {
    if (mat.name) {
      const need = Number(mat.qty) || 1; let matched = 0;
      for (const item of pool) {
        if (item.kind !== 'item' || item.name !== mat.name || matched >= need) continue;
        const take = Math.min(item.quantity, need - matched);
        matched += take;
        item.quantity -= take;
        consumed.set(item.id, (consumed.get(item.id) || 0) + take);
      }
      const ok = matched >= need; if (!ok) canCraft = false;
      breakdown.push({ label: `${mat.name} (${matched}/${need})`, ok });
    }
    if (mat.essences) breakdown.push({ label: `${mat.essences} Essências`, ok: null, essences: mat.essences });
    if (mat.gold) breakdown.push({ label: `${mat.gold} Ouro`, ok: null, gold: mat.gold });
  }
  return { canCraft, consumedItems: [...consumed].map(([id, quantity]) => ({ id, quantity })), breakdown };
}

async function updateCharacter(char, patch) {
  return updateVersionedCharacter(supabaseAdmin, char, patch);
}

function sendCharacterUpdateError(res, error) {
  const status = error?.code === 'VERSION_MIGRATION_REQUIRED' ? 503
    : error?.code === 'CHARACTER_CONFLICT' ? 409
      : 500;
  return res.status(status).json({ error: error?.message || 'Falha ao salvar o personagem.' });
}

const requireAuth = asyncHandler(async (req, res, next) => {
  const token = (req.headers.authorization || '').startsWith('Bearer ') ? req.headers.authorization.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token ausente.' });
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  req.user = data.user; next();
});

app.get('/assets/items/:id.svg', (req, res) => {
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(buildItemSvg(req.params.id));
});

app.get('/api/config', (_req, res) => {
  res.json({
    gameTitle: GAME_TITLE, supabaseUrl: SUPABASE_URL, supabaseAnonKey: SUPABASE_ANON_KEY,
    classes: CLASSES, classCatalog: CLASS_CATALOG, tomos: TOMOS, areas: AREAS, difficulties: DIFFICULTIES,
    cityHub: CITY_HUB, marketCatalog: MARKET_CATALOG, innTiers: INN_TIERS, forgeRecipes: FORGE_RECIPES,
    upgradeRules: UPGRADE_RULES, runeSocketChance: RUNE_SOCKET_CHANCE,
    dropTables: AREA_DROP_TABLES, raritySellValues: RARITY_SELL_VALUES, prestigeMinLevel: PRESTIGE_MIN_LEVEL
  });
});

app.get('/api/forge/recipes', requireAuth, asyncHandler(async (req, res) => {
  const { data: char, error } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (error || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const inv = normalizeInventory(char.inventory);
  const recipes = FORGE_RECIPES.map((r) => ({ ...r, plan: getRecipeMaterialPlan(r, inv) }));
  res.json({ recipes, innTiers: INN_TIERS, upgradeRules: UPGRADE_RULES });
}));

app.post('/api/forge/craft', requireAuth, asyncHandler(async (req, res) => {
  const { recipeId } = req.body || {};
  const recipe = FORGE_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return res.status(400).json({ error: 'Receita inválida.' });
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const inv = normalizeInventory(char.inventory);
  const plan = getRecipeMaterialPlan(recipe, inv);
  if (!plan.canCraft) return res.status(400).json({ error: 'Materiais insuficientes na bolsa para esta receita.' });
  const essCost = (recipe.materials || []).reduce((s, m) => s + (m.essences || 0), 0);
  const goldCost = (recipe.materials || []).reduce((s, m) => s + (m.gold || 0), 0);
  if ((Number(char.essences) || 0) < essCost) return res.status(400).json({ error: `Essências insuficientes (requer ${essCost}).` });
  if ((Number(char.gold) || 0) < goldCost) return res.status(400).json({ error: `Ouro insuficiente (requer ${goldCost}).` });
  const consumedById = new Map(plan.consumedItems.map(({ id, quantity }) => [id, quantity]));
  const craftedItem = { id: crypto.randomUUID(), kind: 'equipment', slot: recipe.slot, classAffinity: recipe.classAffinity, imageId: recipe.imageId, areaId: 'hesperia_city', mob: 'Forja do Ferreiro', name: recipe.name, rarity: recipe.rarity, difficulty: char.difficulty || 'normal', stats: recipe.stats, upgradeLevel: 0, maxSockets: 2, runes: [], desc: recipe.desc, value: computeItemSellValue(recipe.rarity, 'f1', char.difficulty || 'normal') + goldCost, obtainedAt: new Date().toISOString() };
  const nextInventory = [...inv.flatMap((it) => {
    const remaining = it.quantity - (consumedById.get(it.id) || 0);
    return remaining > 0 ? [{ ...it, quantity: remaining }] : [];
  }), craftedItem];
  if (nextInventory.length > 250) return res.status(400).json({ error: 'A bolsa está cheia. Libere espaço antes de forjar.' });
  const { data, error } = await updateCharacter(char, { gold: (Number(char.gold) || 0) - goldCost, essences: (Number(char.essences) || 0) - essCost, inventory: nextInventory });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data), crafted: craftedItem });
}));

app.post('/api/forge/upgrade', requireAuth, asyncHandler(async (req, res) => {
  const { itemId, equippedSlot } = req.body || {};
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });

  const inv = normalizeInventory(char.inventory);
  const appObj = char.appearance && typeof char.appearance === 'object' ? char.appearance : {};
  const equipped = { ...(appObj.equipped_gear && typeof appObj.equipped_gear === 'object' ? appObj.equipped_gear : {}) };

  let target = null;
  let invIdx = -1;
  if (equippedSlot) {
    target = equipped[equippedSlot] || null;
  } else {
    invIdx = inv.findIndex((i) => i.id === itemId);
    if (invIdx >= 0) target = inv[invIdx];
  }
  if (!target || (target.kind !== 'equipment' && !target.slot)) return res.status(404).json({ error: 'Arma, equipamento ou joia não encontrado.' });

  const curLv = Number(target.upgradeLevel) || 0;
  if (curLv >= 12) return res.status(400).json({ error: 'Item já está no nível máximo (+12).' });

  const nextLv = curLv + 1;
  const rule = UPGRADE_RULES.find((r) => r.level === nextLv) || UPGRADE_RULES[UPGRADE_RULES.length - 1];
  const gold = Number(char.gold) || 0;
  const essences = Number(char.essences) || 0;
  if (gold < rule.gold) return res.status(400).json({ error: `Ouro insuficiente (requer ${rule.gold}).` });
  if (essences < rule.essences) return res.status(400).json({ error: `Essências insuficientes (requer ${rule.essences}).` });

  const roll = rollDice(100);
  const { updatedLevel, success, downgraded, downgradeRoll, outcome } = resolveUpgradeAttempt(curLv, rule, roll, () => rollDice(100));

  const nextItem = { ...target, upgradeLevel: updatedLevel };
  if (equippedSlot) equipped[equippedSlot] = nextItem;
  else inv[invIdx] = nextItem;

  const { data, error } = await updateCharacter(char, {
    gold: gold - rule.gold,
    essences: essences - rule.essences,
    inventory: inv,
    appearance: { ...appObj, equipped_gear: equipped }
  });
  if (error) return sendCharacterUpdateError(res, error);

  res.json({
    character: normalizeCharacter(data),
    upgrade: { itemName: nextItem.name, fromLv: curLv, toLv: updatedLevel, targetLv: nextLv, chancePct: rule.success, downgradeChancePct: rule.downgrade, roll, downgradeRoll, success, downgraded, outcome }
  });
}));

app.post('/api/inventory/socket-rune', requireAuth, asyncHandler(async (req, res) => {
  const { targetItemId, runeItemId } = req.body || {};
  if (!targetItemId || !runeItemId) return res.status(400).json({ error: 'Informe o equipamento e a runa.' });
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });

  const inventory = normalizeInventory(char.inventory);
  const targetIdx = inventory.findIndex((i) => i.id === targetItemId);
  const runeIdx = inventory.findIndex((i) => i.id === runeItemId);
  if (targetIdx < 0 || runeIdx < 0) return res.status(404).json({ error: 'Item ou runa não encontrado na bolsa.' });

  const target = inventory[targetIdx];
  const rune = inventory[runeIdx];
  if (target.kind !== 'equipment' && !target.slot) return res.status(400).json({ error: 'Runas só podem ser encaixadas em armas, equipamentos ou joias.' });
  if (rune.kind !== 'rune') return res.status(400).json({ error: 'O item selecionado não é uma runa.' });

  const currentRunes = Array.isArray(target.runes) ? target.runes : [];
  const maxSockets = Number(target.maxSockets) || 2;
  if (currentRunes.length >= maxSockets) return res.status(400).json({ error: `Limite de ${maxSockets} runa(s) atingido neste item.` });

  const chancePct = RUNE_SOCKET_CHANCE[rune.rarity] ?? 65;
  const roll = rollDice(100);
  const success = roll <= chancePct;

  if (rune.quantity > 1) inventory[runeIdx] = { ...rune, quantity: rune.quantity - 1 };
  else inventory.splice(runeIdx, 1);
  let socketedItem = target;
  if (success) {
    const rIdx = RARITY_ORDER.indexOf(rune.rarity);
    const runeBonus = rune.runeBonus || { crBonus: (rIdx + 1) * 25, strength: rIdx >= 2 ? 2 : 1 };
    const finalTargetIdx = inventory.findIndex((i) => i.id === targetItemId);
    socketedItem = { ...target, maxSockets, runes: [...currentRunes, { id: rune.id, name: rune.name, rarity: rune.rarity, bonus: runeBonus }] };
    if (finalTargetIdx >= 0) inventory[finalTargetIdx] = socketedItem;
  }

  const { data, error } = await updateCharacter(char, { inventory });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data), socketed: socketedItem, rollResult: { runeName: rune.name, targetName: target.name, chancePct, roll, success } });
}));

app.post('/api/inn/rest', requireAuth, asyncHandler(async (req, res) => {
  const { tierId } = req.body || {};
  const tier = INN_TIERS.find((t) => t.id === tierId);
  if (!tier) return res.status(400).json({ error: 'Plano de hospedagem inválido.' });
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const curGold = Number(char.gold) || 0;
  const norm = normalizeCharacter(char);
  const { maxHp, maxMp } = getHeroMaxVitals(norm);
  const prevState = char.appearance?.combat_state || {};
  const rest = resolveInnRest(prevState, tier, maxHp, maxMp);
  if (!rest.hasBenefit) {
    return res.status(400).json({ error: `Nenhum benefício ao descansar em ${tier.name}: HP, MP, nocaute e barreira já atendem ou superam este plano.` });
  }
  if (curGold < tier.costGold) return res.status(400).json({ error: `Ouro insuficiente para ${tier.name} (${tier.costGold} ouro).` });
  const nextAppearance = {
    ...(char.appearance && typeof char.appearance === 'object' ? char.appearance : {}),
    combat_state: rest.combatState
  };
  const { data, error } = await updateCharacter(char, { gold: curGold - tier.costGold, current_area: 'hesperia_city', is_farming: false, last_claim_at: null, appearance: nextAppearance });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({
    character: normalizeCharacter(data),
    tier,
    combatState: rest.combatState,
    gained: { hp: rest.hpGain, mp: rest.mpGain, barrier: rest.barrierGain, clearedKnockout: rest.clearedKnockout }
  });
}));

app.post('/api/market/buy', requireAuth, asyncHandler(async (req, res) => {
  const { itemId } = req.body || {};
  const quantity = parseQuantity(req.body?.quantity, 5000);
  if (!quantity) return res.status(400).json({ error: 'Quantidade inválida (use um número inteiro entre 1 e 5.000).' });
  const entry = MARKET_CATALOG.find((m) => m.id === itemId);
  if (!entry) return res.status(400).json({ error: 'Item do mercado inválido.' });
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const gold = Number(char.gold) || 0;
  const totalPrice = entry.price * quantity;
  if (gold < totalPrice) return res.status(400).json({ error: `Ouro insuficiente. Requer ${totalPrice} ouro.` });
  const bonus = normalizeBonusStats(char.bonus_stats);
  const inventory = normalizeInventory(char.inventory);
  let nextInventory = inventory;
  if (!entry.essences) {
    const boughtItem = { id: crypto.randomUUID(), kind: entry.kind, imageId: entry.imageId || entry.id, potionType: entry.potionType || null, healPct: entry.healPct || 0, manaPct: entry.manaPct || 0, areaId: 'hesperia_city', mob: 'Mercado do Ferreiro', name: entry.name, rarity: entry.rarity, difficulty: 'normal', value: Math.max(10, Math.round(entry.price * 0.5)), obtainedAt: new Date().toISOString() };
    nextInventory = addToStack(inventory, boughtItem, quantity);
    if (nextInventory.length > 250) return res.status(400).json({ error: 'A bolsa está cheia. Libere espaço antes de comprar.' });
  }
  const updatePayload = { gold: gold - totalPrice, essences: (Number(char.essences) || 0) + (entry.essences || 0) * quantity, bonus_stats: bonus, inventory: nextInventory };
  const { data, error } = await updateCharacter(char, updatePayload);
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data), purchased: entry, quantity, totalPrice });
}));

app.post('/api/codes/redeem', requireAuth, asyncHandler(async (req, res) => {
  const code = String(req.body?.code || '').trim().toLowerCase();
  const rewards = {
    testemoedas: { gold: 1000000, message: 'Você recebeu 1.000.000 de ouro.' },
    potvida: { hpPotions: 5000, message: 'Você recebeu 5.000 Poções de Vida Suprema.' },
    hpsuprema: { hpPotions: 5000, message: 'Você recebeu 5.000 Poções de Vida Suprema.' },
    potmana: { mpPotions: 5000, message: 'Você recebeu 5.000 Poções de Mana Suprema.' },
    mpsuprema: { mpPotions: 5000, message: 'Você recebeu 5.000 Poções de Mana Suprema.' },
    testepotions: { hpPotions: 5000, mpPotions: 5000, message: 'Você recebeu 5.000 Poções de Vida e 5.000 de Mana.' },
    testeforja: { forgeMaterials: 500, essences: 500, message: 'Você recebeu materiais de forja e 500 essências.' }
  };
  const reward = rewards[code];
  if (!reward) return res.status(400).json({ error: 'Código inválido.' });

  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  let inventory = normalizeInventory(char.inventory);
  if (reward.hpPotions) {
    inventory = addToStack(inventory, { id: crypto.randomUUID(), kind: 'potion_hp', potionType: 'hp', imageId: 'm_hp_100', healPct: 1, manaPct: 0, areaId: 'hesperia_city', mob: 'Resgate de Código', difficulty: 'normal', name: 'Poção de Vida Suprema (100% HP)', rarity: 'lendario', value: 50 }, reward.hpPotions);
  }
  if (reward.mpPotions) {
    inventory = addToStack(inventory, { id: crypto.randomUUID(), kind: 'potion_mp', potionType: 'mp', imageId: 'm_mp_100', healPct: 0, manaPct: 1, areaId: 'hesperia_city', mob: 'Resgate de Código', difficulty: 'normal', name: 'Poção de Mana Suprema (100% MP)', rarity: 'lendario', value: 50 }, reward.mpPotions);
  }
  if (reward.forgeMaterials) {
    const materials = new Map();
    for (const recipe of FORGE_RECIPES) {
      for (const material of recipe.materials || []) {
        if (material.name) materials.set(material.name, material);
      }
    }
    for (const name of materials.keys()) {
      inventory = addToStack(inventory, { id: crypto.randomUUID(), kind: 'item', imageId: 'item_drop', areaId: 'hesperia_city', mob: 'Resgate de Código', difficulty: 'normal', name, rarity: 'raro', value: 25 }, reward.forgeMaterials);
    }
  }
  if (inventory.length > 250) return res.status(400).json({ error: 'A bolsa está cheia. Libere espaço antes de resgatar o código.' });
  const { data, error } = await updateCharacter(char, {
    gold: (Number(char.gold) || 0) + (reward.gold || 0),
    essences: (Number(char.essences) || 0) + (reward.essences || 0),
    inventory
  });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data), message: reward.message });
}));

app.post('/api/potions/consume', requireAuth, asyncHandler(async (req, res) => {
  const { type, itemId } = req.body || {};
  if (type !== 'hp' && type !== 'mp') return res.status(400).json({ error: 'Tipo de poção inválido.' });
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const inventory = normalizeInventory(char.inventory);
  const consumed = takePotion(inventory, type, itemId);
  if (!consumed) return res.status(400).json({ error: `Poção de ${type === 'hp' ? 'Vida (HP)' : 'Mana (MP)'} não encontrada na bolsa.` });
  const { data, error } = await updateCharacter(char, { inventory: consumed.inventory });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data), potion: consumed.potion });
}));

app.post('/api/equipment/toggle', requireAuth, asyncHandler(async (req, res) => {
  const { itemId, unequipSlot } = req.body || {};
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const inv = normalizeInventory(char.inventory);
  const appObj = char.appearance && typeof char.appearance === 'object' ? char.appearance : {};
  const equipped = { ...(appObj.equipped_gear && typeof appObj.equipped_gear === 'object' ? appObj.equipped_gear : {}) };
  if (unequipSlot) {
    const existing = equipped[unequipSlot];
    if (!existing) return res.status(400).json({ error: 'Slot já está vazio.' });
    if (inv.length >= 250) return res.status(400).json({ error: 'A bolsa está cheia. Libere espaço antes de desequipar.' });
    delete equipped[unequipSlot];
    const nextInv = [...inv, existing];
    const { data, error } = await updateCharacter(char, { inventory: nextInv, appearance: { ...appObj, equipped_gear: equipped } });
    if (error) return sendCharacterUpdateError(res, error);
    return res.json({ character: normalizeCharacter(data) });
  }
  const idx = inv.findIndex((i) => i.id === itemId);
  if (idx < 0) return res.status(404).json({ error: 'Item não encontrado na bolsa.' });
  const item = inv[idx];
  if (item.kind !== 'equipment' && !item.slot) return res.status(400).json({ error: 'Apenas armas, equipamentos ou joias podem ser equipados.' });
  const slot = item.slot || 'mainHand';
  const prev = equipped[slot] || null;
  equipped[slot] = item; inv.splice(idx, 1); if (prev) inv.push(prev);
  const { data, error } = await updateCharacter(char, { inventory: inv, appearance: { ...appObj, equipped_gear: equipped } });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data) });
}));

app.get('/api/character', requireAuth, asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data) });
}));
app.get('/api/inventory', requireAuth, asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const inventory = normalizeInventory(data.inventory);
  res.json({ inventory, totalValue: inventory.reduce((s, i) => s + i.value * i.quantity, 0), gold: Number(data.gold) || 0 });
}));
app.post('/api/inventory/sell', requireAuth, asyncHandler(async (req, res) => {
  const { itemIds } = req.body || {};
  if (!Array.isArray(itemIds) || !itemIds.length) return res.status(400).json({ error: 'Selecione ao menos um item para vender.' });
  const selectedSet = new Set(itemIds.map(String));
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const currentInventory = normalizeInventory(char.inventory);
  const soldItems = currentInventory.filter((i) => selectedSet.has(i.id));
  if (!soldItems.length) return res.status(404).json({ error: 'Nenhum item encontrado na bolsa.' });
  const remainingInventory = currentInventory.filter((i) => !selectedSet.has(i.id));
  const goldEarned = soldItems.reduce((s, i) => s + i.value * i.quantity, 0);
  const soldCount = soldItems.reduce((s, i) => s + i.quantity, 0);
  const { data, error } = await updateCharacter(char, { gold: (Number(char.gold) || 0) + goldEarned, inventory: remainingInventory });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data), soldCount, soldIds: soldItems.map((i) => i.id), goldEarned });
}));
app.post('/api/stats/upgrade', requireAuth, asyncHandler(async (req, res) => {
  const { stat, useParagon } = req.body || {};
  const validStats = ['strength', 'dexterity', 'intelligence', 'vitality', 'goldFind', 'magicFind'];
  if (!validStats.includes(stat)) return res.status(400).json({ error: 'Atributo inválido.' });
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const bonus = normalizeBonusStats(char.bonus_stats);
  let paragon = Number(char.paragon_points) || 0, gold = Number(char.gold) || 0;
  if (useParagon) { if (paragon <= 0) return res.status(400).json({ error: 'Sem pontos de Excelência (Paragon).' }); paragon -= 1; bonus[stat] += 1; }
  else { const cost = 150 + bonus[stat] * 75; if (gold < cost) return res.status(400).json({ error: `Ouro insuficiente. Requer ${cost} ouro.` }); gold -= cost; bonus[stat] += 1; }
  const { data, error } = await updateCharacter(char, { gold, paragon_points: paragon, bonus_stats: bonus });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data) });
}));
app.post('/api/prestige', requireAuth, asyncHandler(async (req, res) => {
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  if (!canPrestige(char.level)) {
    return res.status(400).json({ error: `Prestígio requer nível ${PRESTIGE_MIN_LEVEL} ou superior (nível atual: ${Number(char.level) || 1}).` });
  }
  const gainedParagon = getPrestigeGainedParagon(char.level);
  const { data, error } = await updateCharacter(char, { level: 1, xp: 0, current_area: 'hesperia_city', difficulty: 'normal', is_farming: false, last_claim_at: null, paragon_points: (Number(char.paragon_points) || 0) + gainedParagon, resonance: (Number(char.resonance) || 0) + 1, prestige_count: (Number(char.prestige_count) || 0) + 1 });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data), gainedParagon, gainedResonance: 1 });
}));
app.post('/api/character/create', requireAuth, asyncHandler(async (req, res) => {
  const { className, name, gender, appearance } = req.body || {};
  if (!CLASSES.includes(className)) return res.status(400).json({ error: 'Classe inválida.' });
  const { data: existing } = await supabaseAdmin.from('characters').select('id').eq('id', req.user.id).maybeSingle();
  if (existing) return res.status(409).json({ error: 'Você já possui um personagem.' });
  const basePayload = { id: req.user.id, email: req.user.email || null, class_name: className, level: 1, xp: 0, gold: 500, essences: 0, current_area: 'hesperia_city', difficulty: 'normal', cleared_difficulties: [], is_farming: false, last_claim_at: null };
  const fullPayload = { ...basePayload, name: String(name || '').trim().slice(0, 20) || null, gender: gender === 'Feminino' ? 'Feminino' : 'Masculino', appearance: { ...(appearance && typeof appearance === 'object' ? appearance : {}), boss_kills_by_tome: {}, equipped_gear: {} }, inventory: [], paragon_points: 0, resonance: 0, prestige_count: 0, bonus_stats: normalizeBonusStats({}) };
  const { data, error } = await supabaseAdmin.from('characters').insert(fullPayload).select('*').single();
  if (error?.code === '23505') return res.status(409).json({ error: 'Você já possui um personagem.' });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data) });
}));
app.post('/api/area/select', requireAuth, asyncHandler(async (req, res) => {
  const { areaId, difficulty } = req.body || {};
  const area = areaId === 'hesperia_city' ? CITY_HUB : AREAS.find((a) => a.id === areaId);
  const diff = difficulty == null ? DIFFICULTIES[0] : DIFFICULTIES.find((d) => d.key === difficulty);
  if (!area || !diff) return res.status(400).json({ error: 'Área ou dificuldade inválida.' });
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  if (!area.isHub) {
    const killsByTome = normalizeBossKills(char.appearance?.boss_kills_by_tome);
    if (!isTomeUnlockedForPlayer(area.tomoIndex, killsByTome)) return res.status(403).json({ error: `Tomo ${area.tomoIndex} bloqueado.` });
  }
  const isHub = area.id === 'hesperia_city';
  const { data, error } = await updateCharacter(char, { current_area: area.id, difficulty: diff.key, ...(isHub ? { is_farming: false, last_claim_at: null } : {}) });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data) });
}));
app.post('/api/farm/start', requireAuth, asyncHandler(async (req, res) => {
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  if (char.appearance?.combat_state?.knockoutLocked) return res.status(400).json({ error: 'Você está nocauteado. Recupere HP na estalagem antes de caçar.' });
  const nextArea = char.current_area === 'hesperia_city' ? 'f1' : char.current_area;
  const area = AREAS.find((a) => a.id === nextArea);
  if (!area) return res.status(400).json({ error: 'Área de caça inválida.' });
  const killsByTome = normalizeBossKills(char.appearance?.boss_kills_by_tome);
  if (!isTomeUnlockedForPlayer(area.tomoIndex, killsByTome)) return res.status(403).json({ error: `Tomo ${area.tomoIndex} bloqueado.` });
  const { data, error } = await updateCharacter(char, { current_area: nextArea, is_farming: true, last_claim_at: new Date().toISOString() });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data) });
}));
app.post('/api/farm/claim', requireAuth, asyncHandler(async (req, res) => {
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  if (!char.is_farming || !char.last_claim_at) return res.status(400).json({ error: 'Você não está caçando no momento.' });
  const now = new Date();
  const elapsedSeconds = Math.max(0, Math.floor((now.getTime() - new Date(char.last_claim_at).getTime()) / 1000));
  if (elapsedSeconds < 10) return res.status(400).json({ error: 'Aguarde pelo menos 10 segundos.' });
  const area = AREAS.find((a) => a.id === char.current_area) || AREAS[0];
  const diff = DIFFICULTIES.find((d) => d.key === char.difficulty) || DIFFICULTIES[0];
  const normChar = normalizeCharacter(char);
  const recommendedCR = Math.round((AREA_DROP_TABLES[area.id]?.recommendedCR || 100) * diff.crMult);
  const crMult = computeCrMultiplier(normChar.combat_rating, recommendedCR);
  const dropResult = rollMobDrops(area.id, diff.key, elapsedSeconds, { crMult, goldFindPct: normChar.gold_find_pct, magicFindPct: normChar.magic_find_pct });
  const xpGained = Math.max(1, Math.floor((dropResult.cappedSeconds / 10) * (10 + area.minLevel * 2) * diff.rewardMult * crMult));
  let newLevel = char.level, newXp = char.xp + xpGained;
  while (newXp >= newLevel * 100) { newXp -= newLevel * 100; newLevel += 1; }
  const invResult = appendInventoryWithLimit(normChar.inventory, dropResult.items, addToStack, 250);
  const baseUpdate = { level: newLevel, xp: newXp, gold: Number(char.gold) + dropResult.gold, essences: Number(char.essences) + dropResult.essences, last_claim_at: now.toISOString() };
  const { data, error } = await updateCharacter(char, { ...baseUpdate, inventory: invResult.inventory });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data), rewards: { seconds: dropResult.cappedSeconds, rolls: dropResult.rolls, mob: area.mob, tomo: area.tomoTitle, biome: area.biome, difficulty: diff.key, crMult, recommendedCR, gold: dropResult.gold, goldDrops: dropResult.goldDrops, xp: xpGained, essences: dropResult.essences, items: invResult.added, droppedItems: invResult.dropped } });
}));
app.post('/api/tomo/encounter', requireAuth, asyncHandler(async (req, res) => {
  const { stage } = req.body || {};
  if (stage !== 'mini_boss' && stage !== 'boss') return res.status(400).json({ error: 'Estágio inválido.' });
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  if (char.appearance?.combat_state?.knockoutLocked) return res.status(400).json({ error: 'Você está nocauteado. Recupere HP na estalagem antes de desafiar chefes.' });
  const area = AREAS.find((a) => a.id === char.current_area);
  if (!area) return res.status(400).json({ error: 'Saia da cidade para enfrentar chefes de Tomo.' });
  const killsByTome = normalizeBossKills(char.appearance?.boss_kills_by_tome);
  if (!isTomeUnlockedForPlayer(area.tomoIndex, killsByTome)) return res.status(403).json({ error: `Tomo ${area.tomoIndex} bloqueado.` });
  const nowMs = Date.now();
  const lastEncounterMs = Number(char.appearance?.last_encounter_at) || 0;
  if (lastEncounterMs && nowMs - lastEncounterMs < 5000) return res.status(429).json({ error: 'Aguarde alguns segundos antes de desafiar outro chefe.' });
  const diff = DIFFICULTIES.find((d) => d.key === char.difficulty) || DIFFICULTIES[0];
  const normChar = normalizeCharacter(char);
  const target = stage === 'mini_boss' ? area.miniBoss : area.boss;
  const recommendedCR = Math.round((AREA_DROP_TABLES[area.id]?.recommendedCR || 100) * diff.crMult * (stage === 'boss' ? 1.4 : 1.15));
  const crMult = computeCrMultiplier(normChar.combat_rating, recommendedCR);
  const dropResult = rollMobDrops(area.id, diff.key, stage === 'boss' ? 180 : 90, { crMult, goldFindPct: normChar.gold_find_pct, magicFindPct: normChar.magic_find_pct });
  const rarity = stage === 'boss' ? 'lendario' : 'epico';
  const trophyItem = { id: crypto.randomUUID(), kind: 'item', imageId: 'm_relic_gold', areaId: area.id, mob: target.name, name: `Relíquia de ${target.name}`, rarity, difficulty: diff.key, value: computeItemSellValue(rarity, area.id, diff.key), obtainedAt: new Date().toISOString() };
  const xpGained = Math.max(25, Math.round((stage === 'boss' ? 180 : 90) * diff.rewardMult * crMult));
  let newLevel = char.level, newXp = char.xp + xpGained;
  while (newXp >= newLevel * 100) { newXp -= newLevel * 100; newLevel += 1; }
  const nextBossKills = normalizeBossKills(char.appearance?.boss_kills_by_tome);
  if (stage === 'boss') { const key = String(area.tomoIndex || 1); nextBossKills[key] = Number(nextBossKills[key] || 0) + 1; }
  const nextAppearance = { ...(char.appearance && typeof char.appearance === 'object' ? char.appearance : {}), boss_kills_by_tome: nextBossKills, last_encounter_at: nowMs };
  const invResult = appendInventoryWithLimit(normChar.inventory, [...dropResult.items, trophyItem], addToStack, 250);
  const baseUpdate = { level: newLevel, xp: newXp, gold: Number(char.gold) + dropResult.gold + (stage === 'boss' ? 250 : 100), essences: Number(char.essences) + dropResult.essences + (stage === 'boss' ? 8 : 3), appearance: nextAppearance };
  const { data, error } = await updateCharacter(char, { ...baseUpdate, inventory: invResult.inventory });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data), encounter: { stage, enemy: target.name, tomo: area.tomoTitle, biome: area.biome, crMult, recommendedCR }, rewards: { gold: dropResult.gold + (stage === 'boss' ? 250 : 100), xp: xpGained, essences: dropResult.essences + (stage === 'boss' ? 8 : 3), items: invResult.added, droppedItems: invResult.dropped } });
}));
app.post('/api/farm/stop', requireAuth, asyncHandler(async (req, res) => {
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const { data, error } = await updateCharacter(char, { is_farming: false, last_claim_at: null });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data) });
}));
app.post('/api/character/combat-state', requireAuth, asyncHandler(async (req, res) => {
  const { heroHp, heroMp, barrier, knockoutLocked } = req.body || {};
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const norm = normalizeCharacter(char);
  const { maxHp, maxMp } = getHeroMaxVitals(norm);
  const prevState = char.appearance?.combat_state || {};
  const nextCombatState = resolveCombatStateUpdate(prevState, { heroHp, heroMp, barrier, knockoutLocked }, maxHp, maxMp);
  const nextAppearance = { ...(char.appearance && typeof char.appearance === 'object' ? char.appearance : {}), combat_state: nextCombatState };
  const { data, error } = await updateCharacter(char, { appearance: nextAppearance });
  if (error) return sendCharacterUpdateError(res, error);
  res.json({ character: normalizeCharacter(data) });
}));

app.use((err, _req, res, _next) => {
  console.error('Erro não tratado na API:', err);
  const status = Number.isInteger(err?.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
  res.status(status).json({ error: status >= 500 ? 'Erro interno do servidor.' : (err?.message || 'Erro na requisição.') });
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log(`${GAME_TITLE} rodando na porta ${PORT}`));
