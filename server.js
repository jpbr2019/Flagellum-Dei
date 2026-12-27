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
    mainWeapons: ['Katars'], offhand: ['Escudos', '2ª Garra'],
    skills: ['Incisão do Ocaso', 'Armadilha de Pólvora Negra', 'Salto entre Sombras', 'Peçonha Silenciosa'],
    desc: 'Infiltradores silenciosos especialistas em eliminar alvos de alto valor antes mesmo de serem notados.',
    lore: 'Criados em monastérios ocultos nas montanhas, servem como a lâmina invisível que mantém o equilíbrio entre reinos corruptos.'
  },
  {
    id: 'blood_raider', base: 'Saqueador de Sangue', m: 'Saqueador de sangue', f: 'Saqueadora de sangue',
    mainWeapons: ['Espadas', 'Machados', 'Maças', 'Haste', 'Poderosas'], offhand: ['Empunhadura Dupla', 'Elmos', 'Cintos'],
    skills: ['Êxtase Rubro', 'Fratura de Rocha', 'Turbilhão Sangrento', 'Urro das Estepes'],
    desc: 'Combatentes implacáveis que transformam a própria dor e a fúria do combate em força física descomunal.',
    lore: 'Sobreviventes das estepes devastadas pela guerra, carregam cicatrizes rituais que despertam o frenesi ancestral em batalha.'
  },
  {
    id: 'tracker', base: 'Rastreador', m: 'Rastreador', f: 'Rastreadora',
    mainWeapons: ['Bestas de Mão', 'Arcos', 'Bestas'], offhand: ['Aljavas', 'Capas'],
    skills: ['Disparo de Engrenagem', 'Mandíbula de Ferro', 'Cortina de Cinzas', 'Salva de Agulhas'],
    desc: 'Caçadores implacáveis que usam dispositivos mecânicos, armadilhas e disparos velozes para abater monstros.',
    lore: 'Após terem suas vilas reduzidas a cinzas por criaturas sombrias, dedicaram a vida a caçar cada abominação até a extinção.'
  },
  {
    id: 'noctivago', base: 'Noctívago', m: 'Noctívago', f: 'Noctívaga',
    mainWeapons: ['Lanças', 'Armas de Haste (Alabardas/Glaives)'], offhand: ['Relíquias de Sangue', 'Auxiliares'],
    skills: ['Perfuração Carmim', 'Sudário de Névoa', 'Colheita de Pulso', 'Voo de Morcegos'],
    desc: 'Guerreiros amaldiçoados que dominam a magia hemática para perfurar inimigos e regenerar a própria vitalidade.',
    lore: 'Antigos nobres infectados por uma praga vampírica que usam sua própria maldição como arma contra as trevas.'
  },
  {
    id: 'inquisitor', base: 'Inquisidor', m: 'Inquisidor', f: 'Inquisitora',
    mainWeapons: ['Manguais (1M/2M)', 'Espadas', 'Machados', 'Maças'], offhand: ['Escudos'],
    skills: ['Martelo do Dogma', 'Cegueira da Catedral', 'Carga da Ordem', 'Decreto de Ferro'],
    desc: 'Fanáticos blindados que marcham na linha de frente punindo hereges com aço pesado e luz implacável.',
    lore: 'Enviados pelos tribunais da Catedral de Ferro, percorrem terras sem lei executando sentenças em nome da ordem absoluta.'
  },
  {
    id: 'grove_warden', base: 'Guardião da Mata', m: 'Guardião da mata', f: 'Guardiã da mata',
    mainWeapons: ['Cajados', 'Maças', 'Machados', 'Armas de Haste'], offhand: ['Totens', 'Peles'],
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
    mainWeapons: ['Espadas', 'Machados', 'Maças', 'Arcos'], offhand: ['Escudos', 'Armaduras Pesadas'],
    skills: ['Talho de Brasa Viva', 'Escudo de Fuligem', 'Avanço Vulcânico', 'Chuva de Fagulhas'],
    desc: 'Veteranos versáteis treinados no domínio de qualquer arma e na resistência sob armaduras forjadas no fogo.',
    lore: 'Únicos sobreviventes de uma legião dizimada em um cerco vulcânico, carregam armas temperadas nas cinzas de seus irmãos.'
  },
  {
    id: 'shadow_hunter', base: 'Caçadora das Sombras', m: 'Caçador das sombras', f: 'Caçadora das sombras',
    mainWeapons: ['Adagas', 'Espadas', 'Arcos', 'Bestas'], offhand: ['Aljavas', 'Armaduras Médias'],
    skills: ['Estocada nas Costas', 'Flecha da Penumbra', 'Finta Veloz', 'Emboscada de Beco'],
    desc: 'Mercenários ágeis que combinam esgrima rápida com tiros precisos, explorando cada brecha na guarda inimiga.',
    lore: 'Criados nas vielas escuras das grandes metrópoles, vendem suas lâminas e flechas para quem pagar o preço justo.'
  },
  {
    id: 'basalt_pilgrim', base: 'Peregrino de Basalto', m: 'Peregrino de basalto', f: 'Peregrina de basalto',
    mainWeapons: ['Armas de Punho', 'Bastões Pesados', 'Maças', 'Espadas'], offhand: ['Pedras Espirituais'],
    skills: ['Impacto de Magma', 'Palma de Obsidiana', 'Tremor de Pedra', 'Serenidade de Basalto'],
    desc: 'Mestres das artes marciais que canalizam energia espiritual através de golpes rápidos e corpo inabalável.',
    lore: 'Monges nômades que meditam nos picos vulcânicos de basalto para forjar o corpo tão duro quanto a rocha e leve como o vento.'
  },
  {
    id: 'totem_warden', base: 'Guardião do Totem', m: 'Guardião totêmico', f: 'Guardiã totêmica',
    mainWeapons: ['Glaives', 'Bastões', 'Armas de Haste'], offhand: ['Apenas armas de 2 mãos'],
    skills: ['Guardião Jaguar (Assistente)', 'Casco da Tartaruga (Buff)', 'Grito da Águia (Debuff)', 'Elo dos Espíritos'],
    desc: 'Guerreiros místicos que invocam espíritos animais ao seu lado como assistentes espirituais para fortalecer aliados e enfraquecer inimigos.',
    lore: 'Herdeiros de uma civilização perdida nas selvas profundas, mantêm vivo o pacto ancestral onde espíritos guias lutam ao lado dos mortais sem jamais possuí-los.'
  },
  {
    id: 'ossuary', base: 'Ossário', m: 'Ossário', f: 'Ossária',
    mainWeapons: ['Foices (1M/2M)', 'Varinhas', 'Adagas', 'Espadas'], offhand: ['Filactérios', 'Focos', 'Escudos'],
    skills: ['Convocar Falange Óssea', 'Lança de Marfim', 'Detonação de Restos', 'Cárcere de Costelas'],
    desc: 'Manipuladores da morte que comandam legiões de esqueletos e moldam ossos e cadáveres como armas.',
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
    mainWeapons: ['Lâminas curvas', 'Adagas gêmeas'], offhand: ['2ª lâmina na mão secundária'],
    skills: ['Corte de Alta Tensão', 'Bailado das Lâminas', 'Ciclone Elétrico', 'Centelha Veloz'],
    desc: 'Duelistas velozes que fundem acrobacias marciais com cortes eletrificados em alta velocidade.',
    lore: 'Navegadores das tempestades eternas que aprenderam a capturar o relâmpago em suas lâminas gêmeas para cortar os céus.'
  },
  {
    id: 'vodouist', base: 'Voduísta', m: 'Houngan', f: 'Mambo',
    mainWeapons: ['Facas Cerimoniais', 'Zarabatanas', 'Cajados'], offhand: ['Mojos', 'Máscaras Vodu'],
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

const CITY_HUB = {
  id: 'hesperia_city',
  name: CITY_NAME,
  minLevel: 1,
  mob: `Guarda de ${CITY_NAME}`,
  isHub: true,
  facilities: [
    { id: 'blacksmith_market', name: 'Mercado do Ferreiro', freeAccess: true, requirement: null, description: 'Compra e venda livre de poções de HP/MP, sucatas, gemas e materiais.' },
    { id: 'inn', name: `Estalagem de ${CITY_NAME}`, freeAccess: true, requirement: null, description: 'Descanso livre, relógio de recuperação e bônus de vitalidade.' },
    { id: 'market', name: 'Mercado Geral', freeAccess: true, requirement: null, description: 'Troca livre de relíquias, poções raras e cotações.' },
    { id: 'blacksmith', name: 'Forja do Ferreiro', freeAccess: true, requirement: null, description: 'Temperar, engastar e reciclar equipamentos sem restrição.' },
    { id: 'reliquary', name: 'Relicário Profano', freeAccess: true, requirement: null, description: 'Aprimoramento livre de Taxa de Combate (CR).' },
    { id: 'altar', name: 'Altar de Prestígio', freeAccess: true, requirement: null, description: 'Ressonância e Excelência (Paragon) sem bloqueio.' }
  ]
};

const MARKET_CATALOG = [
  { id: 'm_hp_30', name: 'Poção de Vida (30% HP)', kind: 'potion_hp', potionType: 'hp', rarity: 'comum', price: 25, healPct: 0.30, manaPct: 0 },
  { id: 'm_hp_50', name: 'Poção de Vida (50% HP)', kind: 'potion_hp', potionType: 'hp', rarity: 'magico', price: 50, healPct: 0.50, manaPct: 0 },
  { id: 'm_hp_100', name: 'Poção de Vida Suprema (100% HP)', kind: 'potion_hp', potionType: 'hp', rarity: 'raro', price: 110, healPct: 1.00, manaPct: 0 },
  { id: 'm_mp_30', name: 'Poção de Mana (30% MP)', kind: 'potion_mp', potionType: 'mp', rarity: 'comum', price: 25, healPct: 0, manaPct: 0.30 },
  { id: 'm_mp_50', name: 'Poção de Mana (50% MP)', kind: 'potion_mp', potionType: 'mp', rarity: 'magico', price: 50, healPct: 0, manaPct: 0.50 },
  { id: 'm_mp_100', name: 'Poção de Mana Suprema (100% MP)', kind: 'potion_mp', potionType: 'mp', rarity: 'raro', price: 110, healPct: 0, manaPct: 1.00 },
  { id: 'm_gem_ruby', name: 'Rubi Bruto (Força/CR)', kind: 'item', rarity: 'magico', price: 120, stat: 'strength', amount: 1 },
  { id: 'm_gem_emerald', name: 'Esmeralda Lapidada (Destreza)', kind: 'item', rarity: 'raro', price: 320, stat: 'dexterity', amount: 1 },
  { id: 'm_gem_topaz', name: 'Topázio Solar (Magic Find)', kind: 'item', rarity: 'epico', price: 650, stat: 'magicFind', amount: 1 },
  { id: 'm_relic_gold', name: 'Selo Dourado (Gold Find)', kind: 'item', rarity: 'lendario', price: 1200, stat: 'goldFind', amount: 1 },
  { id: 'm_essence_pack', name: 'Frasco de Essências (+15)', kind: 'item', rarity: 'ancestral', price: 900, essences: 15 }
];

const TOMOS = [
  { id: 'tomo_1', index: 1, title: 'O Despertar da Cinza', biome: 'Terras de Bruma', miniBoss: { id: 'mb_1', name: 'O Coveiro da Vigília' }, boss: { id: 'boss_1', name: 'O Carnífice da Bruma' },
    areas: [
      { id: 'f1', name: 'Bruma - Estrada 01', minLevel: 1, mob: 'Supurante Profanado' }, { id: 'f2', name: 'Bruma - Vala 02', minLevel: 3, mob: 'Exumados' },
      { id: 'f3', name: 'Bruma - Patíbulo 03', minLevel: 5, mob: 'Profanados' }, { id: 'f4', name: 'Bruma - Ossário 04', minLevel: 7, mob: 'Amálgama de Ossos' },
      { id: 'f5', name: 'Bruma - Muralha 05', minLevel: 9, mob: 'Arqueiro Cadavérico' }, { id: 'f6', name: 'Bruma - Matadouro 06', minLevel: 11, mob: 'Arauto do Terror' },
      { id: 'f7', name: 'Bruma - Capela 07', minLevel: 13, mob: 'Fanático Profano' }
    ]
  },
  { id: 'tomo_2', index: 2, title: 'O Sol que Sangra', biome: 'Dunas do Sol Morto', miniBoss: { id: 'mb_2', name: 'Sumo-Sacerdote das Dunas' }, boss: { id: 'boss_2', name: 'Faraó da Cinza Ardente' },
    areas: [
      { id: 'f8', name: 'Dunas - Cripta 08', minLevel: 15, mob: 'Enfaixado de Cinza' }, { id: 'f9', name: 'Dunas - Escaravelho 09', minLevel: 17, mob: 'Escaravelho de Brasa' },
      { id: 'f10', name: 'Dunas - Colmeia 10', minLevel: 19, mob: 'Enxame de Ferrão Rubro' }, { id: 'f11', name: 'Dunas - Toca 11', minLevel: 21, mob: 'Víbora das Dunas' },
      { id: 'f12', name: 'Dunas - Rota 12', minLevel: 23, mob: 'Flagelante Ressequido' }, { id: 'f13', name: 'Dunas - Oásis 13', minLevel: 25, mob: 'Fera de Areia e Osso' },
      { id: 'f14', name: 'Dunas - Altar 14', minLevel: 28, mob: 'Oficiante Carmesim' }
    ]
  },
  { id: 'tomo_3', index: 3, title: 'A Peste das Águas', biome: 'Brejo dos Corvos', miniBoss: { id: 'mb_3', name: 'Draga do Brejo' }, boss: { id: 'boss_3', name: 'Rei do Lodo Negro' },
    areas: [
      { id: 'f15', name: 'Brejo - Mangue 15', minLevel: 31, mob: 'Açoitado do Mangue' }, { id: 'f16', name: 'Brejo - Caldeirão 16', minLevel: 34, mob: 'Feiticeiro da Ferrugem' },
      { id: 'f17', name: 'Brejo - Galhos 17', minLevel: 36, mob: 'Saltador da Peste' }, { id: 'f18', name: 'Brejo - Nuvem 18', minLevel: 42, mob: 'Nuvem de Podridão' },
      { id: 'f19', name: 'Brejo - Canal 19', minLevel: 48, mob: 'Ventre de Lodo' }, { id: 'f20', name: 'Brejo - Poço 20', minLevel: 54, mob: 'Inchado do Brejo' },
      { id: 'a1_c', name: 'Brejo - Santuário 21', minLevel: 60, mob: 'Prelado da Água Negra' }
    ]
  },
  { id: 'tomo_4', index: 4, title: 'O Frio da Heresia', biome: 'Picos de Basalto', miniBoss: { id: 'mb_4', name: 'Sentinela do Zero Absoluto' }, boss: { id: 'boss_4', name: 'Arconte do Inverno' },
    areas: [
      { id: 'a2_c', name: 'Basalto - Marcha 22', minLevel: 66, mob: 'Penitente de Ferro' }, { id: 'a3_c', name: 'Basalto - Cume 23', minLevel: 72, mob: 'Caçador da Geada' },
      { id: 'a4_c', name: 'Basalto - Geleira 24', minLevel: 78, mob: 'Colosso de Geada' }, { id: 'a5_c', name: 'Basalto - Pórtico 25', minLevel: 84, mob: 'Vigia de Pedra Morta' },
      { id: 'a1_n', name: 'Basalto - Claustro 26', minLevel: 90, mob: 'Lamento Congelado' }, { id: 'a2_n', name: 'Basalto - Abadia 27', minLevel: 96, mob: 'Excomungado de Aço' }
    ]
  },
  { id: 'tomo_5', index: 5, title: 'A Última Blasfêmia', biome: 'O Trono das Cinzas', miniBoss: { id: 'mb_5', name: 'Confessor da Chama Negra' }, boss: { id: 'boss_5', name: 'O Flagelo Supremo' },
    areas: [
      { id: 'a3_n', name: 'Cinzas - Pátio 28', minLevel: 102, mob: 'Sabujo Infernal' }, { id: 'a4_n', name: 'Cinzas - Falange 29', minLevel: 108, mob: 'Sentinela da Blasfêmia' },
      { id: 'a5_n', name: 'Cinzas - Fenda 30', minLevel: 115, mob: 'Arcano da Fissura' }, { id: 'r1', name: 'Cinzas - Cepo 31', minLevel: 122, mob: 'Verdugo da Coroa' },
      { id: 'r2', name: 'Cinzas - Coro 32', minLevel: 130, mob: 'Sacerdotisa do Suplício' }, { id: 'r7', name: 'Cinzas - Trono 33', minLevel: 140, mob: 'Arauto do Trono de Cinza' }
    ]
  }
];

const AREAS = TOMOS.flatMap((t) => t.areas.map((a) => ({ ...a, tomoId: t.id, tomoIndex: t.index, tomoTitle: t.title, biome: t.biome, miniBoss: t.miniBoss, boss: t.boss })));
const AREA_INDEX = Object.fromEntries(AREAS.map((a, i) => [a.id, i]));
const AREA_DROP_TABLES = Object.fromEntries(AREAS.map((area, idx) => {
  const tier = idx + 1;
  return [area.id, {
    mob: area.mob, recommendedCR: Math.round(80 + tier * 55),
    goldChance: Math.min(0.92, 0.55 + tier * 0.008), goldMin: 8 + tier * 5, goldMax: 18 + tier * 11,
    essenceChance: Math.min(0.65, 0.12 + tier * 0.012), essenceMin: 1, essenceMax: 1 + Math.floor(tier / 8),
    itemChance: Math.min(0.42, 0.10 + tier * 0.008),
    itemPool: [`Relíquia de ${area.mob}`, `Amuleto de ${area.biome}`, `Troféu (${area.mob})`, `Runa de ${area.id.toUpperCase()}`]
  }];
}));
AREA_DROP_TABLES.hesperia_city = { mob: CITY_HUB.mob, recommendedCR: 0, goldChance: 0, goldMin: 0, goldMax: 0, essenceChance: 0, essenceMin: 0, essenceMax: 0, itemChance: 0, itemPool: [] };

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
  const prevKills = Number(bossKillsByTome[String(idx - 1)] || 0);
  return prevKills >= getTomeBossRequirement(idx - 1);
}

function normalizeBonusStats(raw) {
  const b = raw && typeof raw === 'object' ? raw : {};
  return { strength: Math.max(0, Number(b.strength) || 0), dexterity: Math.max(0, Number(b.dexterity) || 0), intelligence: Math.max(0, Number(b.intelligence) || 0), vitality: Math.max(0, Number(b.vitality) || 0), goldFind: Math.max(0, Number(b.goldFind) || 0), magicFind: Math.max(0, Number(b.magicFind) || 0) };
}
function computeCombatRating(char) {
  const lv = Number(char.level) || 1;
  const b = normalizeBonusStats(char.bonus_stats);
  const resonance = Number(char.resonance) || 0;
  const paragon = Number(char.paragon_points) || 0;
  return Math.round((lv * 22 + (b.strength + b.dexterity + b.intelligence + b.vitality) * 14 + paragon * 25) * (1 + resonance * 0.03));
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
    return {
      id: item.id || crypto.randomUUID(),
      kind: isHpPotion ? 'potion_hp' : isMpPotion ? 'potion_mp' : 'item',
      potionType: isHpPotion ? 'hp' : isMpPotion ? 'mp' : null,
      healPct: Number(item.healPct) || 0,
      manaPct: Number(item.manaPct) || 0,
      areaId: item.areaId || 'f1',
      mob: item.mob || 'Desconhecido',
      name: item.name || 'Item',
      rarity: RARITY_ORDER.includes(item.rarity) ? item.rarity : 'comum',
      difficulty: item.difficulty || 'normal',
      value: Number.isFinite(Number(item.value)) && Number(item.value) > 0 ? Number(item.value) : computeItemSellValue(item.rarity || 'comum', item.areaId || 'f1', item.difficulty || 'normal'),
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
  return {
    ...row,
    inventory,
    hp_potion_count: inventory.filter((i) => i.kind === 'potion_hp').length,
    mp_potion_count: inventory.filter((i) => i.kind === 'potion_mp').length,
    boss_kills_by_tome: bossKillsByTome,
    bonus_stats: bonusStats,
    resonance,
    paragon_points: paragonPoints,
    prestige_count: prestigeCount,
    combat_rating: computeCombatRating({ ...row, bonus_stats: bonusStats, resonance, paragon_points: paragonPoints }),
    gold_find_pct: Math.round(bonusStats.goldFind * 5 + resonance * 4),
    magic_find_pct: Math.round(bonusStats.magicFind * 5 + resonance * 3)
  };
}
function isMissingOptionalColumnError(error) {
  const msg = String(error?.message || '').toLowerCase();
  return (msg.includes('column') || msg.includes('schema cache')) && (msg.includes('inventory') || msg.includes('name') || msg.includes('gender') || msg.includes('appearance') || msg.includes('paragon_points') || msg.includes('resonance') || msg.includes('prestige_count') || msg.includes('bonus_stats'));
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
      items.push({ id: crypto.randomUUID(), kind: 'item', areaId, mob: table.mob, name: table.itemPool[randomInt(0, table.itemPool.length - 1)], rarity, difficulty: diffKey, value: computeItemSellValue(rarity, areaId, diffKey), obtainedAt: nowIso });
    }
  }
  return { rolls, gold, goldDrops, essences, items, cappedSeconds, crMult };
}
async function requireAuth(req, res, next) {
  const token = (req.headers.authorization || '').startsWith('Bearer ') ? req.headers.authorization.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token ausente.' });
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  req.user = data.user;
  next();
}

app.get('/api/config', (_req, res) => {
  res.json({
    gameTitle: GAME_TITLE, supabaseUrl: SUPABASE_URL, supabaseAnonKey: SUPABASE_ANON_KEY,
    classes: CLASSES, classCatalog: CLASS_CATALOG, tomos: TOMOS, areas: AREAS, difficulties: DIFFICULTIES,
    cityHub: CITY_HUB, marketCatalog: MARKET_CATALOG, dropTables: AREA_DROP_TABLES, raritySellValues: RARITY_SELL_VALUES
  });
});

app.get('/api/tomos', (_req, res) => res.json({ gameTitle: GAME_TITLE, tomos: TOMOS }));
app.get('/api/city/hesperia', requireAuth, (_req, res) => res.json({ city: CITY_HUB, catalog: MARKET_CATALOG }));

app.post('/api/market/buy', requireAuth, async (req, res) => {
  const { itemId } = req.body || {};
  const entry = MARKET_CATALOG.find((m) => m.id === itemId);
  if (!entry) return res.status(400).json({ error: 'Item do mercado inválido.' });
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const gold = Number(char.gold) || 0;
  if (gold < entry.price) return res.status(400).json({ error: `Ouro insuficiente. Requer ${entry.price} ouro.` });
  const bonus = normalizeBonusStats(char.bonus_stats);
  if (entry.stat) bonus[entry.stat] = (Number(bonus[entry.stat]) || 0) + (entry.amount || 1);
  const nextInventory = [...normalizeInventory(char.inventory), {
    id: crypto.randomUUID(), kind: entry.kind, potionType: entry.potionType || null, healPct: entry.healPct || 0, manaPct: entry.manaPct || 0,
    areaId: 'hesperia_city', mob: 'Mercado do Ferreiro', name: entry.name, rarity: entry.rarity, difficulty: 'normal',
    value: Math.max(10, Math.round(entry.price * 0.5)), obtainedAt: new Date().toISOString()
  }].slice(-250);
  const updatePayload = { gold: gold - entry.price, essences: (Number(char.essences) || 0) + (entry.essences || 0), bonus_stats: bonus, inventory: nextInventory };
  let { data, error } = await supabaseAdmin.from('characters').update(updatePayload).eq('id', char.id).select('*').single();
  if (error && isMissingOptionalColumnError(error)) ({ data, error } = await supabaseAdmin.from('characters').update({ gold: gold - entry.price, essences: (Number(char.essences) || 0) + (entry.essences || 0) }).eq('id', char.id).select('*').single());
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data), purchased: entry });
});

app.post('/api/potions/consume', requireAuth, async (req, res) => {
  const { type } = req.body || {};
  if (type !== 'hp' && type !== 'mp') return res.status(400).json({ error: 'Tipo de poção inválido. Use "hp" ou "mp".' });
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const targetKind = type === 'hp' ? 'potion_hp' : 'potion_mp';
  const inventory = normalizeInventory(char.inventory);
  const candidates = inventory.map((item, idx) => ({ item, idx })).filter(({ item }) => item.kind === targetKind).sort((a, b) => (a.item.healPct + a.item.manaPct) - (b.item.healPct + b.item.manaPct));
  if (!candidates.length) return res.status(400).json({ error: `Sem poções de ${type === 'hp' ? 'Vida (HP)' : 'Mana (MP)'} na bolsa.` });
  const [usedPotion] = inventory.splice(candidates[0].idx, 1);
  const { data, error } = await supabaseAdmin.from('characters').update({ inventory }).eq('id', char.id).select('*').single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data), potion: usedPotion });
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
  res.json({ inventory, totalValue: inventory.reduce((s, i) => s + i.value, 0), gold: Number(data.gold) || 0 });
});

app.post('/api/inventory/sell', requireAuth, async (req, res) => {
  const { itemIds } = req.body || {};
  if (!Array.isArray(itemIds) || !itemIds.length) return res.status(400).json({ error: 'Selecione ao menos um item para vender.' });
  const selectedSet = new Set(itemIds.map(String));
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const currentInventory = normalizeInventory(char.inventory);
  const soldItems = currentInventory.filter((i) => selectedSet.has(i.id));
  if (!soldItems.length) return res.status(404).json({ error: 'Nenhum item encontrado na bolsa.' });
  const remainingInventory = currentInventory.filter((i) => !selectedSet.has(i.id));
  const goldEarned = soldItems.reduce((s, i) => s + i.value, 0);
  const { data, error } = await supabaseAdmin.from('characters').update({ gold: (Number(char.gold) || 0) + goldEarned, inventory: remainingInventory }).eq('id', char.id).select('*').single();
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
  let paragon = Number(char.paragon_points) || 0, gold = Number(char.gold) || 0;
  if (useParagon) { if (paragon <= 0) return res.status(400).json({ error: 'Sem pontos de Excelência (Paragon).' }); paragon -= 1; bonus[stat] += 1; }
  else { const cost = 150 + bonus[stat] * 75; if (gold < cost) return res.status(400).json({ error: `Ouro insuficiente. Requer ${cost} ouro.` }); gold -= cost; bonus[stat] += 1; }
  const { data, error } = await supabaseAdmin.from('characters').update({ gold, paragon_points: paragon, bonus_stats: bonus }).eq('id', char.id).select('*').single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data) });
});

app.post('/api/prestige', requireAuth, async (req, res) => {
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const gainedParagon = Math.max(2, Math.floor((Number(char.level) || 1) / 2));
  const { data, error } = await supabaseAdmin.from('characters').update({
    level: 1, xp: 0, current_area: 'hesperia_city', difficulty: 'normal', is_farming: false, last_claim_at: null,
    paragon_points: (Number(char.paragon_points) || 0) + gainedParagon, resonance: (Number(char.resonance) || 0) + 1, prestige_count: (Number(char.prestige_count) || 0) + 1
  }).eq('id', char.id).select('*').single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data), gainedParagon, gainedResonance: 1 });
});

app.post('/api/character/create', requireAuth, async (req, res) => {
  const { className, name, gender, appearance } = req.body || {};
  if (!CLASSES.includes(className)) return res.status(400).json({ error: 'Classe inválida.' });
  const { data: existing } = await supabaseAdmin.from('characters').select('id').eq('id', req.user.id).maybeSingle();
  if (existing) return res.status(409).json({ error: 'Você já possui um personagem.' });
  const basePayload = { id: req.user.id, email: req.user.email || null, class_name: className, level: 1, xp: 0, gold: 500, essences: 0, current_area: 'hesperia_city', difficulty: 'normal', cleared_difficulties: [], is_farming: false, last_claim_at: null };
  const fullPayload = { ...basePayload, name: String(name || '').trim().slice(0, 20) || null, gender: gender === 'Feminino' ? 'Feminino' : 'Masculino', appearance: { ...(appearance && typeof appearance === 'object' ? appearance : {}), boss_kills_by_tome: {} }, inventory: [], paragon_points: 0, resonance: 0, prestige_count: 0, bonus_stats: normalizeBonusStats({}) };
  let { data, error } = await supabaseAdmin.from('characters').insert(fullPayload).select('*').single();
  if (error && isMissingOptionalColumnError(error)) ({ data, error } = await supabaseAdmin.from('characters').insert(basePayload).select('*').single());
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data) });
});

app.post('/api/area/select', requireAuth, async (req, res) => {
  const { areaId, difficulty } = req.body || {};
  const area = areaId === 'hesperia_city' ? CITY_HUB : AREAS.find((a) => a.id === areaId);
  const diff = DIFFICULTIES.find((d) => d.key === difficulty) || DIFFICULTIES[0];
  if (!area || !diff) return res.status(400).json({ error: 'Área ou dificuldade inválida.' });
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });

  if (!area.isHub) {
    const killsByTome = normalizeBossKills(char.appearance?.boss_kills_by_tome);
    if (!isTomeUnlockedForPlayer(area.tomoIndex, killsByTome)) {
      const reqKills = getTomeBossRequirement(area.tomoIndex - 1);
      return res.status(403).json({ error: `Tomo ${area.tomoIndex} bloqueado. Derrote o Boss do Tomo ${area.tomoIndex - 1} ${reqKills}x.` });
    }
  }

  const isHub = area.id === 'hesperia_city';
  const { data, error } = await supabaseAdmin.from('characters').update({ current_area: area.id, difficulty: diff.key, ...(isHub ? { is_farming: false, last_claim_at: null } : {}) }).eq('id', char.id).select('*').single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data) });
});

app.post('/api/farm/start', requireAuth, async (req, res) => {
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const nextArea = char.current_area === 'hesperia_city' ? 'f1' : char.current_area;
  const { data, error } = await supabaseAdmin.from('characters').update({ current_area: nextArea, is_farming: true, last_claim_at: new Date().toISOString() }).eq('id', char.id).select('*').single();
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
  const dropResult = rollMobDrops(area.id, diff.key, elapsedSeconds, { crMult, goldFindPct: normChar.gold_find_pct, magicFindPct: normChar.magic_find_pct });
  const xpGained = Math.max(1, Math.floor((dropResult.cappedSeconds / 10) * (10 + area.minLevel * 2) * diff.rewardMult * crMult));
  let newLevel = char.level, newXp = char.xp + xpGained;
  while (newXp >= newLevel * 100) { newXp -= newLevel * 100; newLevel += 1; }
  const nextInventory = [...normChar.inventory, ...dropResult.items].slice(-250);
  const baseUpdate = { level: newLevel, xp: newXp, gold: Number(char.gold) + dropResult.gold, essences: Number(char.essences) + dropResult.essences, last_claim_at: now.toISOString() };
  let { data, error } = await supabaseAdmin.from('characters').update({ ...baseUpdate, inventory: nextInventory }).eq('id', char.id).select('*').single();
  if (error && isMissingOptionalColumnError(error)) ({ data, error } = await supabaseAdmin.from('characters').update(baseUpdate).eq('id', char.id).select('*').single());
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data), rewards: { seconds: dropResult.cappedSeconds, rolls: dropResult.rolls, mob: area.mob, tomo: area.tomoTitle, biome: area.biome, difficulty: diff.key, crMult, recommendedCR, gold: dropResult.gold, goldDrops: dropResult.goldDrops, xp: xpGained, essences: dropResult.essences, items: dropResult.items } });
});

app.post('/api/tomo/encounter', requireAuth, async (req, res) => {
  const { stage } = req.body || {};
  if (stage !== 'mini_boss' && stage !== 'boss') return res.status(400).json({ error: 'Estágio inválido. Use "mini_boss" ou "boss".' });
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const area = AREAS.find((a) => a.id === char.current_area) || AREAS[0];
  const diff = DIFFICULTIES.find((d) => d.key === char.difficulty) || DIFFICULTIES[0];
  const normChar = normalizeCharacter(char);
  const target = stage === 'mini_boss' ? area.miniBoss : area.boss;
  const recommendedCR = Math.round((AREA_DROP_TABLES[area.id]?.recommendedCR || 100) * diff.crMult * (stage === 'boss' ? 1.4 : 1.15));
  const crMult = computeCrMultiplier(normChar.combat_rating, recommendedCR);
  const dropResult = rollMobDrops(area.id, diff.key, stage === 'boss' ? 180 : 90, { crMult, goldFindPct: normChar.gold_find_pct, magicFindPct: normChar.magic_find_pct });
  const rarity = stage === 'boss' ? 'lendario' : 'epico';
  const trophyItem = { id: crypto.randomUUID(), kind: 'item', areaId: area.id, mob: target.name, name: `Relíquia de ${target.name}`, rarity, difficulty: diff.key, value: computeItemSellValue(rarity, area.id, diff.key), obtainedAt: new Date().toISOString() };
  const xpGained = Math.max(25, Math.round((stage === 'boss' ? 180 : 90) * diff.rewardMult * crMult));
  let newLevel = char.level, newXp = char.xp + xpGained;
  while (newXp >= newLevel * 100) { newXp -= newLevel * 100; newLevel += 1; }

  const nextBossKills = normalizeBossKills(char.appearance?.boss_kills_by_tome);
  if (stage === 'boss') {
    const key = String(area.tomoIndex || 1);
    nextBossKills[key] = Number(nextBossKills[key] || 0) + 1;
  }
  const nextAppearance = { ...(char.appearance && typeof char.appearance === 'object' ? char.appearance : {}), boss_kills_by_tome: nextBossKills };
  const nextInventory = [...normChar.inventory, ...dropResult.items, trophyItem].slice(-250);
  const baseUpdate = { level: newLevel, xp: newXp, gold: Number(char.gold) + dropResult.gold + (stage === 'boss' ? 250 : 100), essences: Number(char.essences) + dropResult.essences + (stage === 'boss' ? 8 : 3), appearance: nextAppearance };
  let { data, error } = await supabaseAdmin.from('characters').update({ ...baseUpdate, inventory: nextInventory }).eq('id', char.id).select('*').single();
  if (error && isMissingOptionalColumnError(error)) ({ data, error } = await supabaseAdmin.from('characters').update({ level: newLevel, xp: newXp, gold: baseUpdate.gold, essences: baseUpdate.essences }).eq('id', char.id).select('*').single());
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data), encounter: { stage, enemy: target.name, tomo: area.tomoTitle, biome: area.biome, crMult, recommendedCR }, rewards: { gold: dropResult.gold + (stage === 'boss' ? 250 : 100), xp: xpGained, essences: dropResult.essences + (stage === 'boss' ? 8 : 3), items: [...dropResult.items, trophyItem] } });
});

app.post('/api/farm/stop', requireAuth, async (req, res) => {
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });
  const { data, error } = await supabaseAdmin.from('characters').update({ is_farming: false, last_claim_at: null }).eq('id', char.id).select('*').single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data) });
});

app.post('/api/character/combat-state', requireAuth, async (req, res) => {
  const { heroHp, heroMp, knockoutLocked } = req.body || {};
  const { data: char, error: fetchErr } = await supabaseAdmin.from('characters').select('*').eq('id', req.user.id).single();
  if (fetchErr || !char) return res.status(404).json({ error: 'Personagem não encontrado.' });

  const nextAppearance = {
    ...(char.appearance && typeof char.appearance === 'object' ? char.appearance : {}),
    combat_state: {
      heroHp: Math.max(0, Number(heroHp) || 0),
      heroMp: Math.max(0, Number(heroMp) || 0),
      knockoutLocked: Boolean(knockoutLocked),
      updatedAt: Date.now()
    }
  };

  let { data, error } = await supabaseAdmin.from('characters').update({ appearance: nextAppearance }).eq('id', char.id).select('*').single();
  if (error && isMissingOptionalColumnError(error)) return res.json({ character: normalizeCharacter(char) });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ character: normalizeCharacter(data) });
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log(`${GAME_TITLE} rodando na porta ${PORT}`));
