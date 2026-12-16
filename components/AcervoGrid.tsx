import { memo } from "react";
import type { LectureSource, Material } from "@/lib/aster";

/** Mapa do acervo: uma linha por material, uma célula por página. As páginas encontradas acendem. */
export const AcervoGrid = memo(function AcervoGrid({ materials, hits, focus }: { materials: Material[]; hits: LectureSource[] | null; focus: string | null }) {
  const lit = new Set((hits ?? []).map((hit) => `${hit.document_id}:${hit.page}`));
  const longest = Math.max(1, ...materials.map((material) => material.pages));
  return (
    <div className={`acervo ${hits ? "is-done" : "is-scanning"}`} role="img" aria-label={hits ? `${hits.length} trechos encontrados em ${new Set(hits.map((hit) => hit.document_id)).size} materiais` : "Varrendo os materiais"}>
      {materials.map((material, row) => {
        // as iniciais do nome que o aluno deu ao arquivo
        const number = material.title.replace(/[^\p{L}\p{N}]+/gu, "").slice(0, 2).toUpperCase() || String(row + 1);
        const dimmed = focus && focus !== material.id;
        return (
          <div className={`acervo-row ${dimmed ? "is-dimmed" : ""}`} key={material.id} style={{ ["--row" as string]: row }}>
            <span className="acervo-label is-upload" title={material.title}>{number}</span>
            <span className="acervo-cells" style={{ gridTemplateColumns: `repeat(${longest}, 1fr)` }}>
              {Array.from({ length: material.pages }, (_, index) => {
                const on = lit.has(`${material.id}:${index + 1}`);
                return <i key={index} className={on ? "is-hit" : undefined} />;
              })}
            </span>
          </div>
        );
      })}
    </div>
  );
});
