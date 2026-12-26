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
