// Desenhos técnicos em SVG, no estilo da imagem de referência:
// blocos inteiros em azul-claro, cantos e encontros em vermelho,
// meio bloco em verde, canaleta em âmbar, arcos de porta em azul
// e cotas em vermelho nas bordas.

import type {
BlockSpec,
PieceKind,
WallInput,
WallModulation,
} from "./modulation";

/** Bloco pilar (manual ou do espaçamento): marcador violeta com "P". */
export const PILAR_FILL = "#e3d7fb";
export const PILAR_STROKE = "#7c3aed";

export const PIECE_FILL: Record<PieceKind, string> = {
  inteiro: "#bfe6f5",
  meio: "#c9ecd4",
  amarrL: "#f6c1c1",
  amarrT: "#f2a3a3",
  amarrEnd: "#f6c1c1",
  canaleta: "#f7df9e",
  compensador: "#ffd9b0",
};

export const PIECE_STROKE: Record<PieceKind, string> = {
  inteiro: "#5b9db8",
  meio: "#2f9e5f",
  amarrL: "#d43a3a",
  amarrT: "#b91c1c",
  amarrEnd: "#d43a3a",
  canaleta: "#c79a2b",
  compensador: "#e07b24",
};

function fmt(n: number): string {
  return n.toFixed(2).replace(".", ",");
}

/** Clareia (percent > 0) ou escurece (percent < 0) uma cor #rrggbb — usado nas faces 3D. */
function shade(hex: string, percent: number): string {
  const n = hex.replace("#", "");
  if (n.length !== 6) return hex;
  const num = parseInt(n, 16);
  const ch = (v: number) =>
    Math.max(
      0,
      Math.min(
        255,
        percent >= 0
          ? Math.round(v + (255 - v) * (percent / 100))
          : Math.round(v * (1 + percent / 100)),
      ),
    );
  return `rgb(${ch((num >> 16) & 255)},${ch((num >> 8) & 255)},${ch(num & 255)})`;
}

/** Células internas do bloco vazado, como no desenho de referência. */
function BlockCells({
  x,
  y,
  len,
  h,
  kind,
}: {
  x: number;
  y: number;
  len: number;
  h: number;
  kind: PieceKind;
}) {
  if (len < 22 || kind === "compensador") return null;
  const cells = len >= 34 ? 2 : 1;
  const cw = (len - (cells + 1) * 4) / cells;
  return (
    <>
      {Array.from({ length: cells }, (_, i) => (
        <rect
          key={i}
          x={x + 4 + i * (cw + 4)}
          y={y + h * 0.28}
          width={cw}
          height={h * 0.44}
          fill="none"
          stroke={PIECE_STROKE[kind]}
          strokeWidth={0.8}
          opacity={0.65}
        />
      ))}
    </>
  );
}

function DimensionH({
  x0,
  x1,
  y,
  label,
}: {
  x0: number;
  x1: number;
  y: number;
  label: string;
}) {
  return (
    <g stroke="#d43a3a" strokeWidth={1}>
      <line x1={x0} y1={y - 5} x2={x0} y2={y + 5} />
      <line x1={x1} y1={y - 5} x2={x1} y2={y + 5} />
      <line x1={x0} y1={y} x2={x1} y2={y} />
      <text
        x={(x0 + x1) / 2}
        y={y - 4}
        textAnchor="middle"
        fill="#d43a3a"
        stroke="none"
        fontSize={11}
        fontWeight={700}
      >
        {label}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Primeira fiada de uma parede (vista em planta, faixa horizontal)
// ---------------------------------------------------------------------------

export function FirstCourseStrip({
  wall,
  mod,
  spec,
}: {
  wall: WallInput;
  mod: WallModulation;
  spec: BlockSpec;
}) {
  const L = wall.comprimentoM * 100;
  const S = Math.min(3.4, 880 / Math.max(L, 1));
  const th = Math.max(18, spec.blockT * S);
  const W = L * S + 8;
  const top = 38;
  const course = mod.courses[0];
  const vaos = wall.divisa ? [] : wall.vaos;
  return (
    <svg
      viewBox={`0 0 ${W} ${top + th + 34}`}
      className="w-full"
      role="img"
      aria-label={`Primeira fiada da ${wall.nome}`}
    >
      <text x={4} y={14} fontSize={11} fill="#9db0c9" fontWeight={600}>
        1ª fiada — {wall.nome}
      </text>
      {course?.segments.map((seg) =>
        seg.pieces.map((p, i) => (
          <g key={`${seg.x0}-${i}`}>
            <rect
              x={4 + p.x * S}
              y={top}
              width={Math.max(1.5, p.len * S - 1)}
              height={th}
              fill={PIECE_FILL[p.kind]}
              stroke={PIECE_STROKE[p.kind]}
              strokeWidth={1.1}
              strokeDasharray={p.kind === "compensador" ? "4 2" : undefined}
            />
            {/* Peça na vertical (testa do B34 do T na 1ª fiada): sem
                células — a testa é marcada com um "X", como na
                elevação. */}
            {p.orient === "V" ? (
              <g stroke={PIECE_STROKE[p.kind]} strokeWidth={1} opacity={0.85}>
                <line x1={4 + p.x * S + 1.5} y1={top + 1.5} x2={4 + (p.x + p.len) * S - 2.5} y2={top + th - 1.5} />
                <line x1={4 + p.x * S + 1.5} y1={top + th - 1.5} x2={4 + (p.x + p.len) * S - 2.5} y2={top + 1.5} />
              </g>
            ) : (
              <BlockCells x={4 + p.x * S} y={top} len={p.len * S} h={th} kind={p.kind} />
            )}
            {p.len * S >= 30 && (
              <text
                x={4 + (p.x + p.len / 2) * S}
                y={top + th + 11}
                textAnchor="middle"
                fontSize={8.5}
                fill="#5b7a94"
              >
                {p.label}
              </text>
            )}
          </g>
        )),
      )}
      {/* Janelas: a parede continua; marca o vão com duas linhas azuis. */}
      {vaos
        .filter((o) => o.tipo === "janela")
        .map((o, i) => (
          <g key={`j${i}`} stroke="#3978f6" strokeWidth={1.4}>
            <line
              x1={4 + o.posCm * S}
              y1={top + 2}
              x2={4 + (o.posCm + o.larguraCm) * S}
              y2={top + 2}
            />
            <line
              x1={4 + o.posCm * S}
              y1={top + th - 2}
              x2={4 + (o.posCm + o.larguraCm) * S}
              y2={top + th - 2}
            />
          </g>
        ))}
      {/* Portas: arco de abertura em azul. */}
      {vaos
        .filter((o) => o.tipo === "porta")
        .map((o, i) => {
          const hx = 4 + o.posCm * S;
          const r = o.larguraCm * S;
          return (
            <g key={`p${i}`} stroke="#3978f6" strokeWidth={1.4} fill="none">
              <line x1={hx} y1={top + th} x2={hx} y2={top + th + r} />
              <path
                d={`M ${hx} ${top + th + r} A ${r} ${r} 0 0 1 ${hx + r} ${top + th}`}
              />
            </g>
          );
        })}
      {/* Blocos pilar (manuais e do espaçamento): coluna violeta
          SÓ do pilar, no trecho dele — os blocos da parede param
          antes e continuam depois, separados. Largura = comprimento
          do modelo escolhido. */}
      {mod.pilarZonas.map((z, i) => {
        const cx = (z.x0 + z.x1) / 2;
        return (
          <g key={`pil${i}`}>
            <rect
              x={4 + z.x0 * S + 0.5}
              y={top}
              width={Math.max(1.5, (z.x1 - z.x0) * S - 1)}
              height={th}
              fill={PILAR_FILL}
              stroke={PILAR_STROKE}
              strokeWidth={1.4}
            />
            <text
              x={4 + cx * S}
              y={top + th / 2 + 3}
              textAnchor="middle"
              fontSize={9}
              fill={PILAR_STROKE}
              fontWeight={700}
            >
              P
            </text>
          </g>
        );
      })}
      {/* Pontos de graute: linha tracejada vermelha com "G" — sempre nas
          extremidades de portas e janelas, cantos, encontros e 1,20 m. */}
      {mod.grauteXs.map((gx, i) => (
        <g key={`g${i}`}>
          <line
            x1={4 + gx * S}
            y1={top}
            x2={4 + gx * S}
            y2={top + th}
            stroke="#d43a3a"
            strokeWidth={1.1}
            strokeDasharray="3 2"
          />
          <text
            x={4 + gx * S}
            y={top - 4}
            textAnchor="middle"
            fontSize={8.5}
            fill="#d43a3a"
            fontWeight={700}
          >
            G
          </text>
        </g>
      ))}
      <DimensionH x0={4} x1={4 + L * S} y={top + th + 26} label={`${fmt(wall.comprimentoM)} m`} />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Elevação da parede (todas as fiadas) — usada no relatório
// ---------------------------------------------------------------------------

export function WallElevation({
  wall,
  mod,
  spec,
  light,
}: {
  wall: WallInput;
  mod: WallModulation;
  spec: BlockSpec;
  light?: boolean;
}) {
  const L = wall.comprimentoM * 100;
  const CP = spec.blockH + spec.joint;
  const S = Math.min(2.6, 820 / Math.max(L, 1));
  const courseH = CP * S;
  // A elevação é ancorada no piso: a parede ocupa as suas fiadas a
  // partir da base, e um pilar com altura própria maior que a da
  // parede (mini muro com pilares altos, varanda) passa do topo da
  // parede — a tela cresce para caber a coluna mais alta.
  const wallTopCm = mod.fiadas * CP;
  const pilarTopCm = mod.pilarZonas.reduce(
    (a, z) => Math.max(a, z.fiadas * CP),
    0,
  );
  const topCm = Math.max(wallTopCm, pilarTopCm);
  const H = topCm * S;
  const wallH = wallTopCm * S;
  const topPad = pilarTopCm > wallTopCm + 0.5 ? 16 : 0;
  const left = 44;
  const W = left + L * S + 10;
  const totalH = H + 46;
  const vaos = wall.divisa ? [] : wall.vaos;
  const openingFill = light ? "#ffffff" : "#0b1220";

  // Pontos de graute vindos da modulação: cantos, encontros, sempre nas
  // extremidades de portas e janelas e um ponto a cada 1,20 m.
  const grauteXs = mod.grauteXs;

  return (
    <svg
      viewBox={`0 ${-topPad} ${W} ${totalH + topPad}`}
      className="w-full"
      role="img"
      aria-label={`Elevação da ${wall.nome}`}
    >
      {/* Vãos (fundo) */}
      {vaos.map((o, i) => {
        const yTopCm = (o.tipo === "porta" ? 0 : o.peitorilCm) + o.alturaCm;
        return (
          <rect
            key={`v${i}`}
            x={left + o.posCm * S}
            y={H - yTopCm * S}
            width={o.larguraCm * S}
            height={o.alturaCm * S}
            fill={openingFill}
            stroke="#3978f6"
            strokeWidth={1.3}
          />
        );
      })}
      {/* Fiadas */}
      {mod.courses.map((course) => {
        const yTop = H - (course.index + 1) * courseH;
        return course.segments.map((seg) =>
          seg.pieces.map((p, i) => (
            <g key={`${course.index}-${seg.x0}-${i}`}>
              <rect
                x={left + p.x * S}
                y={yTop + 0.7}
                width={Math.max(1.2, p.len * S - 1.2)}
                height={courseH - 1.4}
                fill={PIECE_FILL[p.kind]}
                stroke={PIECE_STROKE[p.kind]}
                strokeWidth={0.8}
                strokeDasharray={p.kind === "compensador" ? "3 2" : undefined}
              />
              {/* Bloco de amarração na vertical: o B34 do canto em L
                  nas fiadas pares e o B34 da amarração em T em todas
                  as fiadas ímpares correm ao longo da parede
                  perpendicular, então nesta parede só aparece a testa
                  (a espessura da parede) — marcada com um "X". */}
              {p.orient === "V" && p.len * S >= 8 && courseH >= 10 && (
                <g stroke={PIECE_STROKE[p.kind]} strokeWidth={0.9} opacity={0.85}>
                  <line
                    x1={left + p.x * S + 1.5}
                    y1={yTop + 2}
                    x2={left + (p.x + p.len) * S - 2.7}
                    y2={yTop + courseH - 2}
                  />
                  <line
                    x1={left + p.x * S + 1.5}
                    y1={yTop + courseH - 2}
                    x2={left + (p.x + p.len) * S - 2.7}
                    y2={yTop + 2}
                  />
                </g>
              )}
              {courseH >= 15 && p.len * S >= 34 && (
                <text
                  x={left + (p.x + p.len / 2) * S}
                  y={yTop + courseH / 2 + 3}
                  textAnchor="middle"
                  fontSize={8}
                  fill="#33566e"
                  fontWeight={600}
                >
                  {p.label}
                </text>
              )}
            </g>
          )),
        );
      })}
      {/* Blocos pilar (manuais e do espaçamento): coluna violeta
          SÓ do pilar, um bloco por fiada empilhado no trecho dele,
          com "P" — os blocos da parede param antes da coluna e
          continuam depois dela, separados. Largura = comprimento
          do modelo escolhido. A coluna tem a altura dela: com
          altura própria maior que a da parede, ela passa do topo
          da parede (e a cota da altura aparece sobre ela); mais
          baixa que a parede, a parede continua por cima dela. */}
      {mod.pilarZonas.map((z, i) => {
        const cx = (z.x0 + z.x1) / 2;
        const colH = z.fiadas * courseH;
        const colTop = H - colH;
        const maisAlto = z.fiadas * CP > wallTopCm + 0.5;
        return (
          <g key={`pil${i}`}>
            <rect
              x={left + z.x0 * S + 0.6}
              y={colTop + 0.7}
              width={Math.max(1.2, (z.x1 - z.x0) * S - 1.2)}
              height={Math.max(1.2, colH - 1.4)}
              fill={PILAR_FILL}
              stroke={PILAR_STROKE}
              strokeWidth={1.2}
            />
            {/* Juntas das fiadas dentro da coluna: um bloco pilar
                por fiada da coluna, empilhado. */}
            {Array.from({ length: Math.max(0, z.fiadas - 1) }, (_, c) => (
              <line
                key={c}
                x1={left + z.x0 * S + 0.6}
                y1={H - (c + 1) * courseH}
                x2={left + z.x1 * S - 0.6}
                y2={H - (c + 1) * courseH}
                stroke={PILAR_STROKE}
                strokeWidth={0.7}
                opacity={0.6}
              />
            ))}
            <text
              x={left + cx * S}
              y={colTop + 11}
              textAnchor="middle"
              fontSize={8.5}
              fill={PILAR_STROKE}
              fontWeight={700}
            >
              P
            </text>
            {maisAlto && (
              <text
                x={left + cx * S}
                y={colTop - 4}
                textAnchor="middle"
                fontSize={9}
                fill={PILAR_STROKE}
                fontWeight={700}
              >
                {fmt(z.alturaM)} m
              </text>
            )}
          </g>
        );
      })}
      {/* Pontos de graute: a linha vai até a altura do ponto — nos
          pilares, até o topo da coluna (que pode passar da parede);
          nos demais pontos, até o topo da parede. */}
      {grauteXs.map((gx, i) => {
        const zona = mod.pilarZonas.find(
          (z) => Math.abs((z.x0 + z.x1) / 2 - gx) < 1,
        );
        const hCm = zona ? zona.fiadas * CP : wallTopCm;
        const yTopG = H - hCm * S;
        return (
          <g key={`g${i}`}>
            <line
              x1={left + gx * S}
              y1={yTopG}
              x2={left + gx * S}
              y2={H}
              stroke="#d43a3a"
              strokeWidth={1}
              strokeDasharray="4 3"
              opacity={0.75}
            />
            <text x={left + gx * S} y={yTopG + 8} textAnchor="middle" fontSize={8} fill="#d43a3a" fontWeight={700}>
              G
            </text>
          </g>
        );
      })}
      {/* Cotas */}
      <DimensionH x0={left} x1={left + L * S} y={H + 30} label={`${fmt(wall.comprimentoM)} m`} />
      <g stroke="#d43a3a" strokeWidth={1}>
        <line x1={left - 26} y1={H - wallH} x2={left - 26} y2={H} />
        <line x1={left - 31} y1={H - wallH} x2={left - 21} y2={H - wallH} />
        <line x1={left - 31} y1={H} x2={left - 21} y2={H} />
        <text
          x={left - 32}
          y={H - wallH / 2}
          textAnchor="middle"
          fill="#d43a3a"
          stroke="none"
          fontSize={11}
          fontWeight={700}
          transform={`rotate(-90 ${left - 32} ${H - wallH / 2})`}
        >
          {fmt(mod.alturaRealM)} m
        </text>
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Planta completa: primeira fiada de todas as paredes com geometria
// ---------------------------------------------------------------------------

export interface GeomWall {
  wall: WallInput;
  mod: WallModulation;
  geom: { x1: number; y1: number; x2: number; y2: number };
}

export function PlanFirstCourse({
  items,
  spec,
  aspect,
}: {
  items: GeomWall[];
  spec: BlockSpec;
  aspect: number; // altura/largura da imagem da planta
}) {
  const W = 1000;
  const H = Math.round(1000 * Math.min(1.4, Math.max(0.35, aspect || 0.75)));
  const pad = 70;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let scaleSum = 0;
  let scaleN = 0;
  const prepared = items.map(({ wall, mod, geom }) => {
    const p1 = { x: geom.x1 * W, y: geom.y1 * H };
    const p2 = { x: geom.x2 * W, y: geom.y2 * H };
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const lenPx = Math.max(1, Math.hypot(dx, dy));
    const perCm = lenPx / (wall.comprimentoM * 100);
    scaleSum += perCm * 100; // px por metro
    scaleN++;
    minX = Math.min(minX, p1.x, p2.x);
    maxX = Math.max(maxX, p1.x, p2.x);
    minY = Math.min(minY, p1.y, p2.y);
    maxY = Math.max(maxY, p1.y, p2.y);
    return { wall, mod, p1, angle: (Math.atan2(dy, dx) * 180) / Math.PI, perCm, lenPx };
  });
  const perMeter = scaleN > 0 ? scaleSum / scaleN : 100;
  const widthM = (maxX - minX) / perMeter;
  const heightM = (maxY - minY) / perMeter;

  return (
    <svg
      viewBox={`${minX - pad} ${minY - pad - 26} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2 + 26}`}
      className="w-full"
      role="img"
      aria-label="Planta com a primeira fiada modulada"
      style={{ background: "#f7fafc", borderRadius: 12 }}
    >
      {prepared.map(({ wall, mod, p1, angle, perCm }, wi) => {
        const th = Math.max(7, spec.blockT * perCm);
        const course = mod.courses[0];
        const vaos = wall.divisa ? [] : wall.vaos;
        return (
          <g key={wi} transform={`translate(${p1.x} ${p1.y}) rotate(${angle})`}>
            {course?.segments.map((seg) =>
              seg.pieces.map((p, i) => (
                <g key={`${seg.x0}-${i}`}>
                  <rect
                    x={p.x * perCm}
                    y={-th / 2}
                    width={Math.max(1.2, p.len * perCm - 0.8)}
                    height={th}
                    fill={PIECE_FILL[p.kind]}
                    stroke={PIECE_STROKE[p.kind]}
                    strokeWidth={1}
                    strokeDasharray={p.kind === "compensador" ? "4 2" : undefined}
                  />
                  {/* Peça na vertical (testa do B34 do T): marcada
                      com um "X", sem células. */}
                  {p.orient === "V" ? (
                    <g stroke={PIECE_STROKE[p.kind]} strokeWidth={1} opacity={0.85}>
                      <line x1={p.x * perCm + 1} y1={-th / 2 + 1} x2={(p.x + p.len) * perCm - 1.8} y2={th / 2 - 1} />
                      <line x1={p.x * perCm + 1} y1={th / 2 - 1} x2={(p.x + p.len) * perCm - 1.8} y2={-th / 2 + 1} />
                    </g>
                  ) : (
                    <BlockCells x={p.x * perCm} y={-th / 2} len={p.len * perCm} h={th} kind={p.kind} />
                  )}
                </g>
              )),
            )}
            {vaos
              .filter((o) => o.tipo === "porta")
              .map((o, i) => {
                const hx = o.posCm * perCm;
                const r = o.larguraCm * perCm;
                return (
                  <g key={`p${i}`} stroke="#3978f6" strokeWidth={1.6} fill="none">
                    <line x1={hx} y1={th / 2} x2={hx} y2={th / 2 + r} />
                    <path d={`M ${hx} ${th / 2 + r} A ${r} ${r} 0 0 1 ${hx + r} ${th / 2}`} />
                  </g>
                );
              })}
            {vaos
              .filter((o) => o.tipo === "janela")
              .map((o, i) => (
                <g key={`j${i}`} stroke="#3978f6" strokeWidth={1.4}>
                  <line
                    x1={o.posCm * perCm}
                    y1={-th / 2 + 1.5}
                    x2={(o.posCm + o.larguraCm) * perCm}
                    y2={-th / 2 + 1.5}
                  />
                  <line
                    x1={o.posCm * perCm}
                    y1={th / 2 - 1.5}
                    x2={(o.posCm + o.larguraCm) * perCm}
                    y2={th / 2 - 1.5}
                  />
                </g>
              ))}
            {/* Blocos pilar (manuais e do espaçamento): trecho
                violeta SÓ do pilar, na largura do comprimento do
                modelo escolhido — os blocos da parede param antes
                dele e continuam depois, separados. */}
            {mod.pilarZonas.map((z, i) => (
              <rect
                key={`pil${i}`}
                x={z.x0 * perCm + 0.4}
                y={-th / 2}
                width={Math.max(1.2, (z.x1 - z.x0) * perCm - 0.8)}
                height={th}
                fill={PILAR_FILL}
                stroke={PILAR_STROKE}
                strokeWidth={1.2}
              />
            ))}
            {/* Pontos de graute: marcador vermelho sobre o eixo da parede —
                sempre nas extremidades de portas e janelas. */}
            {mod.grauteXs.map((gx, i) => (
              <circle
                key={`g${i}`}
                cx={gx * perCm}
                cy={0}
                r={Math.max(3, th * 0.34)}
                fill="#d43a3a"
                stroke="#ffffff"
                strokeWidth={1}
              />
            ))}
            <text
              x={(wall.comprimentoM * 100 * perCm) / 2}
              y={-th / 2 - 6}
              textAnchor="middle"
              fontSize={13}
              fill="#33566e"
              fontWeight={600}
            >
              {wall.nome}
            </text>
          </g>
        );
      })}
      {/* Cotas gerais em vermelho */}
      <g stroke="#d43a3a" strokeWidth={1.2}>
        <line x1={minX} y1={minY - 44} x2={maxX} y2={minY - 44} />
        <line x1={minX} y1={minY - 52} x2={minX} y2={minY - 36} />
        <line x1={maxX} y1={minY - 52} x2={maxX} y2={minY - 36} />
        <line x1={minX - 44} y1={minY} x2={minX - 44} y2={maxY} />
        <line x1={minX - 52} y1={minY} x2={minX - 36} y2={minY} />
        <line x1={minX - 52} y1={maxY} x2={minX - 36} y2={maxY} />
      </g>
      <text x={(minX + maxX) / 2} y={minY - 50} textAnchor="middle" fontSize={15} fill="#d43a3a" fontWeight={700}>
        {fmt(widthM)} m
      </text>
      <text
        x={minX - 56}
        y={(minY + maxY) / 2}
        textAnchor="middle"
        fontSize={15}
        fill="#d43a3a"
        fontWeight={700}
        transform={`rotate(-90 ${minX - 56} ${(minY + maxY) / 2})`}
      >
        {fmt(heightM)} m
      </text>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Primeira fiada em 3D (imagem do relatório): a fiada inteira em
// perspectiva + os detalhes ampliados dos três primeiros blocos do
// início e dos três blocos do fim da parede, com as amarrações e o
// bloco pilar, quando houver, no seu trecho separado da parede.
// ---------------------------------------------------------------------------

interface El3D {
  x0: number; // cm
  x1: number; // cm
  kind: PieceKind | "pilar";
  label: string;
  orient?: "H" | "V";
}

function fillOf(el: El3D): string {
  return el.kind === "pilar" ? PILAR_FILL : PIECE_FILL[el.kind];
}

function strokeOf(el: El3D): string {
  return el.kind === "pilar" ? PILAR_STROKE : PIECE_STROKE[el.kind];
}

/**
 * Um bloco em perspectiva (projeção oblíqua): face frontal, face de
 * topo (mais clara) e, só no último bloco do grupo, a face lateral
 * direita (mais escura) — é a espessura do bloco aparecendo em 3D.
 */
function Box3D({
  el,
  sx,
  sy,
  w,
  h,
  depth,
  showSide,
  big,
}: {
  el: El3D;
  sx: number;
  sy: number;
  w: number;
  h: number;
  depth: number;
  showSide: boolean;
  big: boolean;
}) {
  const fill = fillOf(el);
  const stroke = strokeOf(el);
  const dx = depth * 0.55;
  const dy = -depth * 0.5;
  const label = el.kind === "pilar" ? "P" : el.label;
  return (
    <g>
      {/* Face de topo */}
      <polygon
        points={`${sx},${sy} ${sx + dx},${sy + dy} ${sx + w + dx},${sy + dy} ${sx + w},${sy}`}
        fill={shade(fill.startsWith("#") ? fill : "#bfe6f5", 38)}
        stroke={stroke}
        strokeWidth={0.9}
      />
      {/* Face lateral direita (espessura) */}
      {showSide && (
        <polygon
          points={`${sx + w},${sy} ${sx + w + dx},${sy + dy} ${sx + w + dx},${sy + dy + h} ${sx + w},${sy + h}`}
          fill={shade(fill.startsWith("#") ? fill : "#bfe6f5", -20)}
          stroke={stroke}
          strokeWidth={0.9}
        />
      )}
      {/* Face frontal */}
      <rect
        x={sx}
        y={sy}
        width={w}
        height={h}
        fill={fill}
        stroke={stroke}
        strokeWidth={1.1}
        strokeDasharray={el.kind === "compensador" ? "4 2" : undefined}
      />
      {/* Testa de peça na vertical (amarração): marcada com "X". */}
      {el.orient === "V" ? (
        <g stroke={stroke} strokeWidth={1} opacity={0.85}>
          <line x1={sx + 1.5} y1={sy + 1.5} x2={sx + w - 1.5} y2={sy + h - 1.5} />
          <line x1={sx + 1.5} y1={sy + h - 1.5} x2={sx + w - 1.5} y2={sy + 1.5} />
        </g>
      ) : (
        el.kind !== "pilar" &&
        w >= (big ? 44 : 30) && (
          <BlockCells x={sx} y={sy} len={w} h={h} kind={el.kind} />
        )
      )}
      {w >= (big ? 30 : 24) && h >= 14 && (
        <text
          x={sx + w / 2}
          y={sy + h / 2 + (big ? 4 : 3)}
          textAnchor="middle"
          fontSize={big ? 12 : 8.5}
          fill={el.kind === "pilar" ? PILAR_STROKE : "#33566e"}
          fontWeight={700}
        >
          {label}
        </text>
      )}
    </g>
  );
}

export function FirstCourse3D({
  wall,
  mod,
  spec,
}: {
  wall: WallInput;
  mod: WallModulation;
  spec: BlockSpec;
}) {
  const L = wall.comprimentoM * 100;
  // Elementos da 1ª fiada em ordem: as peças paginadas e, nos seus
  // trechos próprios, as colunas de bloco pilar ativas na 1ª fiada.
  const els: El3D[] = [];
  const course = mod.courses[0];
  course?.segments.forEach((seg) =>
    seg.pieces.forEach((p) =>
      els.push({
        x0: p.x,
        x1: p.x + p.len,
        kind: p.kind,
        label: p.label,
        orient: p.orient,
      }),
    ),
  );
  mod.pilarZonas.forEach((z) => {
    if (z.fiadas > 0) {
      els.push({ x0: z.x0, x1: z.x1, kind: "pilar", label: "Bloco pilar" });
    }
  });
  els.sort((a, b) => a.x0 - b.x0);

  const startEls = els.slice(0, 3);
  const endEls = els.length > 3 ? els.slice(-3) : els;
  const paredeCurta = els.length <= 3;

  // --- Faixa completa (visão geral 3D da 1ª fiada) ---
  const overAvailW = 836;
  const sOver = Math.min(2.2, overAvailW / Math.max(L, 1));
  const overX = 24 + (overAvailW - L * sOver) / 2;
  const overH = Math.min(26, Math.max(13, spec.blockH * sOver));
  const overDepth = Math.min(16, Math.max(7, spec.blockT * sOver));
  const overTop = 66;

  // --- Painéis de detalhe (3 blocos de cada ponta, ampliados) ---
  const panelY = 168;
  const panelH = 176;
  const panelW = 428;
  const detailTop = panelY + 74;

  const renderDetail = (
    list: El3D[],
    panelX: number,
    titulo: string,
  ) => {
    if (list.length === 0) return null;
    const spanX0 = list[0]!.x0;
    const spanX1 = list[list.length - 1]!.x1;
    const span = Math.max(1, spanX1 - spanX0);
    const availW = panelW - 56;
    const s = Math.min(3.4, availW / span);
    const baseX = panelX + 28 + (availW - span * s) / 2;
    const h = Math.min(62, Math.max(32, spec.blockH * s));
    const depth = Math.min(30, Math.max(11, spec.blockT * s));
    const seq = list
      .map((el, i) => `${i + 1}º ${el.kind === "pilar" ? "Bloco pilar" : el.label}`)
      .join("  ·  ");
    const grautes = mod.grauteXs.filter(
      (gx) => gx >= spanX0 - 1 && gx <= spanX1 + 1,
    );
    return (
      <g>
        <rect
          x={panelX}
          y={panelY}
          width={panelW}
          height={panelH}
          rx={10}
          fill="#f2f6fa"
          stroke="#d7e0ea"
        />
        <text x={panelX + 16} y={panelY + 24} fontSize={13} fill="#14202e" fontWeight={700}>
          {titulo}
        </text>
        <text x={panelX + 16} y={panelY + 42} fontSize={10.5} fill="#5a6b80">
          {seq}
        </text>
        {list.map((el, i) => (
          <Box3D
            key={`${el.x0}-${i}`}
            el={el}
            sx={baseX + (el.x0 - spanX0) * s}
            sy={detailTop}
            w={Math.max(2.5, (el.x1 - el.x0) * s - 1.4)}
            h={h}
            depth={depth}
            showSide={i === list.length - 1}
            big
          />
        ))}
        {/* Graute da 1ª fiada dentro do detalhe */}
        {grautes.map((gx, i) => {
          const gxPx = baseX + (gx - spanX0) * s;
          return (
            <g key={`g${i}`}>
              <line
                x1={gxPx}
                y1={detailTop - depth * 0.5 - 4}
                x2={gxPx}
                y2={detailTop + h}
                stroke="#d43a3a"
                strokeWidth={1.2}
                strokeDasharray="4 3"
                opacity={0.8}
              />
              <text
                x={gxPx}
                y={detailTop - depth * 0.5 - 8}
                textAnchor="middle"
                fontSize={10}
                fill="#d43a3a"
                fontWeight={700}
              >
                G
              </text>
            </g>
          );
        })}
        <text
          x={panelX + panelW / 2}
          y={panelY + panelH - 12}
          textAnchor="middle"
          fontSize={10.5}
          fill="#5a6b80"
        >
          {`trecho de ${Math.round(spanX0)} cm a ${Math.round(spanX1)} cm da parede`}
        </text>
      </g>
    );
  };

  const legend: { fill: string; stroke: string; txt: string }[] = [
    { fill: PIECE_FILL.inteiro, stroke: PIECE_STROKE.inteiro, txt: "Inteiro" },
    { fill: PIECE_FILL.meio, stroke: PIECE_STROKE.meio, txt: "Meio bloco" },
    { fill: PIECE_FILL.amarrT, stroke: PIECE_STROKE.amarrT, txt: "Amarração" },
    { fill: PIECE_FILL.canaleta, stroke: PIECE_STROKE.canaleta, txt: "Canaleta" },
    { fill: PILAR_FILL, stroke: PILAR_STROKE, txt: "Bloco pilar" },
  ];
  let legendX = 24;

  return (
    <svg
      viewBox="0 0 900 372"
      className="w-full"
      role="img"
      aria-label={`Primeira fiada em 3D da ${wall.nome}: fiada completa e detalhes dos três primeiros blocos do início e dos três blocos do fim`}
      style={{ background: "#ffffff", borderRadius: 8 }}
    >
      <text x={24} y={20} fontSize={13} fill="#14202e" fontWeight={700}>
        Vista 3D — 1ª fiada completa
      </text>
      <text x={24} y={37} fontSize={10.5} fill="#5a6b80">
        A fiada inteira em perspectiva; abaixo, os detalhes ampliados das duas pontas da parede.
      </text>
      {els.map((el, i) => (
        <Box3D
          key={`${el.x0}-${i}`}
          el={el}
          sx={overX + el.x0 * sOver}
          sy={overTop}
          w={Math.max(1.6, (el.x1 - el.x0) * sOver - 1)}
          h={overH}
          depth={overDepth}
          showSide={i === els.length - 1}
          big={false}
        />
      ))}
      {/* Graute na faixa completa */}
      {mod.grauteXs.map((gx, i) => (
        <line
          key={`g${i}`}
          x1={overX + gx * sOver}
          y1={overTop - overDepth * 0.5 - 2}
          x2={overX + gx * sOver}
          y2={overTop + overH}
          stroke="#d43a3a"
          strokeWidth={1}
          strokeDasharray="3 2"
          opacity={0.7}
        />
      ))}
      <DimensionH
        x0={overX}
        x1={overX + L * sOver}
        y={overTop + overH + 24}
        label={`${fmt(wall.comprimentoM)} m`}
      />
      {paredeCurta
        ? renderDetail(startEls, 236, "Detalhe 3D — blocos da parede (parede curta)")
        : [
            renderDetail(startEls, 16, "Detalhe 3D — início: 3 primeiros blocos"),
            renderDetail(endEls, 456, "Detalhe 3D — fim: 3 últimos blocos"),
          ]}
      {/* Legenda */}
      {legend.map((item) => {
        const x = legendX;
        legendX += 22 + item.txt.length * 6.4 + 18;
        return (
          <g key={item.txt}>
            <rect
              x={x}
              y={356}
              width={16}
              height={10}
              fill={item.fill}
              stroke={item.stroke}
              strokeWidth={1}
            />
            <text x={x + 21} y={365} fontSize={10.5} fill="#3c4c61">
              {item.txt}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
