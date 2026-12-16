"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { lectureLabel } from "@/lib/aster";
import { labGet, type SearchResult } from "@/lib/lab";

type Doc = { id: string; title: string; subject: string; pages: number; passages: number; upload?: boolean; format?: string; converted?: string };
type Overview = { documents: Doc[]; totals: { documents: number; uploads?: number; pages: number; passages: number; avg_chars: number }; rules: { min_chars: number; max_chars: number } };

const CONVERTED: Record<string, string> = {
  original: "já era PDF: lido direto",
  libreoffice: "convertido em PDF pelo LibreOffice, igual ao original",
  aster: "convertido em PDF pelo Aster: uma página por slide, com título, tópicos e imagens",
};

/** Os arquivos que o aluno enviou passam pelo mesmo caminho das aulas, com um passo a mais quando não são PDF. */
function UploadsPath({ documents, deep, onInspect }: { documents: Doc[]; deep: boolean; onInspect: (doc: Doc) => void }) {
  return (
    <motion.figure className="lab-card uploads-path" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
      <figcaption>Seus arquivos entram no mesmo acervo. PowerPoint e Word viram PDF antes, para a busca e as citações funcionarem igual.</figcaption>
      <ul>
        {documents.map((doc) => (
          <li key={doc.id}>
            <button type="button" onClick={() => onInspect(doc)} aria-label={`Inspecionar ${doc.title}`}>
              <span className="upload-format" data-format={doc.format}>{doc.format === "PowerPoint" ? "PPTX" : doc.format === "Word" ? "DOCX" : "PDF"}</span>
              <span className="path-steps">
                <b>{doc.title}</b>
                <small>
                  {doc.format && doc.format !== "PDF" && <>{doc.format} <i>→</i> PDF <i>→</i> </>}
                  {doc.pages} {doc.pages === 1 ? "página" : "páginas"} <i>→</i> {doc.passages} trechos
                </small>
                {deep && doc.converted && <small className="path-how">{CONVERTED[doc.converted] ?? doc.converted}. Ids começam com <code>{doc.id}-p</code>.</small>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </motion.figure>
  );
}
type PageDetail = { document_id: string; page: number; heading: string; raw: string; clean: string; fixes: { from: string; to: string; count: number }[]; passages: { id: string; quote: string; chars: number }[] };

// sem a flag g: com ela, .test() guarda posição entre chamadas e erra metade das marcações
const IS_CORRUPTED = /^[őŐĄąŸŮŰŞŤÐłžś]$/;

function markRaw(text: string) {
  const parts = text.split(/([őŐĄąŸŮŰŞŤÐłžś])/);
  return parts.map((part, index) => (IS_CORRUPTED.test(part) ? <mark key={index} className="glyph-bad">{part}</mark> : <span key={index}>{part}</span>));
}

export function StageIngest({ search, deep = false }: { search: SearchResult | null; deep?: boolean }) {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [target, setTarget] = useState<{ doc: string; page: number } | null>(null);
  const [detail, setDetail] = useState<PageDetail | null>(null);
  const [error, setError] = useState("");

  useEffect(() => { labGet<Overview>("/api/lab/overview").then(setOverview).catch((problem: Error) => setError(problem.message)); }, []);
  useEffect(() => {
    const first = search?.candidates[0];
    // sem candidatos, mostramos uma página qualquer só para ilustrar a extração
    setTarget(first ? { doc: first.document_id, page: first.page } : { doc: "aula-6", page: 34 });
  }, [search]);
  useEffect(() => {
    if (!target) return;
    labGet<PageDetail>(`/api/lab/page?doc=${target.doc}&page=${target.page}`).then(setDetail).catch((problem: Error) => setError(problem.message));
  }, [target]);

  const max = Math.max(1, ...(overview?.documents.map((doc) => doc.passages) ?? [1]));
  const mine = overview?.documents.filter((doc) => doc.upload) ?? [];
  const lectures = (overview?.totals.documents ?? 0) - mine.length;
  const inspect = (doc: Doc) => setTarget({ doc: doc.id, page: Math.min(doc.upload ? 1 : 3, doc.pages) });

  return (
    <div className="stage-grid">
      {error && <p className="sheet-error">{error}</p>}
      {overview && (
        <div className={`ingest-flow ${deep ? "" : "is-simple"}`}>
          {(deep ? [
            { value: lectures, label: "PDFs das aulas" },
            ...(mine.length ? [{ value: mine.length, label: mine.length === 1 ? "arquivo seu" : "arquivos seus" }] : []),
            { value: overview.totals.pages, label: "páginas lidas pelo PyMuPDF" },
            { value: overview.totals.passages, label: "trechos com id" },
            { value: overview.totals.avg_chars, label: "caracteres por trecho, em média" },
          ] : [
            { value: overview.totals.documents, label: mine.length ? `aulas e arquivos seus` : "aulas em PDF" },
            { value: overview.totals.pages, label: "páginas lidas" },
            { value: overview.totals.passages, label: "pedacinhos de texto" },
          ]).map((item, index) => (
            <motion.div key={item.label} className="flow-step" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.12 }}>
              <strong>{item.value.toLocaleString("pt-BR")}</strong>
              <span>{item.label}</span>
            </motion.div>
          ))}
        </div>
      )}

      {mine.length > 0 && <UploadsPath documents={mine} deep={deep} onInspect={inspect} />}

      {/* simples: um pedacinho de verdade e o "endereço" que vira a citação na resposta */}
      {!deep && detail?.passages[0] && (
        <motion.div className="lab-card simple-example" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
          <span className="simple-label">Um pedacinho de verdade</span>
          <p className="simple-quote">“{detail.passages[0].quote}”</p>
          <p className="simple-address"><span className="chip chip-aula"><Icon name="page" size={14} />{lectureLabel(detail.document_id, detail.page)}</span>é o endereço dele. É isso que aparece como citação na resposta.</p>
        </motion.div>
      )}

      {deep && overview && (
        <figure className="lab-card">
          <figcaption>Trechos por {mine.length ? "aula e arquivo" : "aula"}. Clique para inspecionar uma página.</figcaption>
          <ul className="doc-bars">
            {overview.documents.map((doc, index) => (
              <li key={doc.id}>
                <button type="button" onClick={() => inspect(doc)} aria-label={`Inspecionar ${doc.upload ? doc.title : doc.id}`}>
                  <span className="doc-bar-label">{lectureLabel(doc.id)}</span>
                  <span className="doc-bar-track"><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: doc.passages / max }} transition={{ delay: 0.3 + index * 0.04, duration: 0.6, ease: [0.23, 1, 0.32, 1] }} /></span>
                  <span className="doc-bar-value">{doc.passages}</span>
                </button>
              </li>
            ))}
          </ul>
        </figure>
      )}

      {deep && search && search.candidates.length === 0 && <p className="lab-insight">A pergunta em análise não casa com nenhum trecho das aulas. Abaixo, um exemplo de página para ver como a extração funciona.</p>}
      {deep && detail && (
        <div className="ingest-page">
          <div className="lab-card">
            <h3>{lectureLabel(detail.document_id, detail.page)}: texto extraído do PDF</h3>
            <p className="lab-note">{detail.document_id.startsWith("up-") ? "Arquivo enviado por você. " : ""}Algumas aulas foram exportadas com fontes que trocam “fi” e “ê” por outros caracteres. {detail.fixes.length ? `Nesta página: ${detail.fixes.map((fix) => `${fix.from} → ${fix.to} (${fix.count}×)`).join(", ")}.` : "Esta página não tem caracteres corrompidos."}</p>
            <pre className="raw-text">{markRaw(detail.raw)}</pre>
          </div>
          <div className="lab-card">
            <h3>Depois da limpeza, em {detail.passages.length} trechos</h3>
            <p className="lab-note">Cada bloco do slide é dividido em frases; ficam as que têm entre 40 e 600 caracteres. O id é o que o agente cita na resposta.</p>
            <ol className="chunk-list">
              {detail.passages.map((passage, index) => (
                <motion.li key={passage.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.08 }}>
                  <code>{passage.id}</code>
                  <p>{passage.quote}</p>
                  <small>{passage.chars} caracteres</small>
                </motion.li>
              ))}
              {detail.passages.length === 0 && <li className="lab-note">Esta página não gerou trechos (título, figura ou texto curto demais).</li>}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
