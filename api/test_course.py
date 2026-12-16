"""Um acervo de teste: três "materiais enviados" sobre IA, gerados na hora como PDFs.

O Aster não traz mais PDFs fixos (cada aluno envia os seus), então os testes montam um espaço de uploads com
slides curtos e conhecidos. Cada página tem um título, um texto e o mesmo rodapé em todas (como os slides de
um professor), que a leitura deve descartar.
"""

from __future__ import annotations

import json
import tempfile
import time
from pathlib import Path

import pymupdf

SPACE = "c" * 32
FOOTER = "Curso de Inteligência Artificial · Prof. Exemplo"

# id: (título do arquivo, [(título da página, [parágrafos])])
COURSE: dict[str, tuple[str, list[tuple[str, list[str]]]]] = {
    "up-fundamentos": ("Fundamentos de IA", [
        ("Fundamentos de Inteligência Artificial", ["Introdução, história e aprendizado de máquina."]),
        ("Teste de Turing", ["Em 1950, Alan Turing propôs um teste em que uma máquina conversa por texto com um avaliador humano.", "Se o avaliador não consegue distinguir a máquina de um humano, ela passa no Teste de Turing."]),
        ("Aprendizado supervisionado", ["No aprendizado supervisionado o modelo aprende com dados previamente rotulados, com a resposta certa de cada exemplo.", "Classificação e regressão são as tarefas típicas do aprendizado supervisionado."]),
        ("Overfitting", ["Overfitting acontece quando o modelo se ajusta excessivamente às particularidades dos dados de treino e erra em dados novos.", "Regularização, mais dados e validação cruzada ajudam a evitar o overfitting."]),
        ("Underfitting", ["Underfitting acontece quando o modelo é simples demais e erra até nos dados de treino."]),
        ("Precisão", ["A precisão mede, entre os casos que o modelo marcou como positivos, quantos eram positivos de verdade: VP dividido por VP mais FP."]),
        ("Recall", ["O recall mede, entre os positivos de verdade, quantos o modelo encontrou: a fórmula do recall é VP dividido por VP mais FN."]),
        ("Redes neurais", ["Uma rede neural organiza neurônios artificiais em camadas: entrada, camadas ocultas e saída.", "Cada camada aplica pesos e uma função de ativação, como a ReLU, aos valores que recebe."]),
        ("ChatGPT e modelos de linguagem", ["O ChatGPT é um modelo de linguagem grande baseado na arquitetura transformer, treinado para prever o próximo token.", "O transformer usa o mecanismo de atenção para relacionar todas as palavras de um texto entre si."]),
        ("Ética e LGPD em IA", ["A LGPD exige base legal e transparência no tratamento de dados pessoais, inclusive em sistemas de inteligência artificial.", "Vieses nos dados de treino podem levar a decisões discriminatórias, um problema central de ética em IA."]),
    ]),
    "up-pln": ("Processamento de Linguagem Natural", [
        ("Processamento de Linguagem Natural", ["Do texto bruto aos vetores."]),
        ("Tokenização", ["A tokenização divide o texto em unidades menores, chamadas tokens, como palavras ou pedaços de palavras."]),
        ("Stopwords", ["Stopwords são palavras muito frequentes, como artigos e preposições, que carregam pouco significado e costumam ser removidas do texto."]),
        ("Stemming", ["O stemming reduz cada palavra ao seu radical, cortando sufixos, para que variações da mesma palavra sejam tratadas como uma só."]),
        ("TF-IDF", ["O TF-IDF equilibra a frequência de um termo no documento com a raridade dele na coleção inteira de documentos."]),
    ]),
    "up-rag-agentes": ("RAG e Agentes", [
        ("RAG e Agentes de IA", ["Recuperação, geração e ferramentas."]),
        ("Embeddings", ["Embeddings são representações matemáticas de textos como vetores, em que textos de sentido parecido ficam próximos.", "A similaridade entre dois vetores costuma ser calculada pelo cosseno do ângulo entre eles."]),
        ("Chunking", ["No RAG os documentos são divididos em chunks, pedaços menores, para enviar ao modelo apenas os pedaços relevantes para a pergunta."]),
        ("Recuperação no RAG", ["Na fase de recuperação do RAG a pergunta vira um vetor e o sistema busca os chunks mais parecidos antes de gerar a resposta."]),
        ("Agentes e o padrão ReAct", ["No padrão ReAct o agente alterna pensamento, ação e observação até chegar à resposta final.", "Os agentes de IA decidem sozinhos quais ferramentas chamar para cumprir uma tarefa."]),
        ("Function calling", ["Com function calling o modelo devolve um pedido estruturado em JSON para chamar uma ferramenta, e o sistema executa a chamada."]),
        ("Alucinações", ["Alucinações acontecem quando o modelo de linguagem gera uma resposta convincente, mas inventada, sem base nas fontes."]),
        ("Reranking", ["O reranking reordena os documentos recuperados com um modelo mais preciso, colocando os mais relevantes no topo."]),
    ]),
}


def make_pdf(pages: list[tuple[str, list[str]]]) -> bytes:
    document = pymupdf.open()
    for heading, paragraphs in pages:
        page = document.new_page(width=842, height=595)
        page.insert_textbox(pymupdf.Rect(50, 40, 790, 100), heading, fontsize=26)
        top = 120
        for paragraph in paragraphs:
            page.insert_textbox(pymupdf.Rect(50, top, 790, top + 120), paragraph, fontsize=15)
            top += 130
        page.insert_textbox(pymupdf.Rect(50, 550, 790, 580), FOOTER, fontsize=10)
    data = document.tobytes()
    document.close()
    return data


def build(root: Path) -> None:
    """Grava o acervo de teste como um espaço de uploads em `root`."""
    folder = root / SPACE
    folder.mkdir(parents=True, exist_ok=True)
    for position, (document_id, (title, pages)) in enumerate(COURSE.items()):
        (folder / f"{document_id}.pdf").write_bytes(make_pdf(pages))
        meta = {"id": document_id, "title": title, "kind": "material", "format": "PDF", "pages": len(pages), "created": time.time() + position, "converted": "original", "original": f"{title}.pdf"}
        (folder / f"{document_id}.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")


_folder: tempfile.TemporaryDirectory | None = None


def install() -> None:
    """Aponta os uploads para uma pasta temporária com o acervo de teste e usa esse espaço por padrão."""
    global _folder
    from api import uploads

    if _folder is not None:
        return
    _folder = tempfile.TemporaryDirectory()
    root = Path(_folder.name)
    build(root)
    uploads.UPLOADS = root
    uploads._space.set(SPACE)
