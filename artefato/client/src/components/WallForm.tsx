import { useState } from "react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../../server/src/actions";
import {
PILAR_MODELOS,
pilarLenCm,
type ConnType,
type OpeningInput,
type PilarAlturaModo,
type PilarInput,
type PilarModelo,
} from "../lib/modulation";

const FIELDS = actionFields<typeof Actions>();

export interface WallDraft {
  name: string;
  lengthM: number;
  heightM: number | null;
  openingsArea: number;
  boundary: boolean;
  startConn: ConnType;
  endConn: ConnType;
  openings: OpeningInput[];
  /** Encontros em T no meio da parede (posição em cm a partir do início). */
  midConns: { posCm: number }[];
  /** Blocos pilar colocados manualmente (posição e altura própria de cada um). */
  pilares: PilarInput[];
  /** Modelo do bloco pilar da parede: 19x19, 19x29 ou 19x39. */
  pilarModel: PilarModelo;
  /** Pilares automáticos: um a cada X m (muros). null = sem espaçamento. */
  pilarSpacingM: number | null;
  /** Altura dos pilares do espaçamento: a da parede ou uma altura própria para todos eles. */
  pilarSpacingAlturaModo: PilarAlturaModo;
  /** Metros (modo "metros") ou nº de fiadas (modo "fiadas"); null no modo "parede". */
  pilarSpacingAlturaValor: number | null;
  geom: { x1: number; y1: number; x2: number; y2: number } | null;
}

interface OpeningDraft {
  tipo: "porta" | "janela";
  largura: string;
  altura: string;
  peitoril: string;
  pos: string;
}

const inputCls =
  "w-full rounded-lg border border-[var(--border)] bg-[#0b1626] px-3 py-2 text-[var(--text)]";
const labelCls = "mb-1 block text-xs text-[var(--dim)]";

function toOpeningDraft(o: OpeningInput): OpeningDraft {
  return {
    tipo: o.tipo,
    largura: String(o.larguraCm),
    altura: String(o.alturaCm),
    peitoril: String(o.peitorilCm),
    pos: String(o.posCm),
  };
}

interface PilarDraft {
  pos: string;
  modo: PilarAlturaModo;
  valor: string;
  /** true quando o ponto veio do espaçamento ("Pilar a cada X m"):
   *  ele entra na lista de pontos manuais e passa a ser ajustado
   *  um por um, como qualquer ponto manual. */
  doEspacamento?: boolean;
}

/**
 * Posições (cm) dos pilares que um espaçamento gera numa parede —
 * as mesmas regras do motor de modulação: um ponto a cada passo a
 * partir do início, pulando pontos que já têm pilar, que caem num
 * encontro no meio, dentro de um vão ou com a coluna do pilar sobre
 * um vão. Usado para transformar os pontos do espaçamento em
 * pontos manuais na lista, onde cada um ganha posição e altura
 * próprias e pode ser removido.
 */
function pontosDoEspacamento(
  lengthCm: number,
  stepCm: number,
  existentesCm: number[],
  vaos: { posCm: number; larguraCm: number }[],
  meiosCm: number[],
  pilarHalfCm: number,
): number[] {
  const pts: number[] = [];
  if (!(stepCm > 0) || !(lengthCm > 0)) return pts;
  for (let x = stepCm; x < lengthCm - 0.5; x += stepCm) {
    const p = Math.round(x);
    if (existentesCm.some((e) => Math.abs(e - p) < 1)) continue;
    if (meiosCm.some((m) => Math.abs(m - p) < 1)) continue;
    if (vaos.some((o) => p > o.posCm && p < o.posCm + o.larguraCm)) continue;
    const zx0 = Math.max(0, p - pilarHalfCm);
    const zx1 = Math.min(lengthCm, p + pilarHalfCm);
    if (
      vaos.some((o) => zx0 < o.posCm + o.larguraCm - 0.5 && zx1 > o.posCm + 0.5)
    ) {
      continue;
    }
    pts.push(p);
  }
  return pts;
}

export function WallForm({
  initial,
  saving,
  error,
  coursePitchCm,
  onSubmit,
  onCancel,
}: {
  initial: WallDraft | null;
  saving: boolean;
  error: string | null;
  /** Altura de uma fiada (bloco + junta, cm) do projeto — para mostrar a altura do pilar convertida em fiadas. */
  coursePitchCm?: number;
  onSubmit: (draft: WallDraft) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [length, setLength] = useState(initial ? String(initial.lengthM) : "");
  const [height, setHeight] = useState(
    initial?.heightM != null ? String(initial.heightM) : "",
  );
  const [openingsArea, setOpeningsArea] = useState(
    initial ? String(initial.openingsArea) : "0",
  );
  const [boundary, setBoundary] = useState(initial?.boundary ?? false);
  const [startConn, setStartConn] = useState<ConnType>(initial?.startConn ?? "livre");
  const [endConn, setEndConn] = useState<ConnType>(initial?.endConn ?? "livre");
  const [openings, setOpenings] = useState<OpeningDraft[]>(
    initial?.openings.map(toOpeningDraft) ?? [],
  );
  const [midConns, setMidConns] = useState<{ pos: string }[]>(
    initial?.midConns.map((m) => ({ pos: String(m.posCm) })) ?? [],
  );
  const [pilares, setPilares] = useState<PilarDraft[]>(() => {
    const base: PilarDraft[] =
      initial?.pilares.map((p) => ({
        pos: String(p.posCm),
        modo: p.alturaModo,
        valor: p.alturaValor != null ? String(p.alturaValor) : "",
      })) ?? [];
    // Parede salva com espaçamento: os pontos que ele gera entram
    // na lista de pontos manuais (com a altura do espaçamento em
    // cada um), para serem ajustados um por um — posição, altura
    // e remoção. Ao salvar, eles ficam como pontos manuais.
    if (initial?.pilarSpacingM != null) {
      const pts = pontosDoEspacamento(
        initial.lengthM * 100,
        Math.round(initial.pilarSpacingM * 100),
        base.map((p) => Number(p.pos)),
        initial.openings,
        initial.midConns.map((m) => m.posCm),
        pilarLenCm(initial.pilarModel) / 2,
      );
      for (const p of pts) {
        base.push({
          pos: String(p),
          modo: initial.pilarSpacingAlturaModo,
          valor:
            initial.pilarSpacingAlturaValor != null
              ? String(initial.pilarSpacingAlturaValor)
              : "",
          doEspacamento: true,
        });
      }
      base.sort((a, b) => Number(a.pos) - Number(b.pos));
    }
    return base;
  });
  const [pilarModel, setPilarModel] = useState<PilarModelo>(
    initial?.pilarModel ?? "19x39",
  );
  // O espaçamento virou um gerador de pontos: os pontos entram na
  // lista de pontos manuais e o campo volta a ficar vazio.
  const [pilarSpacing, setPilarSpacing] = useState("");
  const [spacingAlturaModo, setSpacingAlturaModo] =
    useState<PilarAlturaModo>("parede");
  const [spacingAlturaValor, setSpacingAlturaValor] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const num = (s: string) => {
    const v = Number(s.replace(",", "."));
    return Number.isFinite(v) ? v : NaN;
  };
  const lengthCmOf = (value: string) => {
    const lm = num(value);
    return Number.isFinite(lm) && lm >= 0.1 && lm <= 200 ? lm * 100 : null;
  };
  const isPosAt = (pos: string, targetCm: number | null) =>
    targetCm != null && Math.abs(num(pos) - targetCm) < 0.01;
  const formatCm = (cm: number) => String(Math.round(cm * 100) / 100);
  const currentLengthCm = lengthCmOf(length);
  const hasEndPilar = pilares.some((p) => isPosAt(p.pos, currentLengthCm));

  /**
   * Gera os pontos do espaçamento informado e coloca todos na
   * lista de pontos manuais, cada um com a altura inicial do
   * espaçamento — depois cada ponto é ajustado um por um (posição
   * e altura) ou removido, como qualquer ponto manual.
   */
  function gerarPontosDoEspacamento() {
    const lm = num(length);
    if (!(lm >= 0.1) || lm > 200) {
      setLocalError(
        "Informe o comprimento da parede (em metros) antes de gerar os pontos do espaçamento.",
      );
      return;
    }
    const sp = num(pilarSpacing);
    if (!(sp >= 0.5) || sp > 100) {
      setLocalError(
        "O espaçamento dos pilares vai de 0,5 m a 100 m (ex.: 2,5 para um pilar a cada 2,5 m).",
      );
      return;
    }
    if (spacingAlturaModo === "metros") {
      const v = num(spacingAlturaValor);
      if (!(v >= 0.2) || v > 30) {
        setLocalError(
          "A altura inicial dos pilares do espaçamento em metros vai de 0,20 m a 30 m. Confira o valor (ex.: 2,80).",
        );
        return;
      }
    }
    if (spacingAlturaModo === "fiadas") {
      const v = num(spacingAlturaValor);
      if (!(v >= 1) || v > 500 || Math.abs(v - Math.round(v)) > 0.001) {
        setLocalError(
          "A altura inicial dos pilares do espaçamento em fiadas é um número inteiro de 1 a 500 fiadas (ex.: 14).",
        );
        return;
      }
    }
    const vaos = boundary
      ? []
      : openings
          .map((o) => ({ posCm: num(o.pos), larguraCm: num(o.largura) }))
          .filter(
            (o) => Number.isFinite(o.posCm) && Number.isFinite(o.larguraCm),
          );
    const pts = pontosDoEspacamento(
      lm * 100,
      Math.round(sp * 100),
      pilares.map((p) => num(p.pos)),
      vaos,
      midConns.map((m) => num(m.pos)).filter((v) => Number.isFinite(v)),
      pilarLenCm(pilarModel) / 2,
    );
    if (pts.length === 0) {
      setLocalError(
        "Com esse espaçamento, nenhum ponto novo entra nesta parede: já há pilar nesses pontos, ou eles caem em vãos ou encontros.",
      );
      return;
    }
    setPilares((prev) =>
      [
        ...prev,
        ...pts.map((p) => ({
          pos: String(p),
          modo: spacingAlturaModo,
          valor: spacingAlturaModo === "parede" ? "" : spacingAlturaValor,
          doEspacamento: true,
        })),
      ].sort((a, b) => num(a.pos) - num(b.pos)),
    );
    setPilarSpacing("");
    setSpacingAlturaModo("parede");
    setSpacingAlturaValor("");
    setLocalError(null);
  }

  function submit() {
    const lengthM = num(length);
    if (!name.trim()) {
      setLocalError("Dê um nome para a parede (ex.: Parede da sala).");
      return;
    }
    // Os limites abaixo são os mesmos do salvamento: sem eles, um
    // valor fora da faixa (ex.: comprimento digitado em cm) passava
    // no formulário e o salvamento falhava sem explicação.
    if (!(lengthM >= 0.1) || lengthM > 200) {
      setLocalError(
        "O comprimento da parede vai de 0,10 m a 200 m. Confira se você digitou em metros (ex.: 8,10), e não em centímetros.",
      );
      return;
    }
    const heightM = height.trim() === "" ? null : num(height);
    if (height.trim() !== "" && !(heightM != null && heightM >= 0.2 && heightM <= 30)) {
      setLocalError("A altura específica vai de 0,20 m a 30 m. Confira se você digitou em metros.");
      return;
    }
    const openingsAreaV = num(openingsArea);
    if (!(openingsAreaV >= 0) || openingsAreaV > 1000) {
      setLocalError("O desconto de vãos simples vai de 0 a 1000 m².");
      return;
    }
    // Espaçamento ainda preenchido ao salvar (sem clicar em
    // "Gerar pontos"): valida aqui e gera os pontos mais abaixo,
    // direto na lista de pontos manuais, com a altura inicial
    // informada. O espaçamento em si não é mais salvo como grupo:
    // cada ponto vira um ponto manual individual.
    let pendEspacM: number | null = null;
    let pendEspacModo: PilarAlturaModo = "parede";
    let pendEspacValor: number | null = null;
    if (pilarSpacing.trim() !== "") {
      const sp = num(pilarSpacing);
      if (!(sp >= 0.5) || sp > 100) {
        setLocalError(
          "O espaçamento dos pilares vai de 0,5 m a 100 m (ex.: 3 para um pilar a cada 3 m).",
        );
        return;
      }
      pendEspacM = sp;
      if (spacingAlturaModo === "metros") {
        const v = num(spacingAlturaValor);
        if (!(v >= 0.2) || v > 30) {
          setLocalError(
            "A altura inicial dos pilares do espaçamento em metros vai de 0,20 m a 30 m. Confira o valor (ex.: 2,80).",
          );
          return;
        }
        pendEspacModo = "metros";
        pendEspacValor = v;
      } else if (spacingAlturaModo === "fiadas") {
        const v = num(spacingAlturaValor);
        if (!(v >= 1) || v > 500 || Math.abs(v - Math.round(v)) > 0.001) {
          setLocalError(
            "A altura inicial dos pilares do espaçamento em fiadas é um número inteiro de 1 a 500 fiadas (ex.: 14).",
          );
          return;
        }
        pendEspacModo = "fiadas";
        pendEspacValor = Math.round(v);
      }
    }
    const parsed: OpeningInput[] = [];
    if (!boundary) {
      for (const o of openings) {
        const larguraCm = num(o.largura);
        const alturaCm = num(o.altura);
        const peitorilCm = o.tipo === "janela" ? num(o.peitoril) : 0;
        const posCm = num(o.pos);
        if (
          !(larguraCm >= 10) || larguraCm > 1000 ||
          !(alturaCm >= 10) || alturaCm > 1000 ||
          !(posCm >= 0) || posCm > 100000 ||
          (o.tipo === "janela" && (!(peitorilCm >= 0) || peitorilCm > 1000))
        ) {
          setLocalError(
            "Confira os vãos: largura e altura de 10 a 1000 cm, peitoril de 0 a 1000 cm e posição em centímetros a partir do início da parede.",
          );
          return;
        }
        if (posCm + larguraCm > lengthM * 100 + 0.5) {
          setLocalError("Um vão ultrapassa o fim da parede. Confira a posição e a largura.");
          return;
        }
        parsed.push({
          tipo: o.tipo,
          larguraCm,
          alturaCm,
          peitorilCm: Number.isFinite(peitorilCm) ? peitorilCm : 0,
          posCm,
        });
      }
    }
    const parsedMid: { posCm: number }[] = [];
    for (const m of midConns) {
      const posCm = num(m.pos);
      if (!(posCm > 0) || posCm >= lengthM * 100) {
        setLocalError(
          "Confira os encontros no meio: a posição (cm, a partir do início da parede) precisa estar dentro da parede.",
        );
        return;
      }
      if (parsedMid.some((p) => Math.abs(p.posCm - posCm) < 1)) {
        setLocalError("Há dois encontros no meio praticamente no mesmo ponto. Deixe um só.");
        return;
      }
      if (parsed.some((o) => posCm > o.posCm && posCm < o.posCm + o.larguraCm)) {
        setLocalError("Um encontro no meio cai dentro de uma porta ou janela. Mova o encontro ou o vão.");
        return;
      }
      parsedMid.push({ posCm });
    }
    const parsedPilares: PilarInput[] = [];
    for (const p of pilares) {
      const posCm = num(p.pos);
      // Posição 0 é o início da parede (o muro começa com o pilar) e
      // a posição igual ao comprimento é o fim da parede.
      if (!(posCm >= 0) || posCm > lengthM * 100 + 0.5) {
        setLocalError(
          "Confira os blocos pilar manuais: a posição vai de 0 (início da parede) até o comprimento da parede, em cm a partir do início.",
        );
        return;
      }
      if (parsedPilares.some((q) => Math.abs(q.posCm - posCm) < 1)) {
        setLocalError("Há dois blocos pilar manuais praticamente no mesmo ponto. Deixe um só.");
        return;
      }
      if (parsedMid.some((m) => Math.abs(m.posCm - posCm) < 1)) {
        setLocalError(
          "Já existe bloco pilar no encontro em T deste ponto. Remova o pilar manual ou mova a posição.",
        );
        return;
      }
      let alturaValor: number | null = null;
      if (p.modo === "metros") {
        const v = num(p.valor);
        if (!(v >= 0.2) || v > 30) {
          setLocalError(
            "A altura do pilar em metros vai de 0,20 m a 30 m. Confira o valor (ex.: 2,80).",
          );
          return;
        }
        alturaValor = v;
      } else if (p.modo === "fiadas") {
        const v = num(p.valor);
        if (!(v >= 1) || v > 500 || Math.abs(v - Math.round(v)) > 0.001) {
          setLocalError(
            "A altura do pilar em fiadas é um número inteiro de 1 a 500 fiadas (ex.: 14).",
          );
          return;
        }
        alturaValor = Math.round(v);
      }
      // A coluna do pilar (o trecho que ela ocupa) não pode cair
      // dentro de uma porta ou janela.
      const half = pilarLenCm(pilarModel) / 2;
      const zx0 = Math.max(0, posCm - half);
      const zx1 = Math.min(lengthM * 100, posCm + half);
      if (
        parsed.some(
          (o) => zx0 < o.posCm + o.larguraCm - 0.5 && zx1 > o.posCm + 0.5,
        )
      ) {
        setLocalError(
          "A coluna de um bloco pilar cai dentro de uma porta ou janela. Mova o pilar ou o vão.",
        );
        return;
      }
      parsedPilares.push({ posCm, alturaModo: p.modo, alturaValor });
    }
    // Espaçamento preenchido ao salvar: gera os pontos agora, como
    // pontos manuais individuais com a altura inicial informada.
    if (pendEspacM != null) {
      const pts = pontosDoEspacamento(
        lengthM * 100,
        Math.round(pendEspacM * 100),
        parsedPilares.map((p) => p.posCm),
        parsed,
        parsedMid.map((m) => m.posCm),
        pilarLenCm(pilarModel) / 2,
      );
      for (const p of pts) {
        parsedPilares.push({
          posCm: p,
          alturaModo: pendEspacModo,
          alturaValor: pendEspacValor,
        });
      }
      parsedPilares.sort((a, b) => a.posCm - b.posCm);
    }
    setLocalError(null);
    onSubmit({
      name: name.trim(),
      lengthM,
      heightM,
      openingsArea: openingsAreaV,
      boundary,
      startConn,
      endConn,
      openings: parsed,
      midConns: parsedMid,
      pilares: parsedPilares,
      pilarModel,
      // Os pontos do espaçamento já entraram como pontos manuais:
      // não sobra espaçamento em grupo para salvar.
      pilarSpacingM: null,
      pilarSpacingAlturaModo: "parede",
      pilarSpacingAlturaValor: null,
      geom: initial?.geom ?? null,
    });
  }

  return (
    <div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="wf-name">Identificação</label>
          <input
            id="wf-name"
            className={inputCls}
            {...FIELDS.addWall.wall.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Parede sala"
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="wf-length">Comprimento (m)</label>
          <input
            id="wf-length"
            className={inputCls}
            type="number"
            {...FIELDS.addWall.wall.lengthM}
            value={length}
            onChange={(e) => setLength(e.target.value)}
            placeholder="Ex.: 4,25"
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="wf-height">Altura específica (m, opcional)</label>
          <input
            id="wf-height"
            className={inputCls}
            type="number"
            {...FIELDS.addWall.wall.heightM}
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            placeholder="Usar altura geral"
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="wf-open">Desconto de vãos simples (m²)</label>
          <input
            id="wf-open"
            className={inputCls}
            type="number"
            {...FIELDS.addWall.wall.openingsArea}
            value={openingsArea}
            onChange={(e) => setOpeningsArea(e.target.value)}
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="wf-start">Encontro no início</label>
          <select
            id="wf-start"
            className={inputCls}
            value={startConn}
            onChange={(e) => setStartConn(e.target.value as ConnType)}
          >
            <option value="livre">Livre (sem encontro)</option>
            <option value="L">Canto em L</option>
            <option value="T">Encontro em T</option>
          </select>
        </div>
        <div>
          <label className={labelCls} htmlFor="wf-end">Encontro no fim</label>
          <select
            id="wf-end"
            className={inputCls}
            value={endConn}
            onChange={(e) => setEndConn(e.target.value as ConnType)}
          >
            <option value="livre">Livre (sem encontro)</option>
            <option value="L">Canto em L</option>
            <option value="T">Encontro em T</option>
          </select>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-semibold">Encontros no meio da parede (em T)</span>
          <button
            type="button"
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1.5 text-sm font-semibold"
            onClick={() => {
              const lm = num(length);
              const def =
                Number.isFinite(lm) && lm > 0 ? String(Math.round(lm * 50)) : "200";
              setMidConns((prev) => [...prev, { pos: def }]);
            }}
          >
            + Adicionar encontro
          </button>
        </div>
        {midConns.length === 0 && (
          <p className="text-sm text-[var(--dim)]">
            Sem encontro no meio. Se outra parede chega no meio desta, adicione o
            encontro com a posição em cm a partir do início da parede: entra a
            amarração em T do catálogo, com graute no ponto.
          </p>
        )}
        {midConns.map((m, i) => (
          <div
            key={i}
            className="mb-2 grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3"
          >
            <div>
              <label className={labelCls} htmlFor={`mid-pos-${i}`}>
                Posição do encontro (cm)
              </label>
              <input
                id={`mid-pos-${i}`}
                className={inputCls}
                type="number"
                {...FIELDS.addWall.wall.midConns.posCm}
                value={m.pos}
                onChange={(e) =>
                  setMidConns((prev) =>
                    prev.map((p, j) => (j === i ? { pos: e.target.value } : p)),
                  )
                }
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                aria-label={`Remover encontro no meio ${i + 1}`}
                className="w-full rounded-lg border border-[var(--border)] bg-[#0b1626] px-3 py-2 text-sm font-semibold text-[var(--red)]"
                onClick={() => setMidConns((prev) => prev.filter((_, j) => j !== i))}
              >
                Remover
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <span className="text-sm font-semibold">Blocos pilar</span>
        <p className="mb-2 mt-1 text-sm text-[var(--dim)]">
          Cantos e encontros não ganham bloco pilar automaticamente: o
          bloco pilar só entra nos pontos manuais abaixo e nos pontos
          do espaçamento. Um bloco pilar por fiada da coluna em cada
          ponto, com graute, marcado em violeta com “P” nos desenhos.
          No local do pilar fica só a coluna do pilar, separada: os
          blocos da parede param antes dele e a parede continua depois,
          sem bloco da parede no trecho do pilar. Cada pilar manual
          pode ter altura própria, em metros ou em fiadas, podendo
          passar da altura da parede — por exemplo, um mini muro de
          1 m com pilares mais altos, como numa varanda. Os pontos
          gerados pelo espaçamento (“Pilar a cada X m”) entram na
          lista de pontos manuais abaixo, cada um com a sua posição
          e a sua altura: dá para ajustar um por um, ou remover um
          deles, como qualquer ponto manual.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="wf-pilar-model">
              Modelo do bloco pilar
            </label>
            <select
              id="wf-pilar-model"
              className={inputCls}
              value={pilarModel}
              onChange={(e) => setPilarModel(e.target.value as PilarModelo)}
            >
              {PILAR_MODELOS.map((m) => (
                <option key={m.id} value={m.id}>
                  Bloco pilar 19 × 19 × {m.comprimentoCm} cm
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="wf-pilar-spacing">
              Pilar a cada (m) — para muros, opcional
            </label>
            <input
              id="wf-pilar-spacing"
              className={inputCls}
              type="number"
              {...FIELDS.addWall.wall.pilarSpacingM}
              value={pilarSpacing}
              onChange={(e) => setPilarSpacing(e.target.value)}
              placeholder="Ex.: 3 (vazio = sem espaçamento)"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="wf-pilar-spacing-modo">
              Altura inicial dos pilares do espaçamento
            </label>
            <select
              id="wf-pilar-spacing-modo"
              className={inputCls}
              value={spacingAlturaModo}
              onChange={(e) =>
                setSpacingAlturaModo(e.target.value as PilarAlturaModo)
              }
            >
              <option value="parede">Altura da parede</option>
              <option value="metros">Altura em metros</option>
              <option value="fiadas">Altura em fiadas</option>
            </select>
          </div>
          {spacingAlturaModo !== "parede" && (
            <div>
              <label className={labelCls} htmlFor="wf-pilar-spacing-valor">
                {spacingAlturaModo === "metros"
                  ? "Altura inicial dos pilares do espaçamento (m)"
                  : "Nº de fiadas inicial dos pilares do espaçamento"}
              </label>
              <input
                id="wf-pilar-spacing-valor"
                className={inputCls}
                type="number"
                {...FIELDS.addWall.wall.pilarSpacingAlturaValor}
                value={spacingAlturaValor}
                onChange={(e) => setSpacingAlturaValor(e.target.value)}
                placeholder={spacingAlturaModo === "metros" ? "Ex.: 2,80" : "Ex.: 14"}
              />
            </div>
          )}
        </div>
        {spacingAlturaModo !== "parede" &&
          pilarSpacing.trim() !== "" &&
          (() => {
            const cp = coursePitchCm ?? 20;
            const v = num(spacingAlturaValor);
            if (spacingAlturaModo === "metros" && v >= 0.2 && v <= 30) {
              const f = Math.max(1, Math.round((v * 100) / cp));
              return (
                <p className="mt-2 text-sm text-[var(--dim)]">
                  Os pontos do espaçamento entram na lista com {f} fiadas (
                  {((f * cp) / 100).toFixed(2).replace(".", ",")} m) de
                  altura inicial — a coluna fecha em fiadas inteiras e
                  pode passar da altura da parede. Depois dá para mudar
                  a altura de cada ponto no cartão dele, abaixo.
                </p>
              );
            }
            if (
              spacingAlturaModo === "fiadas" &&
              v >= 1 &&
              v <= 500 &&
              Math.abs(v - Math.round(v)) <= 0.001
            ) {
              return (
                <p className="mt-2 text-sm text-[var(--dim)]">
                  Os pontos do espaçamento entram na lista com{" "}
                  {((Math.round(v) * cp) / 100).toFixed(2).replace(".", ",")}{" "}
                  m de altura inicial — pode passar da altura da parede.
                  Depois dá para mudar a altura de cada ponto no cartão
                  dele, abaixo.
                </p>
              );
            }
            return null;
          })()}
        {(() => {
          const lm = num(length);
          const sp = num(pilarSpacing);
          if (
            !(lm >= 0.1) || lm > 200 ||
            pilarSpacing.trim() === "" || !(sp >= 0.5) || sp > 100
          ) {
            return null;
          }
          const stepCm = Math.round(sp * 100);
          const pts: number[] = [];
          for (let x = stepCm; x < lm * 100 - 0.5; x += stepCm) {
            pts.push(Math.round(x));
          }
          return (
            <div className="mt-2">
              <p className="text-sm text-[var(--dim)]">
                {pts.length > 0 ? (
                  <>
                    Com esse espaçamento, entram{" "}
                    <b className="text-[var(--text)]">{pts.length} pilares</b>{" "}
                    nesta parede, aos {pts.map((p) => `${p} cm`).join(", ")} do
                    início (um bloco pilar por fiada da coluna em cada ponto).
                    Eles entram na lista de pontos manuais abaixo, cada um
                    com posição e altura próprias, para ajustar um por um
                    ou remover.
                    {spacingAlturaModo !== "parede" &&
                      " A altura inicial de todos é a informada acima; depois cada ponto pode ter a sua."}
                  </>
                ) : (
                  "Com esse espaçamento, nenhum pilar cai dentro desta parede: aumente o comprimento ou diminua o espaçamento."
                )}
              </p>
              {pts.length > 0 && (
                <button
                  type="button"
                  className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1.5 text-sm font-semibold"
                  onClick={gerarPontosDoEspacamento}
                >
                  Gerar pontos do espaçamento na lista
                </button>
              )}
            </div>
          );
        })()}

        <label className="mt-4 flex cursor-pointer items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-0.5"
            aria-label="Pilar no início da parede (posição 0)"
            checked={pilares.some((p) => num(p.pos) === 0)}
            onChange={(e) => {
              if (e.target.checked) {
                setPilares((prev) => [
                  { pos: "0", modo: "parede", valor: "" },
                  ...prev,
                ]);
              } else {
                setPilares((prev) => prev.filter((p) => num(p.pos) !== 0));
              }
            }}
          />
          <span>
            <b>Pilar no início da parede (posição 0)</b> — o muro já
            começa com um pilar. A altura dele é ajustada no ponto
            manual de posição 0, abaixo (dá para deixar mais alto que
            a parede, como nos pilares de uma varanda).
          </span>
        </label>

        <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-0.5"
            aria-label="Pilar no fim da parede"
            checked={hasEndPilar}
            disabled={currentLengthCm == null}
            onChange={(e) => {
              if (currentLengthCm == null) return;
              if (e.target.checked) {
                if (!hasEndPilar) {
                  setPilares((prev) => [
                    ...prev,
                    {
                      pos: formatCm(currentLengthCm),
                      modo: "parede",
                      valor: "",
                    },
                  ]);
                }
              } else {
                setPilares((prev) =>
                  prev.filter((p) => !isPosAt(p.pos, currentLengthCm)),
                );
              }
            }}
          />
          <span>
            <b>Pilar no fim da parede</b> — o muro termina com um
            pilar
            {currentLengthCm != null
              ? `, na posição ${formatCm(currentLengthCm)} cm (o comprimento da parede)`
              : ""}
            . A altura dele é ajustada no ponto manual do fim,
            abaixo (dá para deixar mais alto que a parede, como nos
            pilares de uma varanda).
          </span>
        </label>

        <div className="mb-2 mt-4 flex items-center justify-between">
          <span className="text-sm font-semibold">Pontos manuais de pilar</span>
          <button
            type="button"
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1.5 text-sm font-semibold"
            onClick={() => {
              const lm = num(length);
              const def =
                Number.isFinite(lm) && lm >= 0.1 && lm <= 200
                  ? String(Math.round(lm * 50))
                  : "200";
              setPilares((prev) => [
                ...prev,
                { pos: def, modo: "parede", valor: "" },
              ]);
            }}
          >
            + Adicionar pilar
          </button>
        </div>
        {pilares.length === 0 && (
          <p className="text-sm text-[var(--dim)]">
            Sem ponto manual. Adicione com a posição em cm a partir do
            início da parede (0 = o muro começa com o pilar; a posição
            igual ao comprimento = o muro termina com o pilar), marque
            o pilar no início ou no fim acima, ou gere os pontos pelo
            espaçamento.
          </p>
        )}
        {pilares.map((p, i) => {
          const cp = coursePitchCm ?? 20;
          const v = num(p.valor);
          let dica: string | null = null;
          if (p.modo === "metros" && v >= 0.2 && v <= 30) {
            const f = Math.max(1, Math.round((v * 100) / cp));
            dica = `= ${f} fiadas (${((f * cp) / 100)
              .toFixed(2)
              .replace(".", ",")} m) — a coluna fecha em fiadas inteiras.`;
          } else if (
            p.modo === "fiadas" &&
            v >= 1 &&
            v <= 500 &&
            Math.abs(v - Math.round(v)) <= 0.001
          ) {
            dica = `= ${((Math.round(v) * cp) / 100)
              .toFixed(2)
              .replace(".", ",")} m de altura.`;
          }
          return (
            <div
              key={i}
              className="mb-2 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3"
            >
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls} htmlFor={`pilar-pos-${i}`}>
                    Posição do pilar (cm)
                  </label>
                  <input
                    id={`pilar-pos-${i}`}
                    className={inputCls}
                    type="number"
                    {...FIELDS.addWall.wall.pilares.posCm}
                    value={p.pos}
                    onChange={(e) =>
                      setPilares((prev) =>
                        prev.map((q, j) =>
                          j === i ? { ...q, pos: e.target.value } : q,
                        ),
                      )
                    }
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor={`pilar-modo-${i}`}>
                    Altura do pilar
                  </label>
                  <select
                    id={`pilar-modo-${i}`}
                    className={inputCls}
                    value={p.modo}
                    onChange={(e) =>
                      setPilares((prev) =>
                        prev.map((q, j) =>
                          j === i
                            ? {
                                ...q,
                                modo: e.target.value as PilarAlturaModo,
                              }
                            : q,
                        ),
                      )
                    }
                  >
                    <option value="parede">Altura da parede</option>
                    <option value="metros">Altura em metros</option>
                    <option value="fiadas">Altura em fiadas</option>
                  </select>
                </div>
                {p.modo !== "parede" && (
                  <div>
                    <label className={labelCls} htmlFor={`pilar-valor-${i}`}>
                      {p.modo === "metros" ? "Altura do pilar (m)" : "Nº de fiadas do pilar"}
                    </label>
                    <input
                      id={`pilar-valor-${i}`}
                      className={inputCls}
                      type="number"
                      {...FIELDS.addWall.wall.pilares.alturaValor}
                      value={p.valor}
                      onChange={(e) =>
                        setPilares((prev) =>
                          prev.map((q, j) =>
                            j === i ? { ...q, valor: e.target.value } : q,
                          ),
                        )
                      }
                      placeholder={p.modo === "metros" ? "Ex.: 2,80" : "Ex.: 14"}
                    />
                  </div>
                )}
                <div className="flex items-end">
                  <button
                    type="button"
                    aria-label={`Remover bloco pilar manual ${i + 1}`}
                    className="w-full rounded-lg border border-[var(--border)] bg-[#0b1626] px-3 py-2 text-sm font-semibold text-[var(--red)]"
                    onClick={() =>
                      setPilares((prev) => prev.filter((_, j) => j !== i))
                    }
                  >
                    Remover
                  </button>
                </div>
              </div>
              {num(p.pos) === 0 && (
                <p className="mt-2 text-sm text-[var(--dim)]">
                  Este pilar fica no início da parede (posição 0): o
                  muro começa com ele.
                </p>
              )}
              {currentLengthCm != null && isPosAt(p.pos, currentLengthCm) && (
                <p className="mt-2 text-sm text-[var(--dim)]">
                  Este pilar fica no fim da parede (posição{" "}
                  {formatCm(currentLengthCm)} cm): o muro termina com
                  ele.
                </p>
              )}
              {p.doEspacamento && (
                <p className="mt-2 text-sm text-[var(--dim)]">
                  Ponto gerado pelo espaçamento: ajuste a posição e a
                  altura dele aqui, um por um, ou remova o ponto.
                </p>
              )}
              {dica && (
                <p className="mt-2 text-sm text-[var(--dim)]">{dica}</p>
              )}
            </div>
          );
        })}
      </div>

      <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={boundary}
          onChange={(e) => setBoundary(e.target.checked)}
        />
        Parede de divisa (sem porta nem janela)
      </label>

      {!boundary && (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold">Vãos detalhados (portas e janelas)</span>
            <button
              type="button"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1.5 text-sm font-semibold"
              onClick={() =>
                setOpenings((prev) => [
                  ...prev,
                  { tipo: "porta", largura: "90", altura: "210", peitoril: "0", pos: "100" },
                ])
              }
            >
              + Adicionar vão
            </button>
          </div>
          {openings.length === 0 && (
            <p className="text-sm text-[var(--dim)]">
              Sem vãos detalhados. Com os vãos, a paginação sai exata, com verga,
              contraverga e graute sempre nas extremidades de cada vão.
            </p>
          )}
          {openings.map((o, i) => (
            <div
              key={i}
              className="mb-2 grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3 sm:grid-cols-6"
            >
              <div>
                <label className={labelCls} htmlFor={`op-tipo-${i}`}>Tipo</label>
                <select
                  id={`op-tipo-${i}`}
                  className={inputCls}
                  value={o.tipo}
                  onChange={(e) =>
                    setOpenings((prev) =>
                      prev.map((p, j) =>
                        j === i ? { ...p, tipo: e.target.value as "porta" | "janela" } : p,
                      ),
                    )
                  }
                >
                  <option value="porta">Porta</option>
                  <option value="janela">Janela</option>
                </select>
              </div>
              <div>
                <label className={labelCls} htmlFor={`op-pos-${i}`}>Posição (cm)</label>
                <input
                  id={`op-pos-${i}`}
                  className={inputCls}
                  type="number"
                  {...FIELDS.addWall.wall.openings.posCm}
                  value={o.pos}
                  onChange={(e) =>
                    setOpenings((prev) => prev.map((p, j) => (j === i ? { ...p, pos: e.target.value } : p)))
                  }
                />
              </div>
              <div>
                <label className={labelCls} htmlFor={`op-larg-${i}`}>Largura (cm)</label>
                <input
                  id={`op-larg-${i}`}
                  className={inputCls}
                  type="number"
                  {...FIELDS.addWall.wall.openings.larguraCm}
                  value={o.largura}
                  onChange={(e) =>
                    setOpenings((prev) => prev.map((p, j) => (j === i ? { ...p, largura: e.target.value } : p)))
                  }
                />
              </div>
              <div>
                <label className={labelCls} htmlFor={`op-alt-${i}`}>Altura (cm)</label>
                <input
                  id={`op-alt-${i}`}
                  className={inputCls}
                  type="number"
                  {...FIELDS.addWall.wall.openings.alturaCm}
                  value={o.altura}
                  onChange={(e) =>
                    setOpenings((prev) => prev.map((p, j) => (j === i ? { ...p, altura: e.target.value } : p)))
                  }
                />
              </div>
              <div>
                <label className={labelCls} htmlFor={`op-pei-${i}`}>Peitoril (cm)</label>
                <input
                  id={`op-pei-${i}`}
                  className={inputCls}
                  type="number"
                  {...FIELDS.addWall.wall.openings.peitorilCm}
                  value={o.peitoril}
                  disabled={o.tipo === "porta"}
                  onChange={(e) =>
                    setOpenings((prev) => prev.map((p, j) => (j === i ? { ...p, peitoril: e.target.value } : p)))
                  }
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  aria-label={`Remover vão ${i + 1}`}
                  className="w-full rounded-lg border border-[var(--border)] bg-[#0b1626] px-3 py-2 text-sm font-semibold text-[var(--red)]"
                  onClick={() => setOpenings((prev) => prev.filter((_, j) => j !== i))}
                >
                  Remover
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {(localError || error) && (
        <p className="mt-3 rounded-lg bg-[#3a1d22] px-3 py-2 text-sm text-[#ffb4b8]">
          {localError ?? error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="flex-1 rounded-lg bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-60"
          onClick={submit}
          disabled={saving}
        >
          {saving ? "Salvando…" : initial ? "Salvar parede" : "Adicionar parede"}
        </button>
        {onCancel && (
          <button
            type="button"
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-2.5 font-semibold"
            onClick={onCancel}
          >
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
}
