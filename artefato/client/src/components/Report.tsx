import { useMemo } from "react";
import {
countRows,
modulateWall,
pieceSet,
pilarAlturaDesc,
pilarLabel,
pilarPosDesc,
PILAR_MODELOS,
projectTotals,
type BlockSpec,
type WallInput,
} from "../lib/modulation";
import {
BLOCK_CLASSES,
CATALOG_LINES,
CATALOG_NOTE,
OTHER_MODELS,
PILAR_PIECES,
TIE_RULES,
type BlockLine,
} from "../lib/catalog";
import {
FirstCourse3D,
PlanFirstCourse,
WallElevation,
type GeomWall,
} from "../lib/drawings";

export interface ReportProject {
  name: string;
  family: "39" | "29" | "custom";
  line: BlockLine;
  wallHeight: number;
  waste: number;
}

function fmt(n: number, digits = 2): string {
  return n.toFixed(digits).replace(".", ",");
}

const th = "border-b border-[#c9d4e2] px-2 py-1.5 text-left text-[#5a6b80] font-semibold";
const td = "border-b border-[#e2e9f2] px-2 py-1.5";

export function Report({
  project,
  spec,
  walls,
  geoms,
  aspect,
}: {
  project: ReportProject;
  spec: BlockSpec;
  walls: WallInput[];
  geoms: Map<number, { x1: number; y1: number; x2: number; y2: number }>;
  aspect: number;
}) {
  const mods = useMemo(
    () => walls.map((w) => modulateWall(w, spec, project.wallHeight)),
    [walls, spec, project.wallHeight],
  );
  const totals = useMemo(
    () => projectTotals(mods, walls, project.waste),
    [mods, walls, project.waste],
  );
  const tieSet = pieceSet(spec);
  const geomItems: GeomWall[] = walls
    .map((w, i) => {
      const g = geoms.get(w.id);
      return g ? { wall: w, mod: mods[i]!, geom: g } : null;
    })
    .filter((x): x is GeomWall => x != null);

  const sheet =
    "report-sheet mx-auto mb-6 max-w-[900px] rounded-xl bg-white p-5 text-[#14202e] shadow-lg sm:p-7";

  return (
    <div>
      <div className="no-print mx-auto mb-4 flex max-w-[900px] flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--dim)]">
          Confira as folhas abaixo e use o botão para imprimir ou salvar em PDF.
        </p>
        <button
          type="button"
          className="rounded-lg bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--on-accent)]"
          onClick={() => window.print()}
        >
          Imprimir / Salvar PDF
        </button>
      </div>

      {/* Folha 1 — resumo do projeto e materiais */}
      <section className={sheet}>
        <h2 className="text-xl font-extrabold">Relatório de modulação — {project.name}</h2>
        <p className="mt-1 text-sm text-[#5a6b80]">
          Data: {new Date().toLocaleDateString("pt-BR")} · Bloco estrutural{" "}
          {spec.blockT} × {spec.blockH} × {spec.blockL} cm · Linha {project.line} do
          catálogo (espessura {spec.blockT} cm) · Classes A e B: fbk de 4,0 a 18 MPa ·
          Classe C: fbk ≥ 3,0 MPa · Junta de {spec.joint} cm · Altura geral{" "}
          {fmt(project.wallHeight)} m · Perda de {project.waste}%
        </p>

        {geomItems.length > 0 && (
          <div className="mt-4">
            <h3 className="mb-2 font-bold">Planta — primeira fiada modulada</h3>
            <PlanFirstCourse items={geomItems} spec={spec} aspect={aspect} />
            <p className="mt-1 text-xs text-[#5a6b80]">
              Blocos inteiros em azul-claro, cantos e encontros em vermelho, meio bloco
              em verde, arcos das portas em azul, cotas gerais em vermelho e pontos de
              graute marcados em vermelho — sempre nas extremidades de portas e janelas.
              Blocos pilar (nos pontos manuais e nos do espaçamento) aparecem em violeta, separados da parede: no trecho do pilar fica só a coluna do pilar, e os blocos da parede param antes dele e continuam depois.
            </p>
          </div>
        )}

        <h3 className="mb-2 mt-5 font-bold">Resumo de materiais</h3>
        <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th className={th}>Item</th>
              <th className={th}>Quantidade</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={td}>Paredes moduladas</td>
              <td className={td}>{totals.paredes}</td>
            </tr>
            <tr>
              <td className={td}>Comprimento total de paredes</td>
              <td className={td}>{fmt(totals.comprimentoTotalM)} m</td>
            </tr>
            <tr>
              <td className={td}>Área líquida de paredes</td>
              <td className={td}>{fmt(totals.areaLiquidaM2)} m²</td>
            </tr>
            {countRows(totals, spec).map((r) => (
              <tr key={r.label}>
                <td className={td}>{r.label}</td>
                <td className={td}>{r.count} un.</td>
              </tr>
            ))}
            <tr>
              <td className={`${td} font-bold`}>Blocos estruturais (sem canaleta)</td>
              <td className={`${td} font-bold`}>{totals.blocosSemPerda} un.</td>
            </tr>
            <tr>
              <td className={`${td} font-bold`}>
                Blocos com perda de {project.waste}%
              </td>
              <td className={`${td} font-bold`}>{totals.blocosComPerda} un.</td>
            </tr>
            <tr>
              <td className={td}>Canaletas com perda</td>
              <td className={td}>{totals.canaletasComPerda} un.</td>
            </tr>
            {PILAR_MODELOS.filter((m) => totals.pilarPorModelo[m.id] > 0).map(
              (m) => (
                <tr key={m.id}>
                  <td className={td}>
                    {pilarLabel(m.id)} cm — modelo escolhido nas paredes (1 por
                    fiada da coluna e ponto; pilar com altura própria —
                    manual ou do espaçamento — conta as fiadas da altura
                    informada)
                  </td>
                  <td className={td}>{totals.pilarPorModelo[m.id]} un.</td>
                </tr>
              ),
            )}
            <tr>
              <td className={td}>Blocos pilar com perda de {project.waste}%</td>
              <td className={td}>{totals.blocosPilarComPerda} un.</td>
            </tr>
            <tr>
              <td className={td}>Pontos de graute (cantos, encontros, extremidades de portas e janelas e a cada 1,20 m)</td>
              <td className={td}>{totals.grautePontos}</td>
            </tr>
            <tr>
              <td className={td}>Graute estimado</td>
              <td className={td}>{fmt(totals.grauteM3, 3)} m³</td>
            </tr>
            <tr>
              <td className={td}>Argamassa de assentamento estimada</td>
              <td className={td}>{fmt(totals.argamassaM3, 3)} m³</td>
            </tr>
            <tr>
              <td className={td}>Aço CA-50 Ø10 mm estimado (barras verticais do graute)</td>
              <td className={td}>{fmt(totals.acoKg, 1)} kg</td>
            </tr>
          </tbody>
        </table>
        <p className="mt-3 text-xs text-[#5a6b80]">
          Quantidades de blocos contadas fiada por fiada pela paginação, com as
          peças e dimensões do catálogo na linha {project.line}: cantos e
          encontros primeiro, sem cortar bloco. Na amarração em T, a contagem
          vem separada por fiada: {tieSet.amarrLabel} na 1ª fiada e nas
          ímpares — sempre na vertical, aparecendo na elevação só pela
          testa ({spec.blockT} cm) —, {tieSet.amarrTLabel} na 2ª fiada e
          nas pares, na horizontal e centralizado sobre o{" "}
          {tieSet.amarrLabel}. Graute,
          argamassa e aço são estimativas geométricas para orçamento.
        </p>
      </section>

      {/* Uma folha por parede */}
      {walls.map((wall, i) => {
        const mod = mods[i]!;
        return (
          <section key={wall.id} className={sheet}>
            <h3 className="text-lg font-extrabold">
              {wall.nome}
              {wall.divisa ? " — parede de divisa" : ""}
            </h3>
            <p className="mt-1 text-sm text-[#5a6b80]">
              {fmt(wall.comprimentoM)} m × {fmt(mod.alturaRealM)} m · {mod.fiadas} fiadas ·
              Início: {wall.inicioTipo === "livre" ? "livre" : `encontro ${wall.inicioTipo}`} ·
              Fim: {wall.fimTipo === "livre" ? "livre" : `encontro ${wall.fimTipo}`}
              {wall.encontrosMeio.length > 0 &&
                ` · Meio: encontro T aos ${wall.encontrosMeio
                  .map((p) => `${p} cm`)
                  .join(", ")}`}
              {wall.pilares.length > 0 &&
                ` · Bloco pilar manual aos ${wall.pilares
                  .map((p) => pilarPosDesc(p, spec, mod.fiadas))
                  .join(", ")}`}
              {wall.pilarEspacamentoM != null &&
                ` · Pilar a cada ${fmt(wall.pilarEspacamentoM)} m${
                  pilarAlturaDesc(
                    {
                      alturaModo: wall.pilarEspacAlturaModo,
                      alturaValor: wall.pilarEspacAlturaValor,
                    },
                    spec,
                    mod.fiadas,
                  )
                    ? ` (${pilarAlturaDesc(
                        {
                          alturaModo: wall.pilarEspacAlturaModo,
                          alturaValor: wall.pilarEspacAlturaValor,
                        },
                        spec,
                        mod.fiadas,
                      )})`
                    : ""
                }`}
              {(wall.pilares.length > 0 || wall.pilarEspacamentoM != null) &&
                ` · Modelo do pilar: ${pilarLabel(wall.pilarModelo)} cm`}
            </p>
            <div className="mt-3">
              <WallElevation wall={wall} mod={mod} spec={spec} light />
            </div>
            <p className="mt-1 text-xs text-[#5a6b80]">
              Linhas tracejadas vermelhas com “G” = pontos de graute — sempre nas
              extremidades de portas e janelas. Coluna violeta com “P” = bloco
              pilar naquele ponto (colocado manualmente ou gerado pelo
              espaçamento), separado da parede: no trecho da coluna só
              entra o pilar, sem bloco da parede. Pilar com altura
              própria (manual, com a altura de cada um, ou do
              espaçamento, com a mesma altura para todos) aparece com
              a altura dele na elevação, podendo
              passar do topo da parede (a cota da altura vai sobre a
              coluna); a posição 0 é o início da parede, que já começa
              com o pilar, e a posição igual ao comprimento é o fim da
              parede, que termina com o pilar. Peças âmbar =
              canaleta (verga, contraverga, 5ª fiada, 11ª fiada e
              cinta do topo). Amarração em L: {tieSet.amarrLLabel} em todas as
              fiadas do canto, alternando a orientação a cada fiada
              (horizontal nas ímpares, vertical nas pares — a testa do bloco,
              marcada com um “X” na elevação). Extremidade livre:{" "}
              {tieSet.amarrEndLabel} no início e no fim da parede em todas as
              fiadas. Amarração em T: {tieSet.amarrLabel} na 1ª fiada e
              nas ímpares, sempre na vertical — nesta parede só a testa
              do bloco ({spec.blockT} cm), marcada com um “X” na
              elevação —; {tieSet.amarrTLabel} na 2ª fiada e nas pares,
              na horizontal, centralizado sobre o {tieSet.amarrLabel}.
            </p>
            <h4 className="mb-1 mt-5 font-bold">
              Primeira fiada em 3D — início e fim da parede
            </h4>
            <FirstCourse3D wall={wall} mod={mod} spec={spec} />
            <p className="mt-1 text-xs text-[#5a6b80]">
              Imagem 3D da primeira fiada modulada: a faixa de cima mostra a
              fiada inteira em perspectiva, e os dois detalhes ampliam os três
              primeiros blocos do início e os três blocos do fim da parede, na
              ordem em que são assentados. As peças de amarração aparecem em
              vermelho (no encontro em T da 1ª fiada, o bloco curto é sempre
              vertical e aparece pela testa, marcada com “X”), o bloco pilar
              em violeta, quando houver, no trecho dele, separado da parede —
              inclusive no início, onde a coluna é o primeiro elemento da
              parede, e no fim, onde ela é o último —, e as linhas tracejadas
              vermelhas com “G” são os pontos de graute da primeira fiada.
            </p>
            <table className="mt-3 w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th className={th}>Peça</th>
                  <th className={th}>Quantidade</th>
                </tr>
              </thead>
              <tbody>
                {countRows(mod, spec)
                  .filter((r) => r.count > 0)
                  .map((r) => (
                    <tr key={r.label}>
                      <td className={td}>{r.label}</td>
                      <td className={td}>{r.count} un.</td>
                    </tr>
                  ))}
                {mod.blocosPilarManuais > 0 && (
                  <tr>
                    <td className={td}>
                      {pilarLabel(mod.pilarModelo)} cm (pontos manuais)
                    </td>
                    <td className={td}>{mod.blocosPilarManuais} un.</td>
                  </tr>
                )}
                {mod.blocosPilarEspac > 0 && (
                  <tr>
                    <td className={td}>
                      {pilarLabel(mod.pilarModelo)} cm (pilar a cada{" "}
                      {wall.pilarEspacamentoM != null
                        ? `${fmt(wall.pilarEspacamentoM)} m`
                        : "—"}
                      )
                    </td>
                    <td className={td}>{mod.blocosPilarEspac} un.</td>
                  </tr>
                )}
                <tr>
                  <td className={td}>Pontos de graute</td>
                  <td className={td}>{mod.grautePontos}</td>
                </tr>
                <tr>
                  <td className={td}>Graute estimado</td>
                  <td className={td}>{fmt(mod.grauteM3, 3)} m³</td>
                </tr>
                <tr>
                  <td className={td}>Argamassa estimada</td>
                  <td className={td}>{fmt(mod.argamassaM3, 3)} m³</td>
                </tr>
                <tr>
                  <td className={td}>Área líquida</td>
                  <td className={td}>{fmt(mod.areaLiquidaM2)} m²</td>
                </tr>
              </tbody>
            </table>
            {mod.avisos.map((a, j) => (
              <p
                key={j}
                className="mt-2 rounded-md bg-[#fdf3d7] px-3 py-2 text-sm text-[#7a5b12]"
              >
                {a}
              </p>
            ))}
          </section>
        );
      })}

      {/* Folha do catálogo: peças da linha do projeto */}
      {(() => {
        const catLine = CATALOG_LINES.find((l) => l.line === project.line);
        if (!catLine) return null;
        const rows: { nome: string; dims: string; uso: string }[] = [
          ...catLine.pieces,
          ...PILAR_PIECES,
          ...OTHER_MODELS,
        ];
        return (
          <section className={sheet}>
            <h3 className="text-lg font-extrabold">
              Catálogo de blocos — linha {project.line}
            </h3>
            <p className="mt-1 text-sm text-[#5a6b80]">
              {BLOCK_CLASSES.map((c) => `${c.nome}: ${c.fbk}`).join(" · ")} ·{" "}
              {catLine.descricao}
            </p>
            <table className="mt-3 w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th className={th}>Peça</th>
                  <th className={th}>Dimensões (cm)</th>
                  <th className={th}>Uso na modulação</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.nome}>
                    <td className={td}>{p.nome}</td>
                    <td className={td}>{p.dims}</td>
                    <td className={td}>{p.uso}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <h4 className="mb-1 mt-4 font-bold">Amarrações</h4>
            {TIE_RULES.map((r) => (
              <p key={r.titulo} className="mt-1 text-sm text-[#3c4c61]">
                <b>{r.titulo}:</b> {r.fiadas}. {r.detalhe}
              </p>
            ))}
            <p className="mt-3 text-xs text-[#5a6b80]">{CATALOG_NOTE}</p>
          </section>
        );
      })()}

      <section className={sheet}>
        <h3 className="font-bold">Observações</h3>
        <p className="mt-2 text-sm text-[#3c4c61]">
          Este relatório é uma estimativa de modulação e orçamento gerada a partir das
          medidas cadastradas e da planta importada. A paginação segue as regras de
          amarração em L e T do catálogo — no L, o bloco especial
          ({tieSet.amarrLLabel}) em todas as fiadas, alternando a
          orientação a cada fiada (horizontal ao longo da parede numa
          fiada, vertical ao longo da parede perpendicular na seguinte);
          nas extremidades livres, o mesmo bloco abre e fecha a parede
          em todas as fiadas; no T, o bloco curto
          ({tieSet.amarrLabel}) na 1ª fiada e nas ímpares, sempre na
          vertical ao longo da parede perpendicular (nesta parede só a
          testa do bloco), e o bloco longo
          ({tieSet.amarrTLabel}) na 2ª fiada e nas pares, na horizontal
          e centralizado sobre o bloco curto —, com graute nos
          cantos e encontros e blocos pilar somente nos pontos colocados
          manualmente ou gerados pelo espaçamento informado em cada parede
          (no modelo de bloco pilar escolhido), canaletas em verga, contraverga, na 5ª fiada, na
          11ª fiada e na cinta do topo, graute sempre nas extremidades de
          portas e janelas e pontos de graute a cada 1,20 m ao longo de cada
          parede. Não substitui o projeto estrutural,
          o detalhamento executivo, as normas técnicas (NBR 16868) nem a
          responsabilidade de um engenheiro habilitado.
        </p>
      </section>
    </div>
  );
}
