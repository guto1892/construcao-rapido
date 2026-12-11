// Motor de modulação de alvenaria estrutural.
//
// Regras aplicadas (dos vídeos e imagens de referência do Augusto):
// - Só bloco estrutural do catálogo: classes A e B (fbk de 4,0 a 18 MPa)
//   e classe C (fbk ≥ 3,0 MPa), nas linhas 19, 14 e 9 (a linha é a
//   espessura do bloco, escolhida por projeto) e nas famílias 39
//   (módulo 40 cm) e 29 (módulo 30 cm), ou bloco personalizado.
// - A paginação começa pelos cantos e encontros: amarração em L usa o
//   bloco especial de 34 cm em todas as fiadas, alternando a
//   orientação a cada fiada (ver a regra do canto em L abaixo);
//   amarração em T usa o
//   bloco de 34 cm na 1ª fiada e nas fiadas ímpares — SEMPRE NA
//   VERTICAL, orientado ao longo da parede perpendicular: nesta
//   parede ele aparece só pela testa, com a espessura da parede
//   (14 cm na linha 14) — e o de 54 cm na 2ª fiada e nas fiadas
//   pares, na horizontal ao longo da parede, CENTRALIZADO sobre o
//   bloco de 34 cm, com o mesmo ponto central (família 39; na
//   família 29, 29 cm na 1ª/ímpares — também na vertical — e 44 cm
//   na 2ª/pares), sempre com graute no encontro — é a regra da folha
//   do catálogo ("14×34 em uma fiada e 14×54 na fiada seguinte").
//   As peças de amarração são contadas sempre como o bloco exato do
//   catálogo (34/54 ou 29/44); na elevação, o bloco curto do T ocupa
//   só a largura da testa, porque o comprimento dele corre na parede
//   perpendicular.
// - Bloco pilar NUNCA automático em cantos e encontros. Ele entra
//   de dois jeitos, sempre com o modelo escolhido na parede
//   (19 × 19 × 19, 19 × 19 × 29 ou 19 × 19 × 39 cm): colocado
//   manualmente pelo usuário em qualquer ponto (posição em cm a
//   partir do início — inclusive na posição 0, para o muro já
//   começar com um pilar, e no fim da parede) ou gerado pelo
//   espaçamento informado para a
//   parede (um pilar a cada X m ao longo da parede — o caso dos
//   muros). Um bloco pilar por fiada da coluna em cada ponto, com
//   graute no ponto. Cada pilar manual pode ter altura própria,
//   informada em metros ou em fiadas, podendo ser MAIOR que a
//   altura da parede (mini muro de 1 m com pilares mais altos,
//   como numa varanda) ou menor (a parede continua por cima da
//   coluna); os pilares do espaçamento também aceitam uma altura
//   própria, uma só para todos eles, nas mesmas regras; sem
//   altura própria, a coluna tem a altura da parede. NO LOCAL DO PILAR, SÓ O PILAR: o pilar é uma coluna
//   própria, separada da parede, com a largura do comprimento do
//   modelo escolhido — a paginação da parede é interrompida no
//   trecho do pilar (os blocos da parede param antes dele e a
//   parede continua depois dele, paginada de novo no trecho
//   seguinte), sem nenhum bloco da parede por baixo nem por trás
//   do pilar. Os blocos da parede contados são só os dos trechos
//   fora do pilar. ENTRE O PILAR E A PAREDE NÃO ENTRA COMPENSADOR
//   NEM ESPAÇADOR — NEM ANTES, NEM DEPOIS DO PILAR: a parede
//   modula normalmente, com blocos inteiros e meios blocos, e o
//   pilar ocupa o seu lugar na paginação encostando direto nos
//   blocos dos dois lados — se a posição do pilar deixaria um
//   resto fora do módulo encostado nele (antes ou depois), o
//   trecho do pilar é deslocado até o limite do módulo (a coluna,
//   com a largura exata do modelo, começa onde o último bloco
//   termina e o trecho seguinte recomeça com bloco inteiro ou
//   meio bloco encostado nela), sem peça de preenchimento em
//   nenhum dos lados.
// - Bloco inteiro e meio bloco fecham o módulo; nunca se corta bloco:
//   se sobrar um resto fora do módulo, ele aparece como "compensador"
//   sinalizado, com o aviso para ajustar o comprimento da parede.
// - Canaleta (bloco U) em verga, contraverga e na cinta do topo.
// - Canaleta corrida em toda a parede na 5ª fiada e na 11ª fiada.
// - Nas fiadas de canaleta corrida (5ª, 11ª e cinta do topo), a
//   canaleta passa corrida pelo encontro: NÃO entra bloco de
//   amarração nessas fiadas (nem B34, nem B54) — o trecho do
//   encontro vira canaleta, sem interromper a fiada.
// - O bloco de 34 cm (B34) é SEMPRE o início e o fim de cada parede:
//   nas extremidades livres (sem encontro em L ou T), a primeira e a
//   última peça de cada fiada são o B34, no comprimento exato de
//   34 cm, ao longo da parede (horizontal). Nas fiadas de canaleta
//   corrida essas peças viram canaleta, como as demais amarrações.
// - Canto em L: o B34 do canto alterna a orientação a cada fiada,
//   como na imagem da amarração em L do catálogo — nas fiadas
//   ímpares ele corre ao longo desta parede (horizontal: aparece com
//   os 34 cm na elevação) e nas fiadas pares ele corre ao longo da
//   parede perpendicular (vertical: nesta parede aparece só a testa
//   do bloco, com a espessura da parede). É sempre o mesmo bloco
//   B34, um por fiada em cada canto, com graute no canto.
// - Graute nos cantos, encontros, SEMPRE nas duas extremidades de
//   cada porta e janela e a cada 1,20 m ao longo da parede.
// - Encontro no meio da parede: outra parede pode chegar em T no meio
//   desta, na posição informada (cm a partir do início). Vale a mesma
//   amarração em T do catálogo (34 cm na 1ª fiada e nas ímpares, 54 cm
//   na 2ª e nas pares, na família 39), com graute no ponto do
//   encontro. Na fiada ímpar o bloco curto de 34 cm fica SEMPRE NA
//   VERTICAL, ao longo da parede perpendicular: a testa dele (com a
//   espessura da parede) fecha no ponto do encontro — é só essa testa
//   que aparece nesta parede, sem esticar o bloco; na fiada par o
//   bloco de 54 cm é uma peça ÚNICA que atravessa o encontro,
//   cruzando o ponto da emenda, e fica SEMPRE CENTRALIZADO sobre a
//   testa do bloco curto da fiada ímpar: os dois têm o mesmo ponto
//   central (o de 54 cm avança metade da diferença de comprimento
//   para cada lado da testa — 20 cm para cada lado na família 39 com
//   a linha 14) — nunca dois blocos se encontrando no ponto, e nunca
//   meio bloco ao lado da amarração (regra da imagem do catálogo).
// - Parede de divisa não tem porta nem janela (vãos são ignorados aqui
//   e bloqueados no cadastro).

import type { BlockLine } from "./catalog";

export type Family = "39" | "29" | "custom";
export type ConnType = "livre" | "L" | "T";

export interface OpeningInput {
  tipo: "porta" | "janela";
  larguraCm: number;
  alturaCm: number;
  peitorilCm: number;
  posCm: number;
}

/** Como a altura de um pilar manual é definida. */
export type PilarAlturaModo = "parede" | "metros" | "fiadas";

/**
 * Bloco pilar colocado manualmente: posição em cm a partir do início
 * da parede (0 = o muro começa com o pilar; posição igual ao
 * comprimento = o pilar fecha o fim da parede) e a altura desse
 * pilar — a altura da parede ("parede") ou uma altura própria,
 * informada em metros ("metros") ou em número de fiadas ("fiadas"),
 * podendo ser MAIOR que a altura da parede: é o caso do mini muro
 * baixo (ex.: 1 m) com pilares mais altos, como numa varanda.
 */
export interface PilarInput {
  posCm: number;
  alturaModo: PilarAlturaModo;
  /** Metros (modo "metros") ou nº de fiadas (modo "fiadas"); null no modo "parede". */
  alturaValor: number | null;
}

export interface WallInput {
  id: number;
  nome: string;
  comprimentoM: number;
  alturaM: number | null;
  descontoVaosM2: number;
  divisa: boolean;
  inicioTipo: ConnType;
  fimTipo: ConnType;
  /** Encontros em T no meio da parede: posições em cm a partir do início. */
  encontrosMeio: number[];
  /** Blocos pilar colocados manualmente (posição e altura própria de cada um). */
  pilares: PilarInput[];
  /** Modelo do bloco pilar da parede (espessura 19 × altura 19 × comprimento). */
  pilarModelo: PilarModelo;
  /**
   * Espaçamento dos pilares automáticos (m): um pilar a cada X m ao
   * longo da parede (muros). null = sem pilares por espaçamento.
   */
  pilarEspacamentoM: number | null;
  /**
   * Altura dos pilares do espaçamento: a da parede ("parede") ou
   * uma altura própria para todos eles, em metros ("metros") ou em
   * fiadas ("fiadas") — igual à dos pilares manuais, podendo passar
   * da altura da parede.
   */
  pilarEspacAlturaModo: PilarAlturaModo;
  /** Metros (modo "metros") ou nº de fiadas (modo "fiadas"); null no modo "parede". */
  pilarEspacAlturaValor: number | null;
  vaos: OpeningInput[];
}

export interface BlockSpec {
  family: Family;
  line: BlockLine; // linha do catálogo: espessura 19, 14 ou 9 cm
  blockL: number; // cm
  blockH: number; // cm
  blockT: number; // cm (espessura = linha escolhida)
  joint: number; // cm
}

export type PieceKind =
  | "inteiro"
  | "meio"
  | "amarrL"
  | "amarrT"
  | "amarrEnd"
  | "canaleta"
  | "compensador";

export interface Piece {
  x: number; // cm, início da peça na parede
  len: number; // cm
  kind: PieceKind;
  label: string;
  /**
   * Orientação da peça de amarração: "H" = ao longo desta parede
   * (horizontal); "V" = ao longo da parede perpendicular (vertical)
   * — nesta parede só aparece a testa do bloco, com a espessura da
   * parede. Vale para o B34 do canto em L nas fiadas pares e para o
   * bloco curto da amarração em T (B34) em TODAS as fiadas ímpares:
   * no T ele é sempre vertical. Ausente nas demais peças (= "H").
   */
  orient?: "H" | "V";
}

export interface CourseSegment {
  x0: number; // cm
  pieces: Piece[];
}

export interface CourseLayout {
  index: number; // 0 = primeira fiada
  segments: CourseSegment[];
}

export interface PieceSet {
  inteiroLen: number;
  inteiroLabel: string;
  meioLen: number;
  meioLabel: string;
  /** Canto em L: bloco especial de 34 cm em todas as fiadas. */
  amarrLLen: number;
  amarrLLabel: string;
  /**
   * Extremidade livre: o B34 abre e fecha a parede em todas as
   * fiadas — é a mesma peça especial de 34 cm do canto em L.
   */
  amarrEndLen: number;
  amarrEndLabel: string;
  /**
   * Encontro em T, fiada ímpar: 34 cm (fam. 39) ou 29 cm (fam. 29).
   * O bloco é SEMPRE vertical: este é o comprimento real dele (o da
   * contagem); na parede ele ocupa só a testa (blockT).
   */
  amarrLen: number;
  amarrLabel: string;
  /**
   * Encontro em T, fiada par: 54 cm (fam. 39) ou 44 cm (fam. 29),
   * horizontal ao longo da parede, centralizado sobre o bloco curto.
   */
  amarrTLen: number;
  amarrTLabel: string;
  canaletaLabel: string;
}

export function pieceSet(spec: BlockSpec): PieceSet {
  if (spec.family === "39") {
    return {
      inteiroLen: 39,
      inteiroLabel: "B39",
      meioLen: 19,
      meioLabel: "B19",
      amarrLLen: 34,
      amarrLLabel: "B34",
      amarrEndLen: 34,
      amarrEndLabel: "B34",
      amarrLen: 34,
      amarrLabel: "B34",
      amarrTLen: 54,
      amarrTLabel: "B54",
      canaletaLabel: "Canaleta U 39",
    };
  }
  if (spec.family === "29") {
    return {
      inteiroLen: 29,
      inteiroLabel: "B29",
      meioLen: 14,
      meioLabel: "B14",
      amarrLLen: 34,
      amarrLLabel: "B34",
      amarrEndLen: 34,
      amarrEndLabel: "B34",
      // Catálogo: no T da família 29 entra o próprio bloco de 29 cm
      // numa fiada e o de 44 cm na seguinte, com graute.
      amarrLen: 29,
      amarrLabel: "B29",
      amarrTLen: 44,
      amarrTLabel: "B44",
      canaletaLabel: "Canaleta U 29",
    };
  }
  const meio = Math.max(4, Math.round((spec.blockL - spec.joint) / 2));
  const especial = Math.max(9, spec.blockL - 5);
  return {
    inteiroLen: spec.blockL,
    inteiroLabel: "Bloco inteiro",
    meioLen: meio,
    meioLabel: "Meio bloco",
    amarrLLen: especial,
    amarrLLabel: "Peça especial L",
    amarrEndLen: especial,
    amarrEndLabel: "Peça especial de extremidade",
    amarrLen: especial,
    amarrLabel: "Peça de amarração",
    amarrTLen: spec.blockL + meio + spec.joint,
    amarrTLabel: "Peça de amarração T",
    canaletaLabel: "Canaleta U",
  };
}

/**
 * Modelos de bloco pilar que o usuário escolhe por parede:
 * espessura 19 cm × altura 19 cm × comprimento 19, 29 ou 39 cm.
 * O comprimento é o trecho que o pilar ocupa ao longo da parede.
 */
export type PilarModelo = "19x19" | "19x29" | "19x39";

export const PILAR_MODELOS: { id: PilarModelo; comprimentoCm: number }[] = [
  { id: "19x19", comprimentoCm: 19 },
  { id: "19x29", comprimentoCm: 29 },
  { id: "19x39", comprimentoCm: 39 },
];

/** Comprimento (cm) que o bloco pilar do modelo ocupa ao longo da parede. */
export function pilarLenCm(modelo: PilarModelo): number {
  return PILAR_MODELOS.find((m) => m.id === modelo)?.comprimentoCm ?? 39;
}

/** Rótulo do modelo: "Bloco pilar 19 × 19 × 39" (espessura × altura × comprimento). */
export function pilarLabel(modelo: PilarModelo): string {
  return `Bloco pilar 19 × 19 × ${pilarLenCm(modelo)}`;
}

/**
 * Quantas fiadas tem a coluna de um pilar (manual ou do
 * espaçamento): no modo "parede",
 * a altura da parede; no modo "metros", a altura informada convertida
 * para fiadas inteiras (arredondada para a fiada mais próxima — a
 * coluna fecha sempre em fiadas inteiras); no modo "fiadas", o número
 * informado. Pode passar da altura da parede (mini muro com pilares
 * mais altos) ou ficar abaixo dela (a parede continua por cima da
 * coluna, paginada normalmente).
 */
export function pilarFiadasDe(
  p: Pick<PilarInput, "alturaModo" | "alturaValor">,
  spec: BlockSpec,
  fiadasParede: number,
): number {
  const CP = coursePitchCm(spec);
  if (p.alturaModo === "metros" && p.alturaValor != null && p.alturaValor > 0) {
    return Math.max(1, Math.round((p.alturaValor * 100) / CP));
  }
  if (p.alturaModo === "fiadas" && p.alturaValor != null && p.alturaValor > 0) {
    return Math.max(1, Math.round(p.alturaValor));
  }
  return fiadasParede;
}

/**
 * Descrição curta de um pilar manual para resumos e relatório:
 * "0 cm" ou, com altura própria, "0 cm (altura 2,80 m — 14 fiadas)".
 */
export function pilarPosDesc(
  p: PilarInput,
  spec: BlockSpec,
  fiadasParede: number,
): string {
  const pos = `${Math.round(p.posCm)} cm`;
  if (p.alturaModo === "parede" || p.alturaValor == null) return pos;
  const f = pilarFiadasDe(p, spec, fiadasParede);
  const m = ((f * coursePitchCm(spec)) / 100).toFixed(2).replace(".", ",");
  return `${pos} (altura ${m} m — ${f} fiadas)`;
}

/**
 * Descrição curta de uma altura própria de pilar (manual ou do
 * espaçamento) para resumos e relatório: "" na altura da parede ou,
 * com altura própria, "altura 2,80 m — 14 fiadas".
 */
export function pilarAlturaDesc(
  p: Pick<PilarInput, "alturaModo" | "alturaValor">,
  spec: BlockSpec,
  fiadasParede: number,
): string {
  if (p.alturaModo === "parede" || p.alturaValor == null) return "";
  const f = pilarFiadasDe(p, spec, fiadasParede);
  const m = ((f * coursePitchCm(spec)) / 100).toFixed(2).replace(".", ",");
  return `altura ${m} m — ${f} fiadas`;
}

export function moduleCm(spec: BlockSpec): number {
  return spec.blockL + spec.joint;
}

export function coursePitchCm(spec: BlockSpec): number {
  return spec.blockH + spec.joint;
}

const EPS = 0.6; // tolerância (cm) para considerar fechamento de módulo

interface FillOpts {
  leftConn: ConnType;
  rightConn: ConnType;
  parity: number; // 0 = fiada ímpar (1ª, 3ª...), 1 = fiada par
  canaletaZones: { x0: number; x1: number }[];
  forceCanaleta: boolean; // cinta do topo
  /**
   * Encontros em T no meio da parede dentro deste trecho (posições
   * absolutas em cm a partir do início da parede). A amarração é
   * paginada dentro do próprio trecho: na fiada ímpar o bloco curto
   * (34 cm na família 39) fica NA VERTICAL e a testa dele (a
   * espessura da parede) fecha no ponto do encontro; na fiada par
   * um bloco longo ÚNICO (54 cm) atravessa o ponto, cruzando a
   * emenda, CENTRALIZADO sobre a testa do bloco curto da fiada
   * ímpar (mesmo ponto central) — nunca dois blocos se encontrando
   * no ponto.
   */
  midTs: number[];
  /** O trecho encosta no início da parede (x = 0). */
  startEnd: boolean;
  /** O trecho encosta no fim da parede (x = comprimento). */
  endEnd: boolean;
  /**
   * O trecho termina encostado numa coluna de pilar (o próximo
   * trecho bloqueado é a zona de um pilar nesta fiada).
   */
  rightPilar: boolean;
  /**
   * Reserva de fechamento junto ao pilar: quando ligada, o resto
   * do trecho que termina encostado num pilar é repartido entre
   * os últimos blocos comuns (até meio módulo), em vez de virar
   * um compensador encostado na coluna. É o mesmo fechamento que
   * o encontro em T no meio já usa nas fiadas pares. Só entra
   * como reserva, quando o deslocamento das zonas não conseguiu
   * zerar os compensadores encostados em pilar — as colunas do
   * início e do fim da parede nunca se movem, então o último
   * trecho antes da coluna do fim fecha por aqui.
   */
  absorverNoPilar: boolean;
}

/** Pagina um trecho contínuo de parede numa fiada, da esquerda para a direita. */
function fillSegment(
  segX0: number,
  segX1: number,
  spec: BlockSpec,
  set: PieceSet,
  opts: FillOpts,
): Piece[] {
  const joint = spec.joint;
  const pieces: Piece[] = [];

  // Extremidades efetivas do trecho: encontro em L, encontro em T ou
  // extremidade livre da parede. Na extremidade livre (sem encontro),
  // o B34 abre e fecha a parede em todas as fiadas — ele é sempre o
  // início e o fim da parede.
  const startL = opts.leftConn === "L";
  const startT = opts.leftConn === "T";
  const startEndB34 = !startL && !startT && opts.startEnd;
  const endL = opts.rightConn === "L";
  const endT = opts.rightConn === "T";
  const endEndB34 = !endL && !endT && opts.endEnd;
  // Canto em L: o B34 alterna a orientação a cada fiada — nas ímpares
  // corre ao longo desta parede (horizontal, 34 cm); nas pares corre
  // ao longo da parede perpendicular (vertical) e nesta parede só
  // aparece a testa do bloco, com a espessura da parede (blockT).
  const lLen = opts.parity === 0 ? set.amarrLLen : spec.blockT;
  const lOrient: "H" | "V" = opts.parity === 0 ? "H" : "V";
  // Encontro em T: o bloco curto (B34) é SEMPRE vertical — corre ao
  // longo da parede perpendicular, então o comprimento que ele ocupa
  // NESTA parede é só a testa: a espessura da parede (blockT). O
  // bloco longo das fiadas pares continua horizontal, com o
  // comprimento cheio do catálogo ao longo da parede.
  const tShortLen = spec.blockT;

  // Monta uma peça aplicando a regra da canaleta. Nas zonas de verga
  // e contraverga, só os blocos comuns viram canaleta; as peças de
  // amarração continuam. Já nas fiadas de canaleta corrida (5ª, 11ª e
  // cinta do topo — forceCanaleta), a canaleta passa corrida pela
  // parede inteira, inclusive pelo encontro: nessas fiadas NÃO entra
  // bloco de amarração (nem o B34 do L, das extremidades livres e das
  // fiadas ímpares do T, nem o B54 das pares) — o trecho do encontro
  // vira canaleta também,
  // sem interromper a fiada (regra do Augusto).
  const makePiece = (
    x: number,
    len: number,
    kind: PieceKind,
    label: string,
    orient?: "H" | "V",
  ): Piece => {
    let k = kind;
    let lb = label;
    let o = orient;
    const cx = x + len / 2;
    if (opts.forceCanaleta) {
      if (
        k === "inteiro" ||
        k === "meio" ||
        k === "amarrL" ||
        k === "amarrT" ||
        k === "amarrEnd"
      ) {
        k = "canaleta";
        lb = set.canaletaLabel;
        // Virou canaleta corrida: não é mais o bloco de amarração,
        // então a marca de orientação vertical (testa) não se aplica.
        o = undefined;
      }
    } else if (opts.canaletaZones.some((z) => cx >= z.x0 - 1 && cx <= z.x1 + 1)) {
      if (k === "inteiro" || k === "meio") {
        k = "canaleta";
        lb = set.canaletaLabel;
        o = undefined;
      }
    }
    return { x, len, kind: k, label: lb, orient: o };
  };

  // Reserva da peça da extremidade direita do trecho: amarração em L
  // (com o comprimento da orientação da fiada), amarração em T (nas
  // fiadas ímpares só a testa do bloco curto vertical; nas pares o
  // bloco longo cheio) ou o B34 da extremidade livre.
  let rightReserve = 0;
  if (endL) rightReserve = lLen;
  else if (endT) rightReserve = opts.parity === 0 ? tShortLen : set.amarrTLen;
  else if (endEndB34) rightReserve = set.amarrEndLen;
  const segEnd = segX1 - rightReserve;

  /**
   * Preenche um intervalo [from, midEnd] com blocos comuns.
   * `start` diz como o intervalo abre: com a peça da extremidade
   * esquerda do trecho ("tie": amarração em L ou T, ou o B34 da
   * extremidade livre), com o meio bloco de
   * desencontro das fiadas pares ("meioOffset") ou direto com blocos
   * inteiros ("plain" — intervalos que recomeçam depois de um
   * encontro no meio da parede nunca abrem com meio bloco).
   * `absorbAllowance` é a tolerância de canto: cada extremidade com
   * amarração absorve resíduo nas peças comuns vizinhas (é o trecho
   * que o bloco da parede perpendicular ocupa no encontro). Sem
   * isso, toda parede de canto mostraria um compensador falso de
   * 5 cm por canto. A peça de amarração NUNCA é esticada, em nenhuma
   * hipótese: ela sai na contagem com o comprimento exato do
   * catálogo (34 cm na 1ª fiada, 54 cm na 2ª, no T da família 39;
   * no desenho, o bloco curto do T aparece só pela testa, com a
   * espessura da parede, porque ele é sempre vertical; no L, os
   * 34 cm nas fiadas ímpares e a testa com a espessura da parede
   * nas pares; nas extremidades livres, os 34 cm do B34) — se o
   * intervalo tiver só a peça de
   * amarração, o resíduo vira compensador sinalizado, nunca um
   * bloco de 34 cm esticado. Resíduo pequeno (até ~6 cm) entra na
   * última peça comum; resíduo maior (o fechamento ao redor do
   * bloco longo centralizado do encontro no meio) é repartido entre
   * as últimas peças comuns, para nenhum bloco comum esticar demais.
   */
  const fillRun = (
    from: number,
    midEnd: number,
    start: "tie" | "meioOffset" | "plain",
    absorbAllowance: number,
  ): Piece[] => {
    const run: Piece[] = [];
    let cursor = from;
    const push = (
      len: number,
      kind: PieceKind,
      label: string,
      orient?: "H" | "V",
    ) => {
      run.push(makePiece(cursor, len, kind, label, orient));
      cursor += len + joint;
    };

    // Cantos, encontros e extremidades primeiro (método 14x39): a
    // peça de amarração — ou o B34 da extremidade livre — abre a
    // fiada. No canto em L, o B34 sai com a orientação da fiada:
    // horizontal (34 cm) nas ímpares, vertical (testa) nas pares.
    if (start === "tie") {
      if (startL) push(lLen, "amarrL", set.amarrLLabel, lOrient);
      else if (startT) {
        // T no início da parede: na fiada ímpar o bloco curto sai na
        // VERTICAL (só a testa, com a espessura da parede); na par, o
        // bloco longo horizontal, ao longo da parede.
        if (opts.parity === 0) push(tShortLen, "amarrT", set.amarrLabel, "V");
        else push(set.amarrTLen, "amarrT", set.amarrTLabel);
      } else if (startEndB34) {
        push(set.amarrEndLen, "amarrEnd", set.amarrEndLabel, "H");
      }
    } else if (start === "meioOffset") {
      // Fiadas pares começam com meio bloco (desencontro das juntas),
      // quando não há amarração na esquerda.
      if (midEnd - cursor >= set.inteiroLen + set.meioLen) {
        push(set.meioLen, "meio", set.meioLabel);
      }
    }

    const absorb = (remaining: number): boolean => {
      if (absorbAllowance <= 0 || remaining > absorbAllowance + EPS) return false;
      // Só peças comuns absorvem resíduo — a peça de amarração (L ou
      // T) sai sempre no comprimento exato do catálogo, sem esticar.
      const commons = run.filter(
        (p) => p.kind !== "amarrL" && p.kind !== "amarrT" && p.kind !== "amarrEnd",
      );
      if (commons.length === 0) return false;
      // Resíduo pequeno fecha na última peça comum; resíduo maior é
      // repartido entre as últimas peças comuns (até 3), deslocando
      // as seguintes, para nenhum bloco esticar demais.
      const targets =
        remaining <= 6 + EPS ? commons.slice(-1) : commons.slice(-3);
      const share = remaining / targets.length;
      let shift = 0;
      for (const p of run) {
        if (shift > 0) p.x += shift;
        if (targets.includes(p)) {
          p.len += share;
          shift += share;
        }
      }
      cursor = midEnd;
      return true;
    };

    // Preenche com blocos inteiros; o resto fecha com meio bloco ou
    // vira compensador sinalizado (nunca "cortar" o bloco em silêncio).
    while (true) {
      const remaining = midEnd - cursor; // espaço até o fim do intervalo (sem junta final)
      if (remaining <= EPS) break;
      if (absorb(remaining)) break;
      if (remaining >= set.inteiroLen - EPS) {
        push(set.inteiroLen, "inteiro", set.inteiroLabel);
        continue;
      }
      if (Math.abs(remaining - set.meioLen) <= EPS) {
        push(set.meioLen, "meio", set.meioLabel);
        break;
      }
      if (remaining > set.meioLen + EPS && remaining < set.inteiroLen) {
        // Sobra maior que o meio e menor que o inteiro: meio + compensador.
        push(set.meioLen, "meio", set.meioLabel);
        const rest = midEnd - cursor;
        if (rest > EPS && !absorb(rest)) push(rest, "compensador", "Compensador");
        break;
      }
      // Resto fora do módulo: compensador sinalizado.
      push(remaining, "compensador", "Compensador");
      break;
    }
    return run;
  };

  // Zonas de amarração dos encontros em T no meio do trecho:
  // - Fiada ímpar: o bloco curto (34 cm na família 39; 29 cm na 29)
  //   fica SEMPRE NA VERTICAL, ao longo da parede perpendicular,
  //   como na imagem do catálogo: nesta parede aparece só a testa
  //   dele, com a espessura da parede (blockT), e a testa termina
  //   exatamente no ponto do encontro, com graute no ponto — o bloco
  //   é contado no seu tamanho real do catálogo, sem esticar.
  // - Fiada par: um bloco longo ÚNICO (54 cm na família 39; 44 cm na
  //   29) atravessa o encontro, cruzando a emenda, CENTRALIZADO sobre
  //   a testa do bloco curto da fiada ímpar: os dois têm o mesmo
  //   ponto central (o centro da testa, que termina no ponto do
  //   encontro), e o bloco longo avança metade da diferença de
  //   comprimento para cada lado da testa — 20 cm para cada lado na
  //   família 39 com a linha 14 ((54 − 14) / 2). Nunca dois blocos
  //   que se encontram no ponto.
  const tieZones = opts.midTs
    .filter((p) => p > segX0 + 1 && p < segX1 - 1)
    .sort((a, b) => a - b)
    .map((p) => {
      if (opts.parity === 0) {
        return {
          start: p - tShortLen,
          end: p,
          len: tShortLen,
          label: set.amarrLabel,
          orient: "V" as const,
        };
      }
      // Centro da testa do bloco curto da fiada ímpar: ela ocupa
      // [p − blockT, p], logo o centro é p − blockT/2. O bloco longo
      // da fiada par é centrado nesse mesmo ponto.
      const center = p - tShortLen / 2;
      const start = Math.max(
        segX0,
        Math.min(center - set.amarrTLen / 2, segX1 - set.amarrTLen),
      );
      return {
        start,
        end: start + set.amarrTLen,
        len: set.amarrTLen,
        label: set.amarrTLabel,
        orient: undefined as "V" | undefined,
      };
    });

  let cursor = segX0;
  let firstRun = true;
  const startKind = (): "tie" | "meioOffset" | "plain" => {
    if (!firstRun) return "plain";
    if (startL || startT || startEndB34) return "tie";
    return opts.parity === 1 ? "meioOffset" : "plain";
  };
  // Tolerância de fechamento de cada extremidade do intervalo: a
  // extremidade do trecho vale ~6 cm; o encontro no meio vale ~6 cm
  // na fiada ímpar e meio módulo na fiada par — é a folga que o
  // fechamento precisa para paginar ao redor do bloco longo
  // CENTRALIZADO sobre o bloco curto (o resíduo é repartido entre
  // as peças comuns vizinhas, e a peça de amarração nunca estica).
  const midAllow = opts.parity === 1 ? moduleCm(spec) / 2 : 6;
  // Extremidades com amarração do intervalo: a esquerda é a do trecho
  // no primeiro intervalo e o encontro anterior nos demais; a direita
  // é o próximo encontro, ou a extremidade do trecho no último.
  const leftAllow = () =>
    firstRun ? (startL || startT || startEndB34 ? 6 : 0) : midAllow;

  for (const zone of tieZones) {
    pieces.push(...fillRun(cursor, zone.start, startKind(), leftAllow() + midAllow));
    pieces.push(makePiece(zone.start, zone.len, "amarrT", zone.label, zone.orient));
    cursor = zone.end;
    firstRun = false;
  }
  pieces.push(
    ...fillRun(
      cursor,
      segEnd,
      startKind(),
      leftAllow() +
        (endL || endT || endEndB34 ? 6 : 0) +
        // Reserva de fechamento junto ao pilar: o resto do trecho
        // que termina na coluna é repartido entre os últimos
        // blocos comuns, sem compensador encostado no pilar.
        (opts.rightPilar && opts.absorverNoPilar ? moduleCm(spec) / 2 : 0),
    ),
  );

  if (rightReserve > 0) {
    const x = segX1 - rightReserve;
    if (endL) {
      // Canto em L: a mesma alternância de orientação da extremidade
      // esquerda — horizontal nas ímpares, vertical nas pares.
      pieces.push(makePiece(x, lLen, "amarrL", set.amarrLLabel, lOrient));
    } else if (endT) {
      // T no fim da parede: na fiada ímpar, só a testa do bloco curto
      // vertical (a espessura da parede); na par, o bloco longo
      // horizontal encostado no fim da parede.
      if (opts.parity === 0) {
        pieces.push(makePiece(x, tShortLen, "amarrT", set.amarrLabel, "V"));
      } else {
        pieces.push(makePiece(x, rightReserve, "amarrT", set.amarrTLabel));
      }
    } else if (endEndB34) {
      // Extremidade livre: o B34 fecha a parede, ao longo dela.
      pieces.push(makePiece(x, set.amarrEndLen, "amarrEnd", set.amarrEndLabel, "H"));
    }
  }
  return pieces;
}

export interface WallModulation {
  fiadas: number;
  alturaRealM: number;
  areaBrutaM2: number;
  areaLiquidaM2: number;
  courses: CourseLayout[];
  counts: Record<PieceKind, number>;
  /**
   * Amarração em T separada por fiada: `amarrTImpar` = peças da 1ª fiada
   * e das ímpares (bloco de 34 cm na família 39; 29 cm na 29 — sempre
   * na vertical, aparecendo na elevação só pela testa);
   * `amarrTPar` = peças da 2ª fiada e das pares (54 cm na família 39;
   * 44 cm na 29 — horizontal, centralizado sobre o bloco curto).
   * A soma dos dois é `counts.amarrT`.
   */
  amarrTImpar: number;
  amarrTPar: number;
  /**
   * Peças B34 de extremidade livre: o B34 que abre e fecha a parede
   * nas extremidades sem encontro em L ou T, em todas as fiadas (nas
   * fiadas de canaleta corrida elas viram canaleta e não entram
   * aqui). É o total de `counts.amarrEnd`.
   */
  extremosB34: number;
  totalPecas: number;
  /** Modelo do bloco pilar escolhido na parede. */
  pilarModelo: PilarModelo;
  /** Posições (cm) dos blocos pilar colocados manualmente. */
  pilarManualXs: number[];
  /** Posições (cm) dos pilares gerados pelo espaçamento (1 bloco por fiada e ponto). */
  pilarEspacXs: number[];
  /** Todas as posições (cm) de pilar da parede: manuais + espaçamento. */
  pilarXs: number[];
  /**
   * Trechos (cm) ocupados SÓ pelo pilar em cada ponto: a coluna do
   * pilar, com a largura do comprimento do modelo escolhido,
   * centrada no ponto e limitada às extremidades da parede (no
   * início e no fim da parede a coluna ocupa o comprimento inteiro
   * do modelo encostado na extremidade). Nesses trechos não entra
   * nenhum bloco da parede — a paginação para antes do pilar e
   * continua depois dele. O trecho pode ser deslocado até um
   * módulo para qualquer lado (sem mudar a largura do modelo) até
   * o limite do módulo, para o pilar encostar direto nos blocos da
   * parede dos dois lados: entre o pilar e a parede nunca entra
   * compensador nem espaçador, nem antes nem depois dele.
   * EXCEÇÃO: o trecho encostado no início da parede (x0 = 0) e o
   * encostado no fim (x1 = comprimento) NUNCA se deslocam — a
   * coluna do início é sempre o primeiro elemento da parede, na
   * posição 0, sem nenhuma peça antes dela (nem B34, nem
   * espaçador, nem compensador), e a do fim é sempre o último
   * elemento, sem nada depois dela; a modulação da parede começa
   * depois do pilar do início e termina antes do pilar do fim.
   * `fiadas` é a altura da coluna em fiadas: a da parede nos pilares
   * sem altura própria; nos pilares com altura própria (em metros
   * ou em fiadas) — manuais, cada um com a sua, e do espaçamento,
   * todos com a mesma —, a altura informada: a coluna pode passar
   * da altura da parede, e se ficar abaixo dela a parede continua
   * por cima da coluna.
   */
  pilarZonas: {
    x0: number;
    x1: number;
    fiadas: number;
    alturaM: number;
    manual: boolean;
    posCm: number;
  }[];
  blocosPilarManuais: number;
  blocosPilarEspac: number;
  /** Total de blocos pilar da parede: manuais + espaçamento (nunca cantos/encontros). */
  blocosPilar: number;
  /** Posições (cm, a partir do início da parede) dos pontos de graute. */
  grauteXs: number[];
  grautePontos: number;
  grauteM3: number;
  argamassaM3: number;
  acoKg: number;
  avisos: string[];
  compensadoresCm: number[];
}

export function modulateWall(
  wall: WallInput,
  spec: BlockSpec,
  alturaPadraoM: number,
): WallModulation {
  const set = pieceSet(spec);
  const L = wall.comprimentoM * 100; // cm
  // Encontros em T no meio da parede: posições válidas (dentro da
  // parede), sem duplicar, em ordem crescente.
  const meio = [
    ...new Set(
      wall.encontrosMeio
        .filter((p) => Number.isFinite(p) && p > 0 && p < L)
        .map((p) => Math.round(p)),
    ),
  ].sort((a, b) => a - b);
  const atMeio = (x: number) => meio.some((p) => Math.abs(p - x) < 0.6);
  const alturaM = wall.alturaM ?? alturaPadraoM;
  const CP = coursePitchCm(spec);
  const fiadas = Math.max(1, Math.round((alturaM * 100) / CP));
  const alturaRealM = (fiadas * CP) / 100;
  // Blocos pilar colocados manualmente: posições válidas — do início
  // da parede (0: o muro já começa com um pilar) ao fim dela
  // (comprimento: o pilar fecha a parede) —, sem duplicar, em ordem
  // crescente, cada um com a sua altura (a da parede ou a própria,
  // em metros ou em fiadas). Um pilar manual sobre um encontro no
  // meio é ignorado aqui — naquele ponto o pilar já entra sozinho
  // (o cadastro também bloqueia essa duplicidade).
  const pilaresManuaisIn: PilarInput[] = [];
  {
    const vistos = new Set<number>();
    for (const p of wall.pilares) {
      if (!Number.isFinite(p.posCm)) continue;
      const pos = Math.round(p.posCm);
      if (pos < 0 || pos > L || vistos.has(pos)) continue;
      vistos.add(pos);
      pilaresManuaisIn.push({
        posCm: pos,
        alturaModo: p.alturaModo,
        alturaValor: p.alturaValor,
      });
    }
    pilaresManuaisIn.sort((a, b) => a.posCm - b.posCm);
  }
  const pilaresManuais = pilaresManuaisIn
    .filter((p) => !atMeio(p.posCm))
    .map((p) => p.posCm);

  // Divisa: sem porta nem janela, sempre.
  const vaos = wall.divisa ? [] : wall.vaos;
  // Pilares pelo espaçamento (muros): um ponto a cada X m ao longo
  // da parede, a partir do início. Um ponto que cai dentro de um
  // vão, sobre um encontro no meio ou praticamente no mesmo lugar
  // de um pilar manual é pulado — naquele lugar o pilar já entra
  // por outra regra (ou não pode entrar).
  const pilaresEspac: number[] = [];
  if (wall.pilarEspacamentoM != null && wall.pilarEspacamentoM > 0) {
    const stepCm = Math.round(wall.pilarEspacamentoM * 100);
    if (stepCm > 0) {
      for (let x = stepCm; x < L - 0.5; x += stepCm) {
        const p = Math.round(x);
        if (atMeio(p)) continue;
        if (pilaresManuais.some((m) => Math.abs(m - p) < 1)) continue;
        if (vaos.some((o) => p > o.posCm && p < o.posCm + o.larguraCm)) continue;
        pilaresEspac.push(p);
      }
    }
  }
  // Todos os pontos de pilar da parede (manuais + espaçamento), cada
  // um com a altura da sua coluna em fiadas: os manuais usam a altura
  // própria de cada um quando informada; os do espaçamento usam a
  // altura própria do espaçamento quando informada (uma só para
  // todos eles); sem altura própria, a coluna tem a altura da
  // parede. Nos dois casos a altura própria pode passar da altura
  // da parede.
  interface PilarPonto {
    posCm: number;
    manual: boolean;
    fiadas: number;
  }
  const pontosPilar: PilarPonto[] = [
    ...pilaresManuaisIn
      .filter((p) => !atMeio(p.posCm))
      .map((p) => ({
        posCm: p.posCm,
        manual: true,
        fiadas: pilarFiadasDe(p, spec, fiadas),
      })),
    ...pilaresEspac.map((x) => ({
      posCm: x,
      manual: false,
      fiadas: pilarFiadasDe(
        {
          alturaModo: wall.pilarEspacAlturaModo,
          alturaValor: wall.pilarEspacAlturaValor,
        },
        spec,
        fiadas,
      ),
    })),
  ].sort((a, b) => a.posCm - b.posCm);
  // Trechos ocupados SÓ pelo pilar: a coluna tem a largura do
  // comprimento do modelo escolhido, centrada no ponto do pilar;
  // nos pontos das extremidades (início e fim da parede) a coluna
  // ocupa o comprimento inteiro do modelo encostada na extremidade.
  // Nesses trechos a parede é interrompida nas fiadas da coluna:
  // nenhum bloco da parede é paginado ali — os blocos param antes
  // do pilar e a parede continua depois dele, como um trecho
  // separado (e por cima dele, quando a coluna é mais baixa que a
  // parede).
  const pilarLen = pilarLenCm(wall.pilarModelo);
  type PilarZona = {
    x0: number;
    x1: number;
    fiadas: number;
    alturaM: number;
    manual: boolean;
    posCm: number;
  };
  const pilarZonas: PilarZona[] = pontosPilar.map((pt) => {
    const w = Math.min(pilarLen, L);
    const x0 = Math.min(
      Math.max(0, pt.posCm - pilarLen / 2),
      Math.max(0, L - w),
    );
    return {
      x0,
      x1: x0 + w,
      fiadas: pt.fiadas,
      alturaM: (pt.fiadas * CP) / 100,
      manual: pt.manual,
      posCm: pt.posCm,
    };
  });
  const areaBruta = wall.comprimentoM * alturaRealM;
  const areaVaosDetalhe = vaos.reduce(
    (a, o) => a + (o.larguraCm / 100) * (o.alturaCm / 100),
    0,
  );
  const areaLiquida = Math.max(
    0,
    areaBruta - (vaos.length > 0 ? areaVaosDetalhe : wall.descontoVaosM2),
  );
  // Quando o vão é só desconto de área (sem detalhe), as quantidades são
  // proporcionais à área líquida — estimativa sinalizada nos avisos.
  const fatorArea =
    vaos.length === 0 && wall.descontoVaosM2 > 0 && areaBruta > 0
      ? areaLiquida / areaBruta
      : 1;

  // Fiadas de canaleta corrida (a fiada inteira vira canaleta):
  // - 5ª fiada (índice 4), quando a parede tem pelo menos 5 fiadas;
  // - 11ª fiada (índice 10), quando a parede tem pelo menos 11 fiadas;
  // - cinta do topo (última fiada), tratada no laço abaixo.
  const canaletaCorrida = new Set<number>();
  if (fiadas >= 5) canaletaCorrida.add(4);
  if (fiadas >= 11) canaletaCorrida.add(10);

  // Pagina todas as fiadas com os trechos de pilar dados: os
  // trechos entram como zonas bloqueadas nas fiadas da coluna do
  // pilar — a parede para antes de cada pilar e continua depois
  // dele (e por cima dele, nas fiadas acima da coluna, quando o
  // pilar é mais baixo que a parede).
  const buildCourses = (zonas: PilarZona[], absorverNoPilar = false) => {
    const courses: CourseLayout[] = [];
    const counts: Record<PieceKind, number> = {
      inteiro: 0,
      meio: 0,
      amarrL: 0,
      amarrT: 0,
      amarrEnd: 0,
      canaleta: 0,
      compensador: 0,
    };
    const compensadores: number[] = [];
    let amarrTImpar = 0;
    let amarrTPar = 0;
    let extremosB34 = 0;

    for (let c = 0; c < fiadas; c++) {
    const B = c * CP; // base da fiada (cm)
    const T = B + CP; // topo da fiada (cm)
    const blocked: { x0: number; x1: number }[] = [];
    const canaletaZones: { x0: number; x1: number }[] = [];

    for (const o of vaos) {
      const x0 = o.posCm;
      const x1 = o.posCm + o.larguraCm;
      const y0 = o.tipo === "porta" ? 0 : o.peitorilCm;
      const y1 = y0 + o.alturaCm;
      if (o.tipo === "janela" && o.peitorilCm > 0) {
        // Contraverga: fiada logo abaixo do peitoril vira canaleta.
        const contra =
          o.peitorilCm % CP === 0
            ? o.peitorilCm / CP - 1
            : Math.floor(o.peitorilCm / CP);
        if (c === contra) canaletaZones.push({ x0, x1 });
      }
      // Verga: fiada que contém o topo do vão (ou a primeira acima dele).
      const verga = y1 % CP === 0 ? y1 / CP : Math.floor(y1 / CP);
      if (c === verga && verga < fiadas) canaletaZones.push({ x0, x1 });
      // Trecho aberto do vão: bloqueia a fiada.
      if (B >= y0 && T <= y1) blocked.push({ x0, x1 });
    }

    // Trechos dos pilares: bloqueiam as fiadas da coluna do pilar —
    // no local do pilar fica só a coluna do pilar, separada da
    // parede. Acima da coluna (pilar mais baixo que a parede), a
    // parede pagina normalmente por cima do pilar.
    for (const z of zonas) {
      if (c < z.fiadas) blocked.push({ x0: z.x0, x1: z.x1 });
    }

    // Trechos contínuos = parede menos os vãos abertos nesta fiada.
    const segments: { x0: number; x1: number }[] = [];
    let start = 0;
    const sorted = [...blocked].sort((a, b) => a.x0 - b.x0);
    for (const b of sorted) {
      if (b.x0 > start) segments.push({ x0: start, x1: Math.min(b.x0, L) });
      start = Math.max(start, b.x1);
    }
    if (start < L) segments.push({ x0: start, x1: L });

    // Os encontros no meio NÃO dividem o trecho: a amarração em T é
    // paginada dentro do próprio trecho, para que na fiada par o
    // bloco longo seja uma peça única atravessando o ponto do
    // encontro, centralizada sobre a testa do bloco curto vertical
    // da fiada ímpar (e não dois blocos se encontrando no ponto).
    const layoutSegs: CourseSegment[] = segments
      .filter((s) => s.x1 - s.x0 > 1)
      .map((s) => {
        const pieces = fillSegment(s.x0, s.x1, spec, set, {
          leftConn: s.x0 === 0 ? wall.inicioTipo : "livre",
          rightConn:
            s.x1 >= L - 0.01 ? wall.fimTipo : atMeio(s.x1) ? "T" : "livre",
          parity: c % 2,
          canaletaZones,
          // Cinta do topo + canaleta corrida (5ª e 11ª fiadas).
          forceCanaleta: c === fiadas - 1 || canaletaCorrida.has(c),
          midTs: meio.filter((p) => p > s.x0 + 1 && p < s.x1 - 1),
          startEnd: s.x0 === 0,
          endEnd: s.x1 >= L - 0.01,
          // O trecho termina encostado numa coluna de pilar ativa
          // nesta fiada (a zona do pilar é o próximo trecho
          // bloqueado).
          rightPilar: zonas.some(
            (z) => c < z.fiadas && Math.abs(s.x1 - z.x0) < 0.01,
          ),
          absorverNoPilar,
        });
        return { x0: s.x0, pieces };
      });

    for (const seg of layoutSegs) {
      for (const p of seg.pieces) {
        counts[p.kind] += 1;
        // Amarração em T contada por fiada: 1ª/ímpares usam o bloco
        // curto (34 cm na fam. 39) — sempre na vertical, desenhado
        // só pela testa —, 2ª/pares o longo (54 cm), horizontal e
        // centralizado sobre o curto. A contagem é do bloco inteiro
        // do catálogo nas duas fiadas.
        if (p.kind === "amarrT") {
          if (c % 2 === 0) amarrTImpar += 1;
          else amarrTPar += 1;
        }
        // B34 de extremidade livre contado à parte (início e fim da
        // parede em todas as fiadas).
        if (p.kind === "amarrEnd") extremosB34 += 1;
        if (p.kind === "compensador" && c === 0) compensadores.push(p.len);
      }
    }
      courses.push({ index: c, segments: layoutSegs });
    }
    return { courses, counts, amarrTImpar, amarrTPar, extremosB34, compensadores };
  };

  // ENTRE O PILAR E A PAREDE NÃO ENTRA COMPENSADOR NEM ESPAÇADOR
  // — NEM ANTES, NEM DEPOIS DO PILAR (regra do Augusto): o pilar
  // encosta direto nos blocos da parede dos dois lados, sem resto
  // nenhum entre o pilar e a parede. A parede modula normalmente,
  // com blocos inteiros e meios blocos, e o pilar ocupa o seu lugar
  // na paginação; se a posição nominal do pilar deixaria um
  // compensador encostado nele — fechando o trecho anterior ou
  // abrindo o trecho seguinte —, o trecho do pilar é DESLOCADO até
  // o limite do módulo, para a coluna encostar no último bloco de
  // um lado e no primeiro bloco do outro. O trecho inteiro anda
  // junto (x0 e x1), então a coluna mantém exatamente a largura do
  // modelo escolhido. A busca testa deslocamentos de 0,5 cm em
  // 0,5 cm até um módulo para cada lado (sem sair da parede e sem
  // invadir o trecho do pilar vizinho) e fica com o menor
  // deslocamento que zera os compensadores encostados em pilar —
  // contando os dois lados de todos os pilares e todas as fiadas.
  // Deslocar só pelo resto de uma fiada não bastava: o que fecha
  // uma fiada pode abrir resto na outra (as fiadas pares começam
  // com meio bloco), então cada posição candidata é conferida na
  // paginação inteira antes de ser aceita.
  // EXCEÇÃO — PILAR NO INÍCIO OU NO FIM DA PAREDE NUNCA SE MOVE
  // (regra do Augusto): quando há um pilar no início da parede, a
  // coluna é SEMPRE o primeiro elemento da parede, na posição 0,
  // sem nenhuma peça antes dela — nem o B34 do canto/extremidade,
  // nem espaçador, nem compensador entre a borda da parede e a
  // coluna; a modulação da parede começa depois do pilar. O mesmo
  // vale para o pilar no fim da parede: ele é o último elemento,
  // encostado no fim, sem nada depois dele. Por isso a zona
  // encostada no início (x0 = 0) nunca anda para a direita e a
  // zona encostada no fim (x1 = comprimento) nunca anda para a
  // esquerda: deslocar uma delas abriria um trecho antes/depois
  // da coluna que a paginação preencheria com a peça de
  // amarração da extremidade — exatamente o que a foto do Augusto
  // mostrou (B34 vermelhos antes da coluna roxa). Quando o
  // deslocamento das colunas móveis não zera os compensadores
  // encostados (o trecho antes da coluna do fim é o caso típico),
  // entra a reserva: o resto desse trecho é repartido entre os
  // últimos blocos comuns — o mesmo fechamento do encontro em T
  // no meio — em vez de virar compensador encostado na coluna.
  const compensadoresNoPilar = (
    b: ReturnType<typeof buildCourses>,
    zonas: PilarZona[],
  ): number => {
    let n = 0;
    for (const course of b.courses) {
      for (const seg of course.segments) {
        for (const p of seg.pieces) {
          if (p.kind !== "compensador") continue;
          const end = p.x + p.len;
          // Encostado no começo do pilar (compensador ANTES dele)
          // ou começando no fim do pilar (compensador logo DEPOIS).
          // Só conta nas fiadas em que a coluna do pilar existe —
          // acima dela a parede continua normalmente.
          if (
            zonas.some(
              (z) =>
                course.index < z.fiadas &&
                (Math.abs(end - z.x0) < 0.5 || Math.abs(p.x - z.x1) < 0.5),
            )
          ) {
            n += 1;
          }
        }
      }
    }
    return n;
  };
  // Otimização das zonas: desloca as colunas móveis (nunca as do
  // início/fim da parede) até zerar os compensadores encostados
  // em pilar. `absorver` liga a reserva de fechamento junto ao
  // pilar (o resto do trecho que termina na coluna é repartido
  // entre os últimos blocos comuns).
  const otimizarZonas = (zonasIniciais: PilarZona[], absorver: boolean) => {
    let zonas = zonasIniciais.map((z) => ({ ...z }));
    let b = buildCourses(zonas, absorver);
    for (let pass = 0; pass < 6; pass++) {
      if (compensadoresNoPilar(b, zonas) === 0) break;
      let melhorou = false;
      for (let zi = 0; zi < zonas.length; zi++) {
        const atual = compensadoresNoPilar(b, zonas);
        if (atual === 0) break;
        const z = zonas[zi];
        if (!z) continue;
        const anterior = zonas[zi - 1];
        const proxima = zonas[zi + 1];
        const piso = anterior ? anterior.x1 : 0;
        const teto = proxima ? proxima.x0 : L;
        let melhorDelta = 0;
        let melhorRuim = atual;
        let melhorBuilt: ReturnType<typeof buildCourses> | null = null;
        let melhorZonas: PilarZona[] | null = null;
        const modulo = moduleCm(spec);
        for (let step = -Math.round(modulo * 2); step <= Math.round(modulo * 2); step++) {
          if (step === 0) continue;
          const d = step * 0.5;
          const nx0 = z.x0 + d;
          const nx1 = z.x1 + d;
          if (nx0 < piso - 0.001 || nx1 > teto + 0.001) continue;
          // Coluna do início/fim da parede é fixa: a zona encostada
          // no início nunca anda para a direita (a coluna continua
          // sendo o primeiro elemento, na posição 0, sem nenhuma
          // peça antes dela) e a zona encostada no fim nunca anda
          // para a esquerda (a coluna continua sendo o último
          // elemento, sem nada depois dela).
          if (z.x0 <= 0.001 && d > 0) continue;
          if (z.x1 >= L - 0.001 && d < 0) continue;
          const tentativa = zonas.map((zz, i) =>
            i === zi ? { ...zz, x0: nx0, x1: nx1 } : zz,
          );
          const tb = buildCourses(tentativa, absorver);
          const ruim = compensadoresNoPilar(tb, tentativa);
          // Melhor candidato: menos compensadores encostados em
          // pilar; no empate, o menor deslocamento; persistindo o
          // empate, o deslocamento para a esquerda (o pilar encosta
          // no último bloco do trecho anterior).
          const melhor =
            ruim < melhorRuim ||
            (ruim === melhorRuim &&
              ruim < atual &&
              (Math.abs(d) < Math.abs(melhorDelta) ||
                (Math.abs(d) === Math.abs(melhorDelta) && d < melhorDelta)));
          if (melhor) {
            melhorRuim = ruim;
            melhorDelta = d;
            melhorBuilt = tb;
            melhorZonas = tentativa;
          }
        }
        if (melhorZonas && melhorBuilt && melhorDelta !== 0) {
          zonas = melhorZonas;
          b = melhorBuilt;
          melhorou = true;
        }
      }
      if (!melhorou) break;
    }
    return { zonas, built: b };
  };
  // Fase A: só o deslocamento das colunas móveis, como sempre foi.
  const faseA = otimizarZonas(pilarZonas, false);
  let zonasFinais = faseA.zonas;
  let built = faseA.built;
  // Fase B (reserva): se ainda sobrou compensador encostado em
  // pilar — caso típico: o trecho antes da coluna do fim, que não
  // pode se mover —, repete a otimização com o fechamento por
  // repartição do resto entre os últimos blocos comuns do trecho
  // que termina na coluna, e fica com o resultado melhor.
  if (compensadoresNoPilar(built, zonasFinais) > 0) {
    const faseB = otimizarZonas(zonasFinais, true);
    if (
      compensadoresNoPilar(faseB.built, faseB.zonas) <
      compensadoresNoPilar(built, zonasFinais)
    ) {
      zonasFinais = faseB.zonas;
      built = faseB.built;
    }
  }
  const courses = built.courses;
  const counts = built.counts;
  const compensadores = built.compensadores;
  let amarrTImpar = built.amarrTImpar;
  let amarrTPar = built.amarrTPar;
  let extremosB34 = built.extremosB34;

  // Aplica o fator de área quando os vãos foram só desconto (estimativa).
  if (fatorArea < 1) {
    (Object.keys(counts) as PieceKind[]).forEach((k) => {
      counts[k] = Math.round(counts[k] * fatorArea);
    });
    amarrTImpar = Math.round(amarrTImpar * fatorArea);
    amarrTPar = Math.round(amarrTPar * fatorArea);
    extremosB34 = Math.round(extremosB34 * fatorArea);
  }

  // Graute: cantos/encontros + SEMPRE um ponto em cada extremidade de
  // cada porta e janela (regra do Augusto: as extremidades dos vãos
  // sempre têm graute, sem exceção) + um ponto a cada 1,20 m ao longo
  // da parede. Os pontos das extremidades são protegidos: nunca são
  // removidos, deslocados ou fundidos. Um ponto intermediário que cai
  // dentro de um vão ou a menos de 15 cm de um ponto já existente é
  // descartado, para não contar duas células grauteadas praticamente
  // no mesmo lugar — mas a extremidade do vão fica sempre marcada.
  const grauteXs: number[] = [];
  if (wall.inicioTipo !== "livre") grauteXs.push(spec.blockT / 2);
  if (wall.fimTipo !== "livre") grauteXs.push(L - spec.blockT / 2);
  // Graute também em cada encontro no meio da parede.
  for (const p of meio) grauteXs.push(p);
  // Graute em cada bloco pilar da parede (manual ou do
  // espaçamento): o pilar é grauteado, então o ponto entra como
  // ponto de graute protegido. O ponto é o centro da coluna final
  // do pilar (depois do deslocamento até o limite do módulo), para
  // a linha do graute ficar no meio da coluna desenhada.
  zonasFinais.forEach((z) => grauteXs.push((z.x0 + z.x1) / 2));
  for (const o of vaos) {
    grauteXs.push(o.posCm);
    grauteXs.push(o.posCm + o.larguraCm);
  }
  let grauteIntermediarios = 0;
  for (let x = 120; x < L - EPS; x += 120) {
    if (vaos.some((o) => x > o.posCm && x < o.posCm + o.larguraCm)) continue;
    if (grauteXs.some((gx) => Math.abs(gx - x) < 15)) continue;
    grauteXs.push(x);
    grauteIntermediarios += 1;
  }
  grauteXs.sort((a, b) => a - b);
  // Um único ponto por posição: se dois pontos caem praticamente no
  // mesmo lugar (ex.: extremidade de vão encostada na de outro vão),
  // conta uma célula só — a posição da extremidade é mantida.
  const grauteUnicos: number[] = [];
  for (const x of grauteXs) {
    if (!grauteUnicos.some((gx) => Math.abs(gx - x) < 1)) grauteUnicos.push(x);
  }
  grauteXs.length = 0;
  grauteXs.push(...grauteUnicos);
  const grautePontos = grauteXs.length;
  // Bloco pilar: NÃO entra automaticamente nos cantos e encontros.
  // Vale o bloco pilar do modelo escolhido na parede, nos pontos
  // colocados manualmente e nos pontos gerados pelo espaçamento:
  // um por fiada da coluna em cada ponto — nos pontos com altura
  // própria (manuais, cada um com a sua; do espaçamento, todos com
  // a mesma), a coluna tem as fiadas da altura informada (podendo
  // passar da altura da parede).
  const blocosPilarManuais = pontosPilar
    .filter((p) => p.manual)
    .reduce((a, p) => a + p.fiadas, 0);
  const blocosPilarEspac = pontosPilar
    .filter((p) => !p.manual)
    .reduce((a, p) => a + p.fiadas, 0);
  const blocosPilar = blocosPilarManuais + blocosPilarEspac;
  const celulaM2 = Math.pow(Math.max(4, spec.blockT - 4) / 100, 2);
  // Altura de graute de cada ponto: nos pilares, a altura da coluna
  // (que pode passar da parede); nos demais pontos, a da parede.
  const alturaPorPontoPilar = new Map<number, number>();
  zonasFinais.forEach((z) =>
    alturaPorPontoPilar.set(Math.round((z.x0 + z.x1) / 2), z.alturaM),
  );
  const somaAlturasGraute = grauteUnicos.reduce(
    (a, x) => a + (alturaPorPontoPilar.get(Math.round(x)) ?? alturaRealM),
    0,
  );
  const grauteM3 = somaAlturasGraute * celulaM2;

  // Argamassa de assentamento (estimativa geométrica das juntas).
  const totalPecasBruto = (Object.values(counts) as number[]).reduce(
    (a, b) => a + b,
    0,
  );
  const juntasHorizontais =
    fiadas * wall.comprimentoM * (spec.joint / 100) * (spec.blockT / 100);
  const juntasVerticais =
    totalPecasBruto * (spec.blockH / 100) * (spec.joint / 100) * (spec.blockT / 100) * 0.5;
  const argamassaM3 = (juntasHorizontais + juntasVerticais) * fatorArea;

  // Aço estimado: 1 barra vertical Ø10 mm (0,617 kg/m) por ponto de
  // graute, na altura de cada ponto (a da coluna, nos pilares).
  const acoKg = somaAlturasGraute * 0.617;

  const avisos: string[] = [];
  if (compensadores.length > 0) {
    avisos.push(
      `Comprimento fora do módulo de ${moduleCm(spec)} cm: apareceu compensador de ${compensadores
        .map((v) => v.toFixed(0))
        .join(", ")} cm na primeira fiada. Ajuste o comprimento da parede para o módulo — nunca corte o bloco (regra de ouro: não rasgar a parede).`,
    );
  }
  if (wall.inicioTipo === "L" || wall.fimTipo === "L") {
    avisos.push(
      `Amarração em L do catálogo: bloco especial ${set.amarrLLabel} (${spec.blockT} × ${spec.blockH} × ${set.amarrLLen} cm) em todas as fiadas do canto, com graute, alternando a orientação a cada fiada — nas fiadas ímpares ele corre ao longo desta parede (horizontal, ${set.amarrLLen} cm) e nas pares ao longo da parede perpendicular (vertical), aparecendo nesta parede só pela testa (${spec.blockT} cm).`,
    );
  }
  if (wall.inicioTipo === "livre" || wall.fimTipo === "livre") {
    avisos.push(
      `Extremidade livre: o ${set.amarrEndLabel} (${spec.blockT} × ${spec.blockH} × ${set.amarrEndLen} cm) é sempre o início e o fim da parede — primeira e última peça de cada fiada nas extremidades sem encontro, ao longo da parede.`,
    );
  }
  if (wall.inicioTipo === "T" || wall.fimTipo === "T") {
    avisos.push(
      `Amarração em T do catálogo: ${set.amarrLabel} (${spec.blockT} × ${spec.blockH} × ${set.amarrLen} cm) na 1ª fiada e nas ímpares, SEMPRE NA VERTICAL — orientado ao longo da parede perpendicular, aparecendo nesta parede só pela testa (${spec.blockT} cm) —; ${set.amarrTLabel} (${spec.blockT} × ${spec.blockH} × ${set.amarrTLen} cm) na 2ª fiada e nas pares, na horizontal ao longo da parede, centralizado sobre o ${set.amarrLabel}; com graute no encontro.`,
    );
  }
  if (meio.length > 0) {
    avisos.push(
      `Encontro em T no meio da parede aos ${meio
        .map((p) => `${p} cm`)
        .join(", ")} do início: amarração em T do catálogo (${set.amarrLabel} na 1ª fiada e nas ímpares, SEMPRE NA VERTICAL: só a testa dele, com ${spec.blockT} cm, fecha no ponto do encontro — o bloco é contado no seu tamanho real de ${set.amarrLen} cm, sem esticar; ${set.amarrTLabel} — ${spec.blockT} × ${spec.blockH} × ${set.amarrTLen} cm — na 2ª fiada e nas pares, em peça única atravessando o ponto do encontro e CENTRALIZADA sobre a testa do ${set.amarrLabel} da fiada ímpar, com o mesmo ponto central), com graute no ponto do encontro.`,
    );
  }
  if (pilaresManuaisIn.filter((p) => !atMeio(p.posCm)).length > 0) {
    const lista = pilaresManuaisIn
      .filter((p) => !atMeio(p.posCm))
      .map((p) => pilarPosDesc(p, spec, fiadas))
      .join(", ");
    avisos.push(
      `Bloco pilar colocado manualmente aos ${lista} do início: ${pilarLabel(wall.pilarModelo)} cm (modelo escolhido na parede), um por fiada da coluna em cada ponto, com graute no ponto. A posição 0 é o início da parede: o muro já começa com o pilar. Pilar com altura própria (em metros ou em fiadas) segue a altura informada, podendo passar da altura da parede — como no mini muro baixo com pilares mais altos de uma varanda; se a coluna ficar mais baixa que a parede, a parede continua por cima dela. No local do pilar fica só a coluna do pilar, separada da parede: os blocos da parede param antes dele e a parede continua depois, sem bloco da parede no trecho do pilar. Entre o pilar e a parede não entra compensador nem espaçador, nem antes nem depois: a parede modula normalmente, com blocos inteiros e meios blocos, e o pilar encosta direto neles dos dois lados — se preciso, a posição do pilar é deslocada até o limite do módulo para encostar no último bloco, sem resto nenhum entre o pilar e a parede. Pilar no início da parede nunca se move: a coluna é sempre o primeiro elemento, na posição 0, sem nenhuma peça antes dela — nem B34, nem espaçador, nem compensador — e a modulação da parede começa depois do pilar; pilar no fim da parede é sempre o último elemento, sem nada depois dele. Cantos e encontros não ganham bloco pilar automático.`,
    );
  }
  if (wall.pilarEspacamentoM != null && wall.pilarEspacamentoM > 0) {
    if (pilaresEspac.length > 0) {
      const alturaEspac = pilarAlturaDesc(
        {
          alturaModo: wall.pilarEspacAlturaModo,
          alturaValor: wall.pilarEspacAlturaValor,
        },
        spec,
        fiadas,
      );
      avisos.push(
        `Pilares pelo espaçamento de ${wall.pilarEspacamentoM
          .toFixed(2)
          .replace(".", ",")} m: pontos aos ${pilaresEspac
          .map((p) => `${p} cm`)
          .join(", ")} do início — ${pilarLabel(wall.pilarModelo)} cm (modelo escolhido na parede), um por fiada da coluna em cada ponto, com graute no ponto.${
          alturaEspac
            ? ` Todos os pilares do espaçamento têm altura própria: ${alturaEspac} — podendo passar da altura da parede, como nos pilares de uma varanda; se a coluna ficar mais baixa que a parede, a parede continua por cima dela.`
            : ""
        } No local de cada pilar fica só a coluna do pilar, separada da parede: os blocos param antes dele e a parede continua depois, sem bloco da parede no trecho do pilar. Entre o pilar e a parede não entra compensador nem espaçador, nem antes nem depois: a parede modula normalmente, com blocos inteiros e meios blocos, e o pilar encosta direto neles dos dois lados — se preciso, a posição do pilar é deslocada até o limite do módulo para encostar no último bloco, sem resto nenhum entre o pilar e a parede.`,
      );
    } else {
      avisos.push(
        `Espaçamento de pilar de ${wall.pilarEspacamentoM
          .toFixed(2)
          .replace(".", ",")} m informado, mas nenhum ponto caiu dentro da parede (ou todos caíram em vãos/encontros): nenhum pilar foi gerado pelo espaçamento.`,
      );
    }
  }
  if (wall.divisa && wall.vaos.length > 0) {
    avisos.push("Parede de divisa: portas e janelas foram ignoradas na modulação.");
  }
  if (fatorArea < 1) {
    avisos.push(
      "Vãos lançados só como desconto de área: as quantidades desta parede são estimativas proporcionais. Detalhe os vãos para a paginação exata.",
    );
  }
  if (vaos.length > 0) {
    avisos.push(
      "Graute sempre nas duas extremidades de cada porta e janela, além de canaleta na verga (e na contraverga das janelas).",
    );
  }
  if (grauteIntermediarios > 0) {
    avisos.push(
      `Pontos de graute a cada 1,20 m ao longo da parede: ${grauteIntermediarios} ${
        grauteIntermediarios === 1 ? "ponto intermediário" : "pontos intermediários"
      }, além dos cantos, encontros e extremidades de portas e janelas.`,
    );
  }
  const corridaDesc: string[] = [];
  if (fiadas >= 5) corridaDesc.push("na 5ª fiada");
  if (fiadas >= 11) corridaDesc.push("na 11ª fiada");
  if (corridaDesc.length > 0) {
    avisos.push(
      `Canaleta corrida em toda a parede ${corridaDesc.join(" e ")}, além da cinta do topo. Nessas fiadas a canaleta passa corrida pelos encontros, sem bloco de amarração (B34/B54).`,
    );
  }

  return {
    fiadas,
    alturaRealM,
    areaBrutaM2: areaBruta,
    areaLiquidaM2: areaLiquida,
    courses,
    counts,
    amarrTImpar,
    amarrTPar,
    extremosB34,
    totalPecas: totalPecasBruto,
    pilarModelo: wall.pilarModelo,
    pilarManualXs: pilaresManuais,
    pilarEspacXs: pilaresEspac,
    pilarXs: pontosPilar.map((p) => p.posCm),
    pilarZonas: zonasFinais,
    blocosPilarManuais,
    blocosPilarEspac,
    blocosPilar,
    grauteXs,
    grautePontos,
    grauteM3,
    argamassaM3,
    acoKg,
    avisos,
    compensadoresCm: compensadores,
  };
}

export interface ProjectTotals {
  paredes: number;
  comprimentoTotalM: number;
  areaLiquidaM2: number;
  counts: Record<PieceKind, number>;
  /** Amarração em T separada: 1ª fiada/ímpares e 2ª fiada/pares. */
  amarrTImpar: number;
  amarrTPar: number;
  /** Peças B34 de extremidade livre (início e fim de parede). */
  extremosB34: number;
  blocosSemPerda: number;
  blocosComPerda: number;
  canaletasComPerda: number;
  blocosPilar: number;
  /** Blocos pilar por modelo escolhido nas paredes (sem perda). */
  pilarPorModelo: Record<PilarModelo, number>;
  blocosPilarComPerda: number;
  grautePontos: number;
  grauteM3: number;
  argamassaM3: number;
  acoKg: number;
}

export function projectTotals(
  mods: WallModulation[],
  walls: WallInput[],
  perdaPct: number,
): ProjectTotals {
  const counts: Record<PieceKind, number> = {
    inteiro: 0,
    meio: 0,
    amarrL: 0,
    amarrT: 0,
    amarrEnd: 0,
    canaleta: 0,
    compensador: 0,
  };
  let area = 0;
  let blocosPilar = 0;
  const pilarPorModelo: Record<PilarModelo, number> = {
    "19x19": 0,
    "19x29": 0,
    "19x39": 0,
  };
  let grautePontos = 0;
  let grauteM3 = 0;
  let argamassaM3 = 0;
  let acoKg = 0;
  let amarrTImpar = 0;
  let amarrTPar = 0;
  let extremosB34 = 0;
  mods.forEach((m) => {
    (Object.keys(counts) as PieceKind[]).forEach((k) => {
      counts[k] += m.counts[k];
    });
    amarrTImpar += m.amarrTImpar;
    amarrTPar += m.amarrTPar;
    extremosB34 += m.extremosB34;
    area += m.areaLiquidaM2;
    blocosPilar += m.blocosPilar;
    pilarPorModelo[m.pilarModelo] += m.blocosPilar;
    grautePontos += m.grautePontos;
    grauteM3 += m.grauteM3;
    argamassaM3 += m.argamassaM3;
    acoKg += m.acoKg;
  });
  const blocos =
    counts.inteiro +
    counts.meio +
    counts.amarrL +
    counts.amarrT +
    counts.amarrEnd +
    counts.compensador;
  const fator = 1 + perdaPct / 100;
  return {
    paredes: walls.length,
    comprimentoTotalM: walls.reduce((a, w) => a + w.comprimentoM, 0),
    areaLiquidaM2: area,
    counts,
    amarrTImpar,
    amarrTPar,
    extremosB34,
    blocosSemPerda: blocos,
    blocosComPerda: Math.ceil(blocos * fator),
    canaletasComPerda: Math.ceil(counts.canaleta * fator),
    blocosPilar,
    pilarPorModelo,
    blocosPilarComPerda: Math.ceil(blocosPilar * fator),
    grautePontos,
    grauteM3,
    argamassaM3,
    acoKg,
  };
}

/**
 * Nomes das peças para exibição, com as dimensões do catálogo
 * (espessura × altura × comprimento, na linha escolhida do projeto).
 */
export function pieceLabels(spec: BlockSpec): Record<PieceKind, string> {
  const set = pieceSet(spec);
  const dim = (len: number) => `${spec.blockT} × ${spec.blockH} × ${len} cm`;
  return {
    inteiro: `${set.inteiroLabel} (inteiro) — ${dim(set.inteiroLen)}`,
    meio: `${set.meioLabel} (meio bloco) — ${dim(set.meioLen)}`,
    amarrL: `${set.amarrLLabel} (amarração L — em todas as fiadas, alternando horizontal e vertical a cada fiada) — ${dim(set.amarrLLen)}`,
    amarrEnd: `${set.amarrEndLabel} (início e fim de parede — extremidade livre, em todas as fiadas) — ${dim(set.amarrEndLen)}`,
    amarrT: `${set.amarrLabel}/${set.amarrTLabel} (amarração T: ${set.amarrLabel} na 1ª fiada, sempre na vertical — só a testa de ${spec.blockT} cm nesta parede —, ${set.amarrTLabel} na 2ª, horizontal e centralizado sobre ele) — ${dim(set.amarrLen)} / ${dim(set.amarrTLen)}`,
    canaleta: `${set.canaletaLabel} — ${dim(set.inteiroLen)}`,
    compensador: "Compensador (fora do módulo)",
  };
}

/**
 * Rótulos da amarração em T separados por fiada, com as dimensões do
 * catálogo na linha do projeto: a 1ª fiada (e as ímpares) usa o bloco
 * curto — 14 × 19 × 34 cm na família 39 — SEMPRE NA VERTICAL (na
 * elevação ele aparece só pela testa, com a espessura da parede), e
 * a 2ª fiada (e as pares) usa o bloco longo — 14 × 19 × 54 cm na
 * família 39 — na horizontal, centralizado sobre o bloco curto.
 */
export function tieCourseLabels(spec: BlockSpec): { impar: string; par: string } {
  const set = pieceSet(spec);
  const dim = (len: number) => `${spec.blockT} × ${spec.blockH} × ${len} cm`;
  return {
    impar: `${set.amarrLabel} (amarração T — 1ª fiada e ímpares, sempre na vertical: nesta parede só a testa de ${spec.blockT} cm) — ${dim(set.amarrLen)}`,
    par: `${set.amarrTLabel} (amarração T — 2ª fiada e pares, horizontal, centralizado sobre o ${set.amarrLabel}) — ${dim(set.amarrTLen)}`,
  };
}

export interface CountRow {
  label: string;
  count: number;
}

/**
 * Linhas de contagem para as tabelas (parede, projeto e relatório):
 * a amarração em T aparece separada por fiada — bloco curto na
 * 1ª/ímpares e bloco longo na 2ª/pares — em vez de um total único.
 */
export function countRows(
  src: {
    counts: Record<PieceKind, number>;
    amarrTImpar: number;
    amarrTPar: number;
    extremosB34: number;
  },
  spec: BlockSpec,
): CountRow[] {
  const labels = pieceLabels(spec);
  const tie = tieCourseLabels(spec);
  return [
    { label: labels.inteiro, count: src.counts.inteiro },
    { label: labels.meio, count: src.counts.meio },
    { label: labels.amarrL, count: src.counts.amarrL },
    { label: labels.amarrEnd, count: src.extremosB34 },
    { label: tie.impar, count: src.amarrTImpar },
    { label: tie.par, count: src.amarrTPar },
    { label: labels.canaleta, count: src.counts.canaleta },
    { label: labels.compensador, count: src.counts.compensador },
  ];
}
