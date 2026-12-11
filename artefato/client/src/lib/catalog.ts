// Catálogo de blocos estruturais — dados da folha de catálogo enviada
// pelo Augusto (fabricante): classes, linhas 19/14/9, bloco pilar,
// outros modelos (bloco J e pré-moldados) e as regras de amarração.
//
// Convenção de medidas: espessura × altura × comprimento (cm).
// A "linha" é a espessura do bloco: linha 19 = 19 cm, linha 14 = 14 cm,
// linha 9 = 9 cm. A altura padrão das peças é 19 cm (fiada de 20 cm
// com junta de 1 cm). Os comprimentos do catálogo são 39, 34, 29, 19,
// 54 e 44 cm, combinados por família (39 = módulo 40 cm; 29 = módulo
// 30 cm).

export type BlockLine = "19" | "14" | "9";

export interface CatalogPiece {
  nome: string;
  dims: string; // espessura × altura × comprimento (cm)
  uso: string;
}

export interface CatalogLine {
  line: BlockLine;
  titulo: string;
  descricao: string;
  pieces: CatalogPiece[];
}

export const BLOCK_CLASSES: {
  nome: string;
  fbk: string;
  detalhe: string;
}[] = [
  {
    nome: "Classe A e B",
    fbk: "fbk de 4,0 a 18 MPa",
    detalhe:
      "Bloco estrutural das linhas 19, 14 e 9, para paredes estruturais de edifícios e casas. A resistência (fbk) é definida no projeto estrutural.",
  },
  {
    nome: "Classe C",
    fbk: "fbk ≥ 3,0 MPa",
    detalhe:
      "Bloco estrutural classe C, nas peças 19 × 19 × 39 cm e 14 × 19 × 39 cm, para construções de menor porte conforme o projeto.",
  },
];

function linePieces(t: number): CatalogPiece[] {
  const d = (len: number) => `${t} × 19 × ${len}`;
  return [
    {
      nome: "Bloco inteiro — família 39",
      dims: d(39),
      uso: "Peça principal da família 39 (módulo de 40 cm).",
    },
    {
      nome: "Meio bloco — família 39",
      dims: d(19),
      uso: "Fecha o módulo e desencontra as juntas verticais entre fiadas.",
    },
    {
      nome: "Bloco inteiro — família 29",
      dims: d(29),
      uso: "Peça principal da família 29 (módulo de 30 cm) e peça da amarração em T na 1ª fiada e nas fiadas ímpares — no encontro em T ela entra na vertical, ao longo da parede perpendicular (nesta parede aparece só a testa).",
    },
    {
      nome: "Meio bloco — família 29",
      dims: d(14),
      uso: "Fecha o módulo da família 29 e desencontra as juntas.",
    },
    {
      nome: "Bloco especial de amarração",
      dims: d(34),
      uso: "Cantos em L (em todas as fiadas, alternando a orientação a cada fiada: numa fiada ao longo de uma parede — horizontal — e na seguinte ao longo da parede perpendicular — vertical), início e fim de toda parede nas extremidades livres (em todas as fiadas) e encontros em T da família 39 na 1ª fiada e nas fiadas ímpares — no T ele fica SEMPRE NA VERTICAL, ao longo da parede perpendicular, aparecendo nesta parede só pela testa (a espessura da parede) —, sempre com graute nos cantos e encontros.",
    },
    {
      nome: "Bloco de amarração T — família 39",
      dims: d(54),
      uso: "Encontro em T da família 39, na 2ª fiada e nas fiadas pares — a fiada seguinte à do bloco de 34 cm —, na horizontal ao longo da parede, CENTRALIZADO sobre a testa do bloco de 34 cm (que fica na vertical), com graute.",
    },
    {
      nome: "Bloco de amarração T — família 29",
      dims: d(44),
      uso: "Encontro em T da família 29, na 2ª fiada e nas fiadas pares — a fiada seguinte à do bloco de 29 cm —, na horizontal ao longo da parede, CENTRALIZADO sobre a testa do bloco de 29 cm (que fica na vertical), com graute.",
    },
    {
      nome: "Canaleta U — família 39",
      dims: d(39),
      uso: "Vergas, contravergas, canaleta corrida na 5ª e na 11ª fiada e cinta do topo.",
    },
    {
      nome: "Canaleta U — família 29",
      dims: d(29),
      uso: "Vergas, contravergas, canaleta corrida na 5ª e na 11ª fiada e cinta do topo, na família 29.",
    },
  ];
}

export const CATALOG_LINES: CatalogLine[] = [
  {
    line: "19",
    titulo: "Linha 19 — espessura 19 cm",
    descricao:
      "Paredes estruturais de maior espessura. Peças de 19 cm de espessura, 19 cm de altura e comprimentos 39, 34, 29, 19, 54 e 44 cm.",
    pieces: linePieces(19),
  },
  {
    line: "14",
    titulo: "Linha 14 — espessura 14 cm",
    descricao:
      "A linha das amarrações do catálogo: T da família 29 com 14 × 29 e 14 × 44, T da família 39 com 14 × 34 e 14 × 54, e L com o especial 14 × 34 em todas as fiadas.",
    pieces: linePieces(14),
  },
  {
    line: "9",
    titulo: "Linha 9 — espessura 9 cm",
    descricao:
      "Paredes estruturais e de vedação estrutural de menor espessura, com comprimentos 39, 19 e 34 cm no catálogo e as demais peças da família.",
    pieces: linePieces(9),
  },
];

export const PILAR_PIECES: CatalogPiece[] = [
  {
    nome: "Bloco pilar 19 × 19",
    dims: "19 × 19 × 19",
    uso: "Modelo de bloco pilar escolhido no formulário da parede: pilar de 19 cm ao longo da parede. Entra nos pontos colocados manualmente e nos pontos do espaçamento (um pilar a cada X m, para muros), um por fiada em cada ponto, com graute.",
  },
  {
    nome: "Bloco pilar 19 × 29",
    dims: "19 × 19 × 29",
    uso: "Modelo de bloco pilar escolhido no formulário da parede: pilar de 29 cm ao longo da parede. Entra nos pontos colocados manualmente e nos pontos do espaçamento (um pilar a cada X m, para muros), um por fiada em cada ponto, com graute.",
  },
  {
    nome: "Bloco pilar 19 × 39",
    dims: "19 × 19 × 39",
    uso: "Modelo de bloco pilar escolhido no formulário da parede: pilar de 39 cm ao longo da parede. Entra nos pontos colocados manualmente e nos pontos do espaçamento (um pilar a cada X m, para muros), um por fiada em cada ponto, com graute.",
  },
];

export const OTHER_MODELS: CatalogPiece[] = [
  {
    nome: "Bloco J",
    dims: "altura maior que a fiada (ex.: 19/29 × 19 × 39)",
    uso: "Peça em J para apoio de laje e fechamento lateral de vigas e cintas, sem fôrma de madeira.",
  },
  {
    nome: "Peças pré-moldadas",
    dims: "sob medida do projeto",
    uso: "Vergas, contravergas, peitoris e soleiras pré-moldadas que complementam a modulação.",
  },
];

export interface TieRule {
  titulo: string;
  fiadas: string;
  detalhe: string;
}

export const TIE_RULES: TieRule[] = [
  {
    titulo: "Amarração em T — família 29 (módulo 15 cm)",
    fiadas: "Bloco 14 × 29 na 1ª fiada (e nas ímpares), sempre na vertical, e 14 × 44 na 2ª fiada (e nas pares)",
    detalhe:
      "Nos encontros em T da família 29, a 1ª fiada usa o bloco de 29 cm SEMPRE NA VERTICAL — orientado ao longo da parede perpendicular, aparecendo nesta parede só pela testa (a espessura da linha escolhida, marcada com um “X” na elevação) — e a 2ª fiada o de 44 cm, na horizontal ao longo da parede, alternando nas demais fiadas, e o encontro recebe graute. No encontro no meio da parede, o bloco de 44 cm é uma peça única que atravessa o encontro, cruzando o ponto da emenda, centralizada sobre a testa do bloco de 29 cm da fiada ímpar, com o mesmo ponto central — nunca dois blocos se encontrando no ponto, e sem meio bloco ao lado da amarração.",
  },
  {
    titulo: "Amarração em T — família 39 (módulo 20 cm)",
    fiadas: "Bloco 14 × 34 na 1ª fiada (e nas ímpares), sempre na vertical, e 14 × 54 na 2ª fiada (e nas pares)",
    detalhe:
      "Nos encontros em T da família 39, a 1ª fiada usa o bloco especial de 34 cm SEMPRE NA VERTICAL — orientado ao longo da parede perpendicular, como na imagem da amarração em T: nesta parede ele aparece só pela testa (a espessura da linha escolhida, 14 cm na linha 14, marcada com um “X” na elevação) — e a 2ª fiada o de 54 cm, na horizontal ao longo da parede, alternando nas demais fiadas, e o encontro recebe graute. No encontro no meio da parede, o bloco de 54 cm é uma peça única que atravessa o encontro, cruzando o ponto da emenda, centralizada sobre a testa do bloco de 34 cm da fiada ímpar, com o mesmo ponto central (avança metade da diferença para cada lado da testa — 20 cm para cada lado na linha 14) — nunca dois blocos se encontrando no ponto, e sem meio bloco ao lado da amarração.",
  },
  {
    titulo: "Amarração em L",
    fiadas: "Blocos especiais 14 × 34 em todas as fiadas, alternando a orientação a cada fiada",
    detalhe:
      "Nos cantos em L, o bloco especial de 34 cm (espessura da linha escolhida) entra em todas as fiadas, com graute no canto, e alterna a orientação a cada fiada: numa fiada ele corre ao longo de uma parede (horizontal) e na fiada seguinte ao longo da parede perpendicular (vertical) — na elevação de cada parede, ele aparece com os 34 cm nas fiadas ímpares e só pela testa (a espessura da parede, marcada com um “X”) nas fiadas pares. O mesmo bloco de 34 cm abre e fecha toda parede: nas extremidades livres (sem encontro), o B34 é sempre a primeira e a última peça de cada fiada.",
  },
];

export const CATALOG_NOTE =
  "Acabamento: as linhas Vedação e Estrutural são produzidas com textura apropriada para alvenaria revestida ou aparente (folha do catálogo).";
