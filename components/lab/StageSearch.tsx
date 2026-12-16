"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { materialLabel } from "@/lib/aster";
import type { SearchResult } from "@/lib/lab";

function highlight(text: string, terms: string[]) {
  if (!terms.length) return text;
  const folded = (value: string) => value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  return text.split(/(\s+)/).map((word, index) => {
    const clean = folded(word).replace(/[^a-z0-9]/g, "");
    const hit = clean.length >= 3 && terms.some((term) => clean.startsWith(term.slice(0, Math.min(term.length, 5))));
    return hit ? <mark key={index} className="term-hit">{word}</mark> : word;
  });
}

export function StageSearch({ search, question, deep = false }: { search: SearchResult | null; question: string; deep?: boolean }) {
  if (!search) return <p className="lab-note">Buscando.</p>;
  const top = Math.max(0.001, ...search.candidates.map((item) => item.score));

  // simples: quantos pedacinhos têm as palavras, e os 3 melhores com a barra da nota
  if (!deep) {
    return (
      <div className="stage-grid">
        <div className="search-summary is-simple">
          <div className="flow-step"><strong>{search.total.toLocaleString("pt-BR")}</strong><span>pedacinhos nos seus arquivos</span></div>
          <div className="flow-step"><strong>{search.matched.toLocaleString("pt-BR")}</strong><span>têm alguma palavra-chave</span></div>
          <div className="flow-step is-lime"><strong>{Math.min(3, search.candidates.length)}</strong><span>melhores notas, abaixo</span></div>
        </div>
        {search.candidates.length === 0 && <p className="lab-insight">Nenhum pedacinho dos seus arquivos tem as palavras-chave. Nesse caso o Aster procura na web, se ela estiver ligada no chat.</p>}
        <ol className="candidate-list is-simple" key={question}>
          {search.candidates.slice(0, 3).map((item, index) => (
            <motion.li key={item.id} className="candidate" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + index * 0.1 }}>
              <span className="candidate-rank">{index + 1}</span>
              <div className="candidate-body">
                <div className="candidate-head">
                  <Link className="chip chip-aula" href={`/?source=${item.document_id}&page=${item.page}&q=${encodeURIComponent(question)}`}>{materialLabel(item.document_id, item.page)}</Link>
                  <span className="candidate-heading">{item.heading}</span>
                </div>
                <p className="candidate-quote">{highlight(item.quote, item.content_terms)}</p>
              </div>
              <div className="candidate-score">
                <span className="score-track"><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: item.score / top }} transition={{ delay: 0.4 + index * 0.1, duration: 0.5 }} /></span>
              </div>
            </motion.li>
          ))}
        </ol>
        <p className="lab-insight is-warn">O ponto fraco: se o material usa outra palavra com o mesmo sentido, essa busca não acha. É o que a próxima etapa resolve.</p>
      </div>
    );
  }

  return (
    <div className="stage-grid">
      <div className="search-summary">
        <div className="flow-step"><strong>{search.terms.length}</strong><span>termos na pergunta</span></div>
        <div className="flow-step"><strong>{search.matched.toLocaleString("pt-BR")}</strong><span>de {search.total.toLocaleString("pt-BR")} trechos têm algum termo</span></div>
        <div className="flow-step"><strong>{search.candidates.length}</strong><span>passam no filtro e viram candidatos</span></div>
      </div>
      <div className="formula-card">
        <span>Como a nota de cada trecho é calculada</span>
        <code>palavras no trecho + palavras no título + título enxuto + cobertura da pergunta</code>
        <p className="lab-note">Em números: 2,4 × termos no trecho ÷ √tamanho + 1,2 × termos no título ÷ termos da pergunta + 2,5 × (termos no título ÷ tamanho do título) + cobertura. Trechos curtos que concentram os termos sobem, um pouco como o TF-IDF. O “título enxuto” premia o slide cujo título é quase só o termo perguntado, que costuma ser o da definição. Só entram trechos que cobrem pelo menos metade dos termos, e cada página entra no máximo duas vezes.</p>
      </div>
      {search.candidates.length === 0 && (
        <p className="lab-insight">Nenhum trecho cobre pelo menos metade dos termos da pergunta, então a busca não devolve nada. O agente fica sabendo que o assunto não está nos seus arquivos e, com a web ligada, vai para ela.</p>
      )}
      <ol className="candidate-list" key={question}>
        {search.candidates.map((item, index) => (
          <motion.li key={item.id} className="candidate" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.06 }}>
            <span className="candidate-rank">{index + 1}</span>
            <div className="candidate-body">
              <div className="candidate-head">
                <Link className="chip chip-aula" href={`/?source=${item.document_id}&page=${item.page}&q=${encodeURIComponent(question)}`}>{materialLabel(item.document_id, item.page)}</Link>
                <span className="candidate-heading">{item.heading}</span>
              </div>
              <p className="candidate-quote">{highlight(item.quote, item.content_terms)}</p>
              <p className="candidate-terms">
                <span>no trecho: {item.content_terms.join(", ") || "nenhum"}</span>
                <span>no título: {item.heading_terms.join(", ") || "nenhum"}</span>
                <span>cobertura {Math.round(item.coverage * 100)}%</span>
              </p>
            </div>
            <div className="candidate-score">
              <span className="score-track"><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: item.score / top }} transition={{ delay: 0.2 + index * 0.06, duration: 0.5 }} /></span>
              <code>{item.score.toFixed(2).replace(".", ",")}</code>
            </div>
          </motion.li>
        ))}
      </ol>
      <p className="lab-insight is-warn">O Aster busca por palavras, com radicais. Esse é o “problema do lexical”: se o material usa um sinônimo que a pergunta não usa, o trecho não aparece. A próxima etapa compara com a busca por significado.</p>
    </div>
  );
}
