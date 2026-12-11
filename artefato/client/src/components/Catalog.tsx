import {
BLOCK_CLASSES,
CATALOG_LINES,
CATALOG_NOTE,
OTHER_MODELS,
PILAR_PIECES,
TIE_RULES,
type BlockLine,
type CatalogPiece,
} from "../lib/catalog";

const cardCls = "rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5";

function PieceTable({ pieces }: { pieces: CatalogPiece[] }) {
  return (
    <div className="flex flex-col gap-2">
      {pieces.map((p) => (
        <div
          key={p.nome}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <b className="text-sm">{p.nome}</b>
            <span className="rounded bg-[#173a50] px-2 py-0.5 text-xs font-bold text-[#8eeafa]">
              {p.dims} cm
            </span>
          </div>
          <p className="mt-1 text-sm text-[var(--dim)]">{p.uso}</p>
        </div>
      ))}
    </div>
  );
}

/**
 * Aba Catálogo: a folha de blocos estruturais do fabricante — classes,
 * linhas 19/14/9, bloco pilar, bloco J e pré-moldados, e as regras de
 * amarração que o motor de modulação aplica.
 */
export function Catalog({ projectLine }: { projectLine: BlockLine }) {
  return (
    <div className="flex flex-col gap-4">
      <section className={cardCls}>
        <h2 className="mb-1 text-base font-bold">Bloco estrutural — classes</h2>
        <p className="mb-3 text-sm text-[var(--dim)]">
          A linha usada neste projeto é a <b className="text-[var(--text)]">linha {projectLine}</b>{" "}
          (espessura de {projectLine} cm), escolhida em Visão geral → Parâmetros do
          projeto. A modulação, a elevação, o cálculo de materiais e o relatório
          usam as peças e dimensões desta linha.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {BLOCK_CLASSES.map((c) => (
            <div
              key={c.nome}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <b className="text-sm">Bloco estrutural {c.nome}</b>
                <span className="rounded bg-[#173a50] px-2 py-0.5 text-xs font-bold text-[#8eeafa]">
                  {c.fbk}
                </span>
              </div>
              <p className="mt-1 text-sm text-[var(--dim)]">{c.detalhe}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-[var(--dim)]">{CATALOG_NOTE}</p>
      </section>

      {CATALOG_LINES.map((l) => (
        <section key={l.line} className={cardCls}>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold">{l.titulo}</h2>
            {l.line === projectLine && (
              <span className="rounded bg-[var(--accent)] px-2 py-0.5 text-xs font-bold text-white">
                Linha deste projeto
              </span>
            )}
          </div>
          <p className="mb-3 text-sm text-[var(--dim)]">{l.descricao}</p>
          <PieceTable pieces={l.pieces} />
        </section>
      ))}

      <section className={cardCls}>
        <h2 className="mb-1 text-base font-bold">Bloco pilar</h2>
        <p className="mb-3 text-sm text-[var(--dim)]">
          O bloco pilar só entra onde você mandar: cantos e encontros
          não ganham bloco pilar automático. No formulário da parede
          você escolhe o modelo do bloco pilar (19 × 19 × 19,
          19 × 19 × 29 ou 19 × 19 × 39 cm) e onde ele entra: nos pontos
          manuais (“+ Adicionar pilar”, posição em cm) e/ou pelo
          espaçamento — um pilar a cada X m ao longo da parede, o jeito
          de lançar os pilares de um muro. Um bloco pilar por fiada da
          coluna em cada ponto, com graute, marcado em violeta com “P”
          nos desenhos, e a quantidade entra no resumo de materiais e
          no relatório, separada por modelo. Cada pilar manual pode ter
          altura própria, em metros ou em fiadas, e os pilares do
          espaçamento também aceitam uma altura própria, uma só para
          todos eles — nos dois casos a coluna pode passar da altura
          da parede, como nos pilares de uma varanda com mini muro.
        </p>
        <PieceTable pieces={PILAR_PIECES} />
      </section>

      <section className={cardCls}>
        <h2 className="mb-3 text-base font-bold">Outros modelos</h2>
        <PieceTable pieces={OTHER_MODELS} />
      </section>

      <section className={cardCls}>
        <h2 className="mb-3 text-base font-bold">Amarrações do catálogo</h2>
        <div className="flex flex-col gap-3">
          {TIE_RULES.map((r) => (
            <div
              key={r.titulo}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3"
            >
              <b className="text-sm">{r.titulo}</b>
              <p className="mt-1 text-sm font-semibold text-[var(--cyan)]">{r.fiadas}</p>
              <p className="mt-1 text-sm text-[var(--dim)]">{r.detalhe}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-[var(--dim)]">
          Nas peças acima, a espessura é a da linha escolhida no projeto
          (19, 14 ou 9 cm); a folha do catálogo desenha as amarrações na
          linha 14.
        </p>
      </section>
    </div>
  );
}
